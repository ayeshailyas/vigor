"""Login sessions, kept alive by a refresh token in an HttpOnly cookie.

Each login is one UserSessions row. Functions take the caller's cursor and leave
the commit to the caller.
"""
import base64
import hashlib
import hmac
import secrets
from typing import Optional
from fastapi import Request, Response
from auth import JWT_SECRET

REFRESH_COOKIE = "vigor_refresh"
COOKIE_PATH = "/api/auth"

# A session ends after this many days without a refresh.
SESSION_DAYS = 30
# Staff and Admin must also log in again this many days after their last login.
PRIVILEGED_MAX_DAYS = 90
# Two tabs, or a reload that loses the response, can send the same token twice.
ROTATION_GRACE_SECONDS = 30

def _hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()

def _successor(token: str) -> str:
    # Derived rather than random, so a repeated request within the grace period
    # gets the same new token although only hashes are stored.
    digest = hmac.new(
        JWT_SECRET.encode("utf-8"), f"refresh:{token}".encode("utf-8"), hashlib.sha256
    ).digest()
    return base64.urlsafe_b64encode(digest).decode("ascii").rstrip("=")

def set_refresh_cookie(request: Request, response: Response, token: str):
    # Only plain-http local development gets a cookie without Secure.
    is_local_http = request.headers.get("origin", "").startswith("http://")
    response.set_cookie(
        REFRESH_COOKIE,
        token,
        max_age=SESSION_DAYS * 24 * 60 * 60,
        path=COOKIE_PATH,
        secure=not is_local_http,
        httponly=True,
        samesite="lax",
    )

def clear_refresh_cookie(response: Response):
    response.delete_cookie(REFRESH_COOKIE, path=COOKIE_PATH, httponly=True, samesite="lax")

def create_session(cursor, user_id: int) -> str:
    """Start a session and return its refresh token."""
    cursor.execute(
        """
        DELETE FROM UserSessions
        WHERE user_id = %s AND (expires_at <= NOW() OR revoked_at IS NOT NULL)
        """,
        (user_id,),
    )
    token = secrets.token_urlsafe(32)
    cursor.execute(
        """
        INSERT INTO UserSessions (user_id, token_hash, expires_at)
        VALUES (%s, %s, NOW() + INTERVAL %s DAY)
        """,
        (user_id, _hash(token), SESSION_DAYS),
    )
    return token

def refresh_session(cursor, token: str) -> Optional[tuple[int, str]]:
    """Renew a session. Returns (user_id, refresh token), or None if it has ended."""
    token_hash = _hash(token)
    cursor.execute(
        """
        SELECT session_id FROM UserSessions
        WHERE token_hash = %s OR previous_token_hash = %s
        """,
        (token_hash, token_hash),
    )
    found = cursor.fetchone()
    if not found:
        return None

    # Lock the row, then compare again: another request may have just rotated it.
    cursor.execute(
        """
        SELECT s.session_id, s.user_id, s.token_hash, s.previous_token_hash,
               s.revoked_at IS NULL
                 AND s.expires_at > NOW()
                 AND (u.role = 'Member' OR s.created_at > NOW() - INTERVAL %s DAY) AS is_live,
               COALESCE(s.rotated_at > NOW() - INTERVAL %s SECOND, FALSE) AS just_rotated
        FROM UserSessions s
        JOIN Users u ON u.user_id = s.user_id
        WHERE s.session_id = %s
        FOR UPDATE
        """,
        (PRIVILEGED_MAX_DAYS, ROTATION_GRACE_SECONDS, found["session_id"]),
    )
    session = cursor.fetchone()
    if not session or not session["is_live"]:
        return None

    if token_hash == session["token_hash"]:
        if session["just_rotated"]:
            return session["user_id"], token
        new_token = _successor(token)
        cursor.execute(
            """
            UPDATE UserSessions
            SET previous_token_hash = token_hash, token_hash = %s, rotated_at = NOW(),
                expires_at = NOW() + INTERVAL %s DAY
            WHERE session_id = %s
            """,
            (_hash(new_token), SESSION_DAYS, session["session_id"]),
        )
        return session["user_id"], new_token

    if token_hash == session["previous_token_hash"] and session["just_rotated"]:
        return session["user_id"], _successor(token)

    # A replaced token came back later, so it may have been copied.
    cursor.execute(
        "UPDATE UserSessions SET revoked_at = NOW() WHERE session_id = %s",
        (session["session_id"],),
    )
    return None

def revoke_session(cursor, token: str):
    token_hash = _hash(token)
    cursor.execute(
        """
        UPDATE UserSessions SET revoked_at = NOW()
        WHERE (token_hash = %s OR previous_token_hash = %s) AND revoked_at IS NULL
        """,
        (token_hash, token_hash),
    )

def revoke_user_sessions(cursor, user_id: int):
    cursor.execute(
        "UPDATE UserSessions SET revoked_at = NOW() WHERE user_id = %s AND revoked_at IS NULL",
        (user_id,),
    )
