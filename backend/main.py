import os
import math
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from mysql.connector import Error
from auth import (
    TEMP_PASSWORD_DAYS,
    create_access_token,
    generate_temporary_password,
    hash_password,
    require_roles,
    verify_password,
)
from db import get_connection
from sessions import (
    REFRESH_COOKIE,
    clear_refresh_cookie,
    create_session,
    refresh_session,
    revoke_session,
    revoke_user_sessions,
    set_refresh_cookie,
)
from validation import validate_email, validate_password

app = FastAPI(title="Vigor API")

cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173,https://vigor-khaki.vercel.app",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

#~~~~~~~~~#
# HELPERS #
#~~~~~~~~~#

def handle_db_error(e: Error, conflict_detail: str | None = None):
    if e.errno == 1062:
        raise HTTPException(status_code=409, detail=conflict_detail or e.msg)
    if e.errno == 3819:
        raise HTTPException(status_code=400, detail=f"Validation error: {e.msg}")
    if e.errno == 1452:
        raise HTTPException(status_code=400, detail="Referenced resource does not exist")
    if e.errno in (1265, 1292, 1366):
        raise HTTPException(status_code=400, detail=f"Invalid input value: {e.msg}")
    if e.errno == 1644:
        raise HTTPException(status_code=404, detail=e.msg)
    if e.errno in (1264, 1265, 1292, 1366, 1406):
        raise HTTPException(status_code=400, detail=f"Invalid input value: {e.msg}")
    raise HTTPException(status_code=500, detail=f"Database error: {e.msg}")

def parse_max_gyms(value):
    # None means the plan has no limit.
    if value is not None and (
        not isinstance(value, int) or isinstance(value, bool) or value < 1
    ):
        raise HTTPException(
            status_code=400, detail="max_gyms must be a whole number of 1 or more, or null"
        )
    return value

# Whether a city's dashboard is open, for a MunicipalSubscriptions row called s. A city pays
# for a month at a time, and end_date is the last day it has paid for. A cancelled
# subscription stays open until then. One cancelled before it started has no end_date.
SUBSCRIPTION_IS_OPEN = """(
    (s.subscription_status = 'Active' AND (s.end_date IS NULL OR s.end_date >= CURRENT_DATE()))
    OR (s.subscription_status = 'Cancelled' AND s.end_date >= CURRENT_DATE())
)"""

# Whether staff can see new problem reports, for an OutdoorGyms row called g. Gyms stay
# listed when their city's subscription ends, but nobody is there to answer.
GYM_TAKES_REPORTS = f"""EXISTS (
    SELECT 1 FROM MunicipalSubscriptions s
    WHERE s.entity_id = g.entity_id AND {SUBSCRIPTION_IS_OPEN}
)"""

def assert_gym_takes_reports(cursor, gym_id: int):
    cursor.execute(
        f"SELECT {GYM_TAKES_REPORTS} AS takes_reports FROM OutdoorGyms g WHERE g.gym_id = %s",
        (gym_id,),
    )
    gym = cursor.fetchone()
    if gym and not gym["takes_reports"]:
        raise HTTPException(
            status_code=409, detail="This city isn't taking reports on Vigor right now"
        )

def get_open_plan(cursor, entity_id: int) -> dict | None:
    """The plan a city's open subscription is on, or None when its dashboard is closed."""
    cursor.execute(
        f"""
        SELECT p.plan_name, p.max_gyms
        FROM MunicipalSubscriptions s
        JOIN SubscriptionPlans p ON p.plan_id = s.plan_id
        WHERE s.entity_id = %s AND {SUBSCRIPTION_IS_OPEN}
        ORDER BY s.subscription_id DESC
        LIMIT 1
        """,
        (entity_id,),
    )
    return cursor.fetchone()

def assert_room_for_gym(cursor, entity_id: int):
    """Refuses another open gym when the city's plan is full.

    Call it in the same transaction as the change. Locking the city makes two
    requests at once take turns, so they can't both use the last place.
    """
    cursor.execute(
        "SELECT entity_id FROM MunicipalEntities WHERE entity_id = %s FOR UPDATE",
        (entity_id,),
    )
    cursor.fetchone()
    plan = get_open_plan(cursor, entity_id)
    if not plan or plan["max_gyms"] is None:
        return

    # A locking read sees gyms added while this request waited its turn.
    cursor.execute(
        """
        SELECT gym_id FROM OutdoorGyms
        WHERE entity_id = %s AND is_active = TRUE
        FOR SHARE
        """,
        (entity_id,),
    )
    if len(cursor.fetchall()) >= plan["max_gyms"]:
        raise HTTPException(
            status_code=409,
            detail=f"The {plan['plan_name']} plan's limit for open gyms is {plan['max_gyms']}. "
            "Close one first, or change to a bigger plan.",
        )

def assert_entity_access(current_user: dict, entity_id: int):
    if current_user["role"] == "Admin":
        return
    if current_user.get("entity_id") != entity_id:
        raise HTTPException(
            status_code=403,
            detail="You do not have access to this municipality",
        )

def require_trusted_origin(request: Request):
    # For endpoints that act on the refresh cookie, which browsers send by themselves.
    origin = request.headers.get("origin")
    if origin and origin not in cors_origins:
        raise HTTPException(status_code=400, detail="Request origin is not allowed")

# Returned for the signed-in user by register, login, refresh, and /api/users/me.
USER_COLUMNS = """
    user_id, entity_id, email, first_name, last_name, role, is_active, is_manager,
    created_at,
    temp_password_expires_at IS NOT NULL AS must_change_password
"""

@contextmanager
def transaction(conflict_detail: str | None = None):
    """Yield a cursor, then commit, or roll back if anything fails."""
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        yield cursor
        conn.commit()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e, conflict_detail)
    except HTTPException:
        if conn:
            conn.rollback()
        raise
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

#~~~~~~~~#
# HEALTH #
#~~~~~~~~#

@app.get("/api/health")
def health_check():
    return {"status": "ok"}

#~~~~~~~~~~~~~~~~#
# AUTHENTICATION #
#~~~~~~~~~~~~~~~~#

@app.post("/api/auth/register", status_code=201)
def register(body: dict, request: Request, response: Response):
    email = (body.get("email") or "").strip().lower()
    password = body.get("password") or ""
    first_name = (body.get("first_name") or "").strip()
    last_name = (body.get("last_name") or "").strip()

    if not all([email, password, first_name, last_name]):
        raise HTTPException(
            status_code=400,
            detail="email, password, first_name, and last_name are required",
        )

    validate_email(email)
    validate_password(password)

    password_hash = hash_password(password)

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            INSERT INTO Users (email, password_hash, first_name, last_name, role)
            VALUES (%s, %s, %s, %s, 'Member')
            """,
            (email, password_hash, first_name, last_name),
        )
        new_user_id = cursor.lastrowid
        cursor.execute(
            f"""
            SELECT {USER_COLUMNS}
            FROM Users
            WHERE user_id = %s
            """,
            (new_user_id,),
        )
        user = cursor.fetchone()
        refresh_token = create_session(cursor, new_user_id)
        conn.commit()

        set_refresh_cookie(request, response, refresh_token)
        token = create_access_token(user)
        return {"token": token, "user": user}
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e, "Email is already registered")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.post("/api/auth/login")
def login(body: dict, request: Request, response: Response):
    email = (body.get("email") or "").strip().lower()
    password = body.get("password") or ""

    if not email or not password:
        raise HTTPException(status_code=400, detail="email and password are required")

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            f"""
            SELECT {USER_COLUMNS}, password_hash,
                   COALESCE(temp_password_expires_at <= NOW(), FALSE) AS is_expired
            FROM Users
            WHERE email = %s
            """,
            (email,),
        )
        user = cursor.fetchone()

        if not user or not verify_password(password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email or password")

        if not user["is_active"]:
            raise HTTPException(
                status_code=403,
                detail="This account has been deactivated. Contact Vigor support for help.",
            )

        if user.pop("is_expired"):
            raise HTTPException(
                status_code=403,
                detail="Your temporary password has expired. Ask the person who set up your account for a new one.",
            )

        old_token = request.cookies.get(REFRESH_COOKIE)
        if old_token:
            revoke_session(cursor, old_token)
        refresh_token = create_session(cursor, user["user_id"])
        conn.commit()

        set_refresh_cookie(request, response, refresh_token)
        user.pop("password_hash")
        token = create_access_token(user)
        return {"token": token, "user": user}
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.post("/api/auth/refresh", dependencies=[Depends(require_trusted_origin)])
def refresh(request: Request, response: Response):
    refresh_token = request.cookies.get(REFRESH_COOKIE)
    if not refresh_token:
        raise HTTPException(status_code=401, detail="Session has ended")

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        session = refresh_session(cursor, refresh_token)
        conn.commit()
        if not session:
            raise HTTPException(status_code=401, detail="Session has ended")

        user_id, new_refresh_token = session
        cursor.execute(
            f"""
            SELECT {USER_COLUMNS},
                   COALESCE(temp_password_expires_at <= NOW(), FALSE) AS is_expired
            FROM Users
            WHERE user_id = %s
            """,
            (user_id,),
        )
        user = cursor.fetchone()
        if not user or not user["is_active"]:
            raise HTTPException(status_code=403, detail="Account is deactivated")
        if user.pop("is_expired"):
            raise HTTPException(status_code=401, detail="Session has ended")

        set_refresh_cookie(request, response, new_refresh_token)
        token = create_access_token(user)
        return {"token": token, "user": user}
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

# Uses the refresh cookie, so it works even after the access token has expired.
@app.post(
    "/api/auth/logout", status_code=204, dependencies=[Depends(require_trusted_origin)]
)
def logout(request: Request):
    refresh_token = request.cookies.get(REFRESH_COOKIE)
    if refresh_token:
        conn = None
        cursor = None
        try:
            conn = get_connection()
            cursor = conn.cursor()
            revoke_session(cursor, refresh_token)
            conn.commit()
        except Error as e:
            if conn:
                conn.rollback()
            handle_db_error(e)
        finally:
            if cursor:
                cursor.close()
            if conn:
                conn.close()

    response = Response(status_code=204)
    clear_refresh_cookie(response)
    return response

#~~~~~~~#
# USERS #
#~~~~~~~#

@app.get("/api/users/me")
def get_my_profile(
    current_user: dict = Depends(require_roles("Member", "Staff", "Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            f"""
            SELECT {USER_COLUMNS}, updated_at
            FROM Users
            WHERE user_id = %s
            """,
            (current_user["user_id"],),
        )
        user = cursor.fetchone()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return user
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.put("/api/users/me")
def update_my_profile(
    body: dict,
    current_user: dict = Depends(require_roles("Member", "Staff", "Admin")),
):
    first_name = (body.get("first_name") or "").strip()
    last_name = (body.get("last_name") or "").strip()
    email = (body.get("email") or "").strip().lower()

    if not all([first_name, last_name, email]):
        raise HTTPException(
            status_code=400,
            detail="first_name, last_name, and email are required",
        )

    validate_email(email)

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            UPDATE Users
            SET first_name = %s, last_name = %s, email = %s
            WHERE user_id = %s
            """,
            (first_name, last_name, email, current_user["user_id"]),
        )
        conn.commit()

        cursor.execute(
            f"""
            SELECT {USER_COLUMNS}, updated_at
            FROM Users
            WHERE user_id = %s
            """,
            (current_user["user_id"],),
        )
        user = cursor.fetchone()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return user
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e, "Email is already registered")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.put("/api/users/me/password", status_code=204)
def change_my_password(
    body: dict,
    request: Request,
    current_user: dict = Depends(
        require_roles("Member", "Staff", "Admin", allow_temporary_password=True)
    ),
):
    current_password = body.get("current_password") or ""
    new_password = body.get("new_password") or ""

    if not current_password or not new_password:
        raise HTTPException(
            status_code=400,
            detail="current_password and new_password are required",
        )

    validate_password(new_password)
    if new_password == current_password:
        raise HTTPException(
            status_code=400, detail="Choose a password that's different from your current one"
        )

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT password_hash,
                   COALESCE(temp_password_expires_at <= NOW(), FALSE) AS is_expired
            FROM Users
            WHERE user_id = %s
            """,
            (current_user["user_id"],),
        )
        user = cursor.fetchone()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        if not verify_password(current_password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Current password is incorrect")
        if user["is_expired"]:
            raise HTTPException(status_code=403, detail="Your temporary password has expired")

        new_hash = hash_password(new_password)
        cursor.execute(
            """
            UPDATE Users
            SET password_hash = %s, temp_password_expires_at = NULL
            WHERE user_id = %s
            """,
            (new_hash, current_user["user_id"]),
        )
        # Log out every device, then start a new session for this one.
        revoke_user_sessions(cursor, current_user["user_id"])
        refresh_token = create_session(cursor, current_user["user_id"])
        conn.commit()

        response = Response(status_code=204)
        set_refresh_cookie(request, response, refresh_token)
        return response
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.delete("/api/users/me", status_code=204)
def deactivate_my_account(
    current_user: dict = Depends(require_roles("Member")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT user_id FROM Users WHERE user_id = %s",
            (current_user["user_id"],),
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="User not found")

        cursor.execute(
            """
            UPDATE Users
            SET is_active = FALSE
            WHERE user_id = %s
            """,
            (current_user["user_id"],),
        )
        revoke_user_sessions(cursor, current_user["user_id"])
        conn.commit()
        return Response(status_code=204)
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

#~~~~~~~~~~~~~~~~~~~~#
# ACCOUNT MANAGEMENT #
#~~~~~~~~~~~~~~~~~~~~#

# Admins manage every account. Managers manage Staff, including other managers, in
# their own municipality. Nobody manages their own account here, so the last admin
# can't be removed.

def require_account_manager(cursor, current_user: dict, entity_id: int | None = None) -> dict:
    """Check the database, because an access token can be 15 minutes out of date.

    Pass entity_id to also allow that municipality's managers.
    """
    cursor.execute(
        """
        SELECT role, entity_id, is_manager
        FROM Users
        WHERE user_id = %s AND is_active = TRUE AND temp_password_expires_at IS NULL
        FOR UPDATE
        """,
        (current_user["user_id"],),
    )
    actor = cursor.fetchone()
    if actor and actor["role"] == "Admin":
        return actor
    if actor and actor["is_manager"] and entity_id is not None and actor["entity_id"] == entity_id:
        return actor
    raise HTTPException(status_code=403, detail="Insufficient permissions")

def assert_manager_access(cursor, current_user: dict, entity_id: int):
    """For a city's team, subscription, and payments, which its other staff can't see."""
    if current_user["role"] != "Admin":
        require_account_manager(cursor, current_user, entity_id)

def get_managed_user(cursor, current_user: dict, user_id: int) -> dict:
    """Return a user that current_user is allowed to manage."""
    if user_id == current_user["user_id"]:
        raise HTTPException(status_code=400, detail="You can't do this to your own account")
    actor = require_account_manager(cursor, current_user, current_user["entity_id"])
    cursor.execute(
        "SELECT user_id, role, entity_id, is_active FROM Users WHERE user_id = %s FOR UPDATE",
        (user_id,),
    )
    user = cursor.fetchone()
    in_scope = user and (
        actor["role"] == "Admin"
        or (user["role"] == "Staff" and user["entity_id"] == actor["entity_id"])
    )
    if not in_scope:
        raise HTTPException(status_code=404, detail="User not found")
    return user

def parse_new_account(body: dict) -> dict:
    account = {
        "email": (body.get("email") or "").strip().lower(),
        "first_name": (body.get("first_name") or "").strip(),
        "last_name": (body.get("last_name") or "").strip(),
    }
    if not all(account.values()):
        raise HTTPException(
            status_code=400, detail="email, first_name, and last_name are required"
        )
    validate_email(account["email"])
    return account

def parse_is_manager(body: dict, default: bool | None = None) -> bool:
    is_manager = body.get("is_manager", default)
    if not isinstance(is_manager, bool):
        raise HTTPException(status_code=400, detail="is_manager must be true or false")
    return is_manager

def insert_account(
    cursor,
    account: dict,
    password_hash: str,
    role: str,
    entity_id: int | None = None,
    is_manager: bool = False,
) -> dict:
    cursor.execute(
        """
        INSERT INTO Users (entity_id, email, password_hash, temp_password_expires_at,
                           first_name, last_name, role, is_manager)
        VALUES (%s, %s, %s, NOW() + INTERVAL %s DAY, %s, %s, %s, %s)
        """,
        (
            entity_id,
            account["email"],
            password_hash,
            TEMP_PASSWORD_DAYS,
            account["first_name"],
            account["last_name"],
            role,
            is_manager,
        ),
    )
    cursor.execute(
        f"""
        SELECT {USER_COLUMNS}, temp_password_expires_at
        FROM Users
        WHERE user_id = %s
        """,
        (cursor.lastrowid,),
    )
    return cursor.fetchone()

@app.get("/api/admins")
def list_admins(current_user: dict = Depends(require_roles("Admin"))):
    with transaction() as cursor:
        cursor.execute(
            f"""
            SELECT {USER_COLUMNS}, temp_password_expires_at
            FROM Users
            WHERE role = 'Admin'
            ORDER BY last_name, first_name
            """
        )
        return cursor.fetchall()

@app.post("/api/admins", status_code=201)
def create_admin(
    body: dict, response: Response, current_user: dict = Depends(require_roles("Admin"))
):
    account = parse_new_account(body)
    temporary_password = generate_temporary_password()
    password_hash = hash_password(temporary_password)

    with transaction("Email is already registered") as cursor:
        require_account_manager(cursor, current_user)
        user = insert_account(cursor, account, password_hash, "Admin")

    response.headers["Cache-Control"] = "no-store"
    return {"user": user, "temporary_password": temporary_password}

@app.post("/api/users/{user_id}/reset-password")
def reset_user_password(
    user_id: int,
    response: Response,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    temporary_password = generate_temporary_password()
    password_hash = hash_password(temporary_password)

    with transaction() as cursor:
        user = get_managed_user(cursor, current_user, user_id)
        if not user["is_active"]:
            raise HTTPException(status_code=409, detail="This account has been deactivated")
        cursor.execute(
            """
            UPDATE Users
            SET password_hash = %s, temp_password_expires_at = NOW() + INTERVAL %s DAY
            WHERE user_id = %s
            """,
            (password_hash, TEMP_PASSWORD_DAYS, user_id),
        )
        revoke_user_sessions(cursor, user_id)
        cursor.execute(
            f"SELECT {USER_COLUMNS}, temp_password_expires_at FROM Users WHERE user_id = %s",
            (user_id,),
        )
        user = cursor.fetchone()

    response.headers["Cache-Control"] = "no-store"
    return {"user": user, "temporary_password": temporary_password}

@app.delete("/api/users/{user_id}", status_code=204)
def deactivate_user(
    user_id: int,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    with transaction() as cursor:
        get_managed_user(cursor, current_user, user_id)
        cursor.execute("UPDATE Users SET is_active = FALSE WHERE user_id = %s", (user_id,))
        revoke_user_sessions(cursor, user_id)
    return Response(status_code=204)

#~~~~~~~~~~~~~~~~~~~~#
# MUNICIPAL ENTITIES #
#~~~~~~~~~~~~~~~~~~~~#

@app.get("/api/municipal-entities")
def list_municipal_entities():
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT entity_id, entity_name, contact_email, contact_phone, address
            FROM MunicipalEntities
            WHERE is_active = TRUE
            ORDER BY entity_name
            """
        )
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/municipal-entities/{entity_id}")
def get_municipal_entity(entity_id: int):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT entity_id, entity_name, contact_email, contact_phone,
                   address, is_active, created_at, updated_at
            FROM MunicipalEntities
            WHERE entity_id = %s
            """,
            (entity_id,),
        )
        entity = cursor.fetchone()
        if not entity:
            raise HTTPException(status_code=404, detail="Municipal entity not found")
        return entity
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/municipal-entities/{entity_id}/dashboard-access")
def get_dashboard_access(
    entity_id: int,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    """Whether a city's dashboard is open, and how many open gyms its plan allows.

    All that staff who aren't managers need to know about the subscription.
    """
    assert_entity_access(current_user, entity_id)
    with transaction() as cursor:
        plan = get_open_plan(cursor, entity_id)
        return {"is_open": plan is not None, "max_gyms": plan["max_gyms"] if plan else None}

@app.post("/api/municipal-entities", status_code=201)
def create_municipal_entity(
    body: dict,
    current_user: dict = Depends(require_roles("Admin")),
):
    entity_name = (body.get("entity_name") or "").strip()
    contact_email = body.get("contact_email")
    contact_phone = body.get("contact_phone")
    address = body.get("address")

    if not entity_name:
        raise HTTPException(status_code=400, detail="entity_name is required")

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            INSERT INTO MunicipalEntities (entity_name, contact_email, contact_phone, address)
            VALUES (%s, %s, %s, %s)
            """,
            (entity_name, contact_email, contact_phone, address),
        )
        conn.commit()

        new_entity_id = cursor.lastrowid
        cursor.execute(
            """
            SELECT entity_id, entity_name, contact_email, contact_phone,
                   address, is_active, created_at, updated_at
            FROM MunicipalEntities
            WHERE entity_id = %s
            """,
            (new_entity_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.put("/api/municipal-entities/{entity_id}")
def update_municipal_entity(
    entity_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT entity_id, entity_name, contact_email, contact_phone, address, is_active
            FROM MunicipalEntities
            WHERE entity_id = %s
            """,
            (entity_id,),
        )
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Municipal entity not found")

        if "entity_name" in body:
            entity_name = (body["entity_name"] or "").strip()
            if not entity_name:
                raise HTTPException(status_code=400, detail="entity_name cannot be empty")
        else:
            entity_name = existing["entity_name"]

        contact_email = body.get("contact_email", existing["contact_email"])
        contact_phone = body.get("contact_phone", existing["contact_phone"])
        address = body.get("address", existing["address"])
        is_active = body.get("is_active", bool(existing["is_active"]))

        if not isinstance(is_active, bool):
            raise HTTPException(status_code=400, detail="is_active must be a boolean")

        cursor.execute(
            """
            UPDATE MunicipalEntities
            SET entity_name = %s, contact_email = %s, contact_phone = %s,
                address = %s, is_active = %s
            WHERE entity_id = %s
            """,
            (entity_name, contact_email, contact_phone, address, is_active, entity_id),
        )
        conn.commit()

        cursor.execute(
            """
            SELECT entity_id, entity_name, contact_email, contact_phone,
                   address, is_active, created_at, updated_at
            FROM MunicipalEntities
            WHERE entity_id = %s
            """,
            (entity_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/municipal-entities/{entity_id}/staff")
def list_entity_staff(
    entity_id: int,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        assert_manager_access(cursor, current_user, entity_id)
        cursor.execute(
            "SELECT entity_id FROM MunicipalEntities WHERE entity_id = %s",
            (entity_id,),
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Municipal entity not found")

        cursor.execute(
            f"""
            SELECT {USER_COLUMNS}, temp_password_expires_at
            FROM Users
            WHERE entity_id = %s AND role = 'Staff'
            ORDER BY last_name, first_name
            """,
            (entity_id,),
        )
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.post("/api/municipal-entities/{entity_id}/staff", status_code=201)
def create_entity_staff(
    entity_id: int,
    body: dict,
    response: Response,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    account = parse_new_account(body)
    is_manager = parse_is_manager(body, default=False)
    temporary_password = generate_temporary_password()
    password_hash = hash_password(temporary_password)

    with transaction("Email is already registered") as cursor:
        require_account_manager(cursor, current_user, entity_id)
        cursor.execute(
            """
            SELECT entity_id FROM MunicipalEntities
            WHERE entity_id = %s AND is_active = TRUE
            """,
            (entity_id,),
        )
        if not cursor.fetchone():
            raise HTTPException(
                status_code=404, detail="Municipal entity not found or inactive"
            )
        user = insert_account(cursor, account, password_hash, "Staff", entity_id, is_manager)

    response.headers["Cache-Control"] = "no-store"
    return {"user": user, "temporary_password": temporary_password}

@app.patch("/api/municipal-entities/{entity_id}/staff/{user_id}")
def update_entity_staff(
    entity_id: int,
    user_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    is_manager = parse_is_manager(body)

    with transaction() as cursor:
        user = get_managed_user(cursor, current_user, user_id)
        if user["role"] != "Staff" or user["entity_id"] != entity_id:
            raise HTTPException(status_code=404, detail="User not found")
        cursor.execute(
            "UPDATE Users SET is_manager = %s WHERE user_id = %s", (is_manager, user_id)
        )
        cursor.execute(f"SELECT {USER_COLUMNS} FROM Users WHERE user_id = %s", (user_id,))
        return cursor.fetchone()

#~~~~~~#
# GYMS #
#~~~~~~#

@app.get("/api/gyms")
def list_gyms(
    name: str | None = None,
    address: str | None = None,
    entity_id: int | None = None,
    equipment_type_id: int | None = None,
    min_rating: float | None = None,
    lat: float | None = None,
    lng: float | None = None,
    radius_km: float | None = None,
):
    has_radius = any(v is not None for v in (lat, lng, radius_km))
    if has_radius and not all(v is not None for v in (lat, lng, radius_km)):
        raise HTTPException(
            status_code=400,
            detail="lat, lng, and radius_km must all be provided together",
        )
    if has_radius and (not -90 <= lat <= 90 or not -180 <= lng <= 180 or radius_km <= 0):
        raise HTTPException(status_code=400, detail="Invalid lat, lng, or radius_km")

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)

        if equipment_type_id is not None and all(
            v is None for v in (name, address, entity_id, min_rating, lat, lng, radius_km)
        ):
            cursor.callproc("sp_get_gyms_by_equipment", (equipment_type_id,))
            res = next(cursor.stored_results())
            return [
                row if isinstance(row, dict) else dict(zip(res.column_names, row))
                for row in res.fetchall()
            ]

        distance_sql = ""
        params = []
        if has_radius:
            distance_sql = """,
                (6371 * ACOS(LEAST(1, GREATEST(-1,
                    COS(RADIANS(%s)) * COS(RADIANS(g.latitude)) * COS(RADIANS(g.longitude) - RADIANS(%s))
                    + SIN(RADIANS(%s)) * SIN(RADIANS(g.latitude))
                )))) AS distance_km"""
            params.extend([lat, lng, lat])

        where = ["g.is_active = TRUE"]
        if name:
            where.append("g.gym_name LIKE CONCAT('%', %s, '%')")
            params.append(name.strip())
        if address:
            where.append("g.address LIKE CONCAT('%', %s, '%')")
            params.append(address.strip())
        if entity_id is not None:
            where.append("g.entity_id = %s")
            params.append(entity_id)
        if equipment_type_id is not None:
            where.append(
                "EXISTS (SELECT 1 FROM EquipmentInventory i WHERE i.gym_id = g.gym_id AND i.equipment_type_id = %s)"
            )
            params.append(equipment_type_id)
        if min_rating is not None:
            where.append("r.average_rating >= %s")
            params.append(min_rating)

        having = ""
        if has_radius:
            d_lat = radius_km / 111.32
            cos_lat = math.cos(math.radians(lat))
            d_lng = 180.0 if abs(cos_lat) < 1e-9 else radius_km / (111.32 * cos_lat)
            where.append("g.latitude BETWEEN %s AND %s AND g.longitude BETWEEN %s AND %s")
            params.extend([lat - d_lat, lat + d_lat, lng - d_lng, lng + d_lng])
            having = "HAVING distance_km <= %s"
            params.append(radius_km)

        order_by = (
            "distance_km"
            if has_radius
            else ("r.average_rating DESC, g.gym_name" if min_rating is not None else "g.gym_name")
        )

        sql = f"""
            SELECT g.gym_id, g.entity_id, g.gym_name, g.address,
                   g.latitude, g.longitude, g.accessibility_info, g.image_url,
                   r.average_rating, r.total_reviews{distance_sql}
            FROM OutdoorGyms g
            JOIN vw_gym_ratings_summary r ON r.gym_id = g.gym_id
            WHERE {' AND '.join(where)}
            {having}
            ORDER BY {order_by}
        """
        cursor.execute(sql, tuple(params))
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/municipal-entities/{entity_id}/gyms")
def list_entity_gyms(
    entity_id: int,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    assert_entity_access(current_user, entity_id)

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT entity_id FROM MunicipalEntities WHERE entity_id = %s",
            (entity_id,),
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Municipal entity not found")

        cursor.callproc("sp_get_gyms_by_municipality", (entity_id,))
        res = next(cursor.stored_results())
        return [
            row if isinstance(row, dict) else dict(zip(res.column_names, row))
            for row in res.fetchall()
        ]
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/stats")
def get_stats():
    """Totals for the home page. Municipalities are those whose subscription is open."""
    with transaction() as cursor:
        cursor.execute(
            f"""
            SELECT (SELECT COUNT(*) FROM OutdoorGyms WHERE is_active = TRUE) AS gyms,
                   (SELECT COUNT(DISTINCT s.entity_id) FROM MunicipalSubscriptions s
                    WHERE {SUBSCRIPTION_IS_OPEN}) AS municipalities,
                   (SELECT COUNT(*) FROM MaintenanceRequests WHERE request_status = 'Resolved') AS repairs
            """
        )
        return cursor.fetchone()

# Has to stay above /api/gyms/{gym_id}, which would take "favorites" as an ID.
@app.get("/api/gyms/favorites")
def list_favorite_gyms(limit: int = Query(3, ge=1, le=20)):
    """The gyms with the most check-ins so far this month (UTC), leaving out those with none."""
    with transaction() as cursor:
        cursor.execute(
            """
            SELECT g.gym_id, g.entity_id, g.gym_name, g.address,
                   g.latitude, g.longitude, g.accessibility_info, g.image_url,
                   r.average_rating, r.total_reviews, c.checkins,
                   (SELECT COUNT(*) FROM EquipmentInventory i WHERE i.gym_id = g.gym_id) AS equipment_types
            FROM (
                SELECT gym_id, COUNT(*) AS checkins
                FROM Checkins
                WHERE checked_in_at >= CURDATE() - INTERVAL DAYOFMONTH(CURDATE()) - 1 DAY
                GROUP BY gym_id
            ) c
            JOIN OutdoorGyms g ON g.gym_id = c.gym_id
            JOIN vw_gym_ratings_summary r ON r.gym_id = g.gym_id
            WHERE g.is_active = TRUE
            ORDER BY c.checkins DESC, r.average_rating DESC, g.gym_name
            LIMIT %s
            """,
            (limit,),
        )
        return cursor.fetchall()

@app.get("/api/gyms/{gym_id}")
def get_gym(gym_id: int):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            f"""
            SELECT g.gym_id, g.entity_id, g.gym_name, g.address,
                   g.latitude, g.longitude, g.accessibility_info, g.image_url, g.is_active,
                   {GYM_TAKES_REPORTS} AS takes_reports,
                   fn_get_gym_average_rating(g.gym_id) AS average_rating,
                   fn_get_gym_review_count(g.gym_id) AS total_reviews,
                   m.open_requests, m.resolved_requests
            FROM OutdoorGyms g
            JOIN vw_gym_maintenance_summary m ON m.gym_id = g.gym_id
            WHERE g.gym_id = %s
            """,
            (gym_id,),
        )
        gym = cursor.fetchone()
        if not gym:
            raise HTTPException(status_code=404, detail="Gym not found")
        return gym
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.post("/api/gyms", status_code=201)
def create_gym(
    body: dict,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    if current_user["role"] == "Staff":
        entity_id = current_user["entity_id"]
    else:
        entity_id = body.get("entity_id")
        if not isinstance(entity_id, int) or isinstance(entity_id, bool):
            raise HTTPException(
                status_code=400,
                detail="entity_id is required for Admin",
            )

    gym_name = (body.get("gym_name") or "").strip()
    address = (body.get("address") or "").strip()
    latitude = body.get("latitude")
    longitude = body.get("longitude")
    accessibility_info = body.get("accessibility_info")
    image_url = body.get("image_url")

    if not gym_name or not address:
        raise HTTPException(status_code=400, detail="gym_name and address are required")

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        assert_room_for_gym(cursor, entity_id)
        cursor.execute(
            """
            INSERT INTO OutdoorGyms (
                entity_id, gym_name, address, latitude, longitude,
                accessibility_info, image_url
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            (
                entity_id,
                gym_name,
                address,
                latitude,
                longitude,
                accessibility_info,
                image_url,
            ),
        )
        conn.commit()

        new_gym_id = cursor.lastrowid
        cursor.execute(
            """
            SELECT gym_id, entity_id, gym_name, address, latitude, longitude,
                   accessibility_info, image_url, is_active, created_at, updated_at
            FROM OutdoorGyms
            WHERE gym_id = %s
            """,
            (new_gym_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.put("/api/gyms/{gym_id}")
def update_gym(
    gym_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT gym_id, entity_id, gym_name, address, latitude, longitude,
                   accessibility_info, image_url, is_active
            FROM OutdoorGyms
            WHERE gym_id = %s
            """,
            (gym_id,),
        )
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Gym not found")

        assert_entity_access(current_user, existing["entity_id"])

        if "gym_name" in body:
            gym_name = (body["gym_name"] or "").strip()
            if not gym_name:
                raise HTTPException(status_code=400, detail="gym_name cannot be empty")
        else:
            gym_name = existing["gym_name"]

        if "address" in body:
            address = (body["address"] or "").strip()
            if not address:
                raise HTTPException(status_code=400, detail="address cannot be empty")
        else:
            address = existing["address"]

        latitude = body.get("latitude", existing["latitude"])
        longitude = body.get("longitude", existing["longitude"])
        accessibility_info = body.get("accessibility_info", existing["accessibility_info"])
        image_url = body.get("image_url", existing["image_url"])
        is_active = body.get("is_active", bool(existing["is_active"]))

        if not isinstance(is_active, bool):
            raise HTTPException(status_code=400, detail="is_active must be a boolean")

        if is_active and not existing["is_active"]:
            assert_room_for_gym(cursor, existing["entity_id"])

        cursor.execute(
            """
            UPDATE OutdoorGyms
            SET gym_name = %s, address = %s, latitude = %s, longitude = %s,
                accessibility_info = %s, image_url = %s, is_active = %s
            WHERE gym_id = %s
            """,
            (
                gym_name,
                address,
                latitude,
                longitude,
                accessibility_info,
                image_url,
                is_active,
                gym_id,
            ),
        )
        conn.commit()

        cursor.execute(
            """
            SELECT gym_id, entity_id, gym_name, address, latitude, longitude,
                   accessibility_info, image_url, is_active, created_at, updated_at
            FROM OutdoorGyms
            WHERE gym_id = %s
            """,
            (gym_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.delete("/api/gyms/{gym_id}", status_code=204)
def deactivate_gym(
    gym_id: int,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT gym_id, entity_id FROM OutdoorGyms WHERE gym_id = %s",
            (gym_id,),
        )
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Gym not found")

        assert_entity_access(current_user, existing["entity_id"])

        cursor.execute(
            """
            UPDATE OutdoorGyms
            SET is_active = FALSE
            WHERE gym_id = %s
            """,
            (gym_id,),
        )
        conn.commit()
        return Response(status_code=204)
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

#~~~~~~~~~~~~~~~~~~~~~~~#
# EQUIPMENT & INVENTORY #
#~~~~~~~~~~~~~~~~~~~~~~~#

@app.get("/api/equipment-types")
def list_equipment_types():
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT equipment_type_id, equipment_name, description, image_url, is_active
            FROM EquipmentTypes
            ORDER BY equipment_name
            """
        )
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.post("/api/equipment-types", status_code=201)
def create_equipment_type(
    body: dict,
    current_user: dict = Depends(require_roles("Admin")),
):
    equipment_name = (body.get("equipment_name") or "").strip()
    description = body.get("description")
    image_url = body.get("image_url")

    if not equipment_name:
        raise HTTPException(status_code=400, detail="equipment_name is required")

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            INSERT INTO EquipmentTypes (equipment_name, description, image_url)
            VALUES (%s, %s, %s)
            """,
            (equipment_name, description, image_url),
        )
        conn.commit()

        new_type_id = cursor.lastrowid
        cursor.execute(
            """
            SELECT equipment_type_id, equipment_name, description, image_url,
                   is_active, created_at, updated_at
            FROM EquipmentTypes
            WHERE equipment_type_id = %s
            """,
            (new_type_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e, "Equipment type already exists")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.put("/api/equipment-types/{equipment_type_id}")
def update_equipment_type(
    equipment_type_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT equipment_type_id, equipment_name, description, image_url, is_active
            FROM EquipmentTypes
            WHERE equipment_type_id = %s
            """,
            (equipment_type_id,),
        )
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Equipment type not found")

        if "equipment_name" in body:
            equipment_name = (body["equipment_name"] or "").strip()
            if not equipment_name:
                raise HTTPException(
                    status_code=400, detail="equipment_name cannot be empty"
                )
        else:
            equipment_name = existing["equipment_name"]

        description = body.get("description", existing["description"])
        image_url = body.get("image_url", existing["image_url"])
        is_active = body.get("is_active", bool(existing["is_active"]))

        if not isinstance(is_active, bool):
            raise HTTPException(status_code=400, detail="is_active must be a boolean")

        cursor.execute(
            """
            UPDATE EquipmentTypes
            SET equipment_name = %s, description = %s, image_url = %s, is_active = %s
            WHERE equipment_type_id = %s
            """,
            (equipment_name, description, image_url, is_active, equipment_type_id),
        )
        conn.commit()

        cursor.execute(
            """
            SELECT equipment_type_id, equipment_name, description, image_url,
                   is_active, created_at, updated_at
            FROM EquipmentTypes
            WHERE equipment_type_id = %s
            """,
            (equipment_type_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e, "Equipment type already exists")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/gyms/{gym_id}/inventory")
def list_gym_inventory(gym_id: int):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT gym_id FROM OutdoorGyms WHERE gym_id = %s",
            (gym_id,),
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Gym not found")

        cursor.execute(
            """
            SELECT equipment_type_id, equipment_name, quantity, condition_status
            FROM vw_gym_equipment_summary
            WHERE gym_id = %s
            ORDER BY equipment_name
            """,
            (gym_id,),
        )
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.post("/api/gyms/{gym_id}/inventory", status_code=201)
def add_gym_inventory(
    gym_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Staff")),
):
    equipment_type_id = body.get("equipment_type_id")
    quantity = body.get("quantity")
    condition_status = (body.get("condition_status") or "").strip()

    if (
        not isinstance(equipment_type_id, int)
        or isinstance(equipment_type_id, bool)
        or not isinstance(quantity, int)
        or isinstance(quantity, bool)
        or not condition_status
    ):
        raise HTTPException(
            status_code=400,
            detail="equipment_type_id (int), quantity (int), and condition_status are required",
        )

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            INSERT INTO EquipmentInventory (gym_id, equipment_type_id, quantity, condition_status)
            SELECT g.gym_id, t.equipment_type_id, %s, %s
            FROM OutdoorGyms g
            JOIN EquipmentTypes t ON t.equipment_type_id = %s AND t.is_active = TRUE
            WHERE g.gym_id = %s AND g.entity_id = %s
            """,
            (
                quantity,
                condition_status,
                equipment_type_id,
                gym_id,
                current_user["entity_id"],
            ),
        )
        if cursor.rowcount == 0:
            conn.rollback()
            raise HTTPException(
                status_code=404,
                detail="Gym not found in your municipality or equipment type is unavailable",
            )
        conn.commit()

        cursor.execute(
            """
            SELECT i.gym_id, i.equipment_type_id, t.equipment_name,
                   i.quantity, i.condition_status, i.last_updated
            FROM EquipmentInventory i
            JOIN EquipmentTypes t ON t.equipment_type_id = i.equipment_type_id
            WHERE i.gym_id = %s AND i.equipment_type_id = %s
            """,
            (gym_id, equipment_type_id),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e, "Equipment type already exists in this gym's inventory")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.put("/api/gyms/{gym_id}/inventory/{equipment_type_id}")
def update_gym_inventory(
    gym_id: int,
    equipment_type_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Staff")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT i.gym_id, i.equipment_type_id, i.quantity, i.condition_status
            FROM EquipmentInventory i
            JOIN OutdoorGyms g ON g.gym_id = i.gym_id
            WHERE i.gym_id = %s AND i.equipment_type_id = %s AND g.entity_id = %s
            """,
            (gym_id, equipment_type_id, current_user["entity_id"]),
        )
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(
                status_code=404,
                detail="Inventory item not found in your municipality",
            )

        if "quantity" in body:
            quantity = body["quantity"]
            if not isinstance(quantity, int) or isinstance(quantity, bool):
                raise HTTPException(
                    status_code=400, detail="quantity must be an integer"
                )
        else:
            quantity = existing["quantity"]

        if "condition_status" in body:
            condition_status = (body["condition_status"] or "").strip()
            if not condition_status:
                raise HTTPException(
                    status_code=400, detail="condition_status cannot be empty"
                )
        else:
            condition_status = existing["condition_status"]

        cursor.execute(
            """
            UPDATE EquipmentInventory i
            JOIN OutdoorGyms g ON g.gym_id = i.gym_id
            SET i.quantity = %s, i.condition_status = %s
            WHERE i.gym_id = %s AND i.equipment_type_id = %s AND g.entity_id = %s
            """,
            (
                quantity,
                condition_status,
                gym_id,
                equipment_type_id,
                current_user["entity_id"],
            ),
        )
        conn.commit()

        cursor.execute(
            """
            SELECT i.gym_id, i.equipment_type_id, t.equipment_name,
                   i.quantity, i.condition_status, i.last_updated
            FROM EquipmentInventory i
            JOIN EquipmentTypes t ON t.equipment_type_id = i.equipment_type_id
            WHERE i.gym_id = %s AND i.equipment_type_id = %s
            """,
            (gym_id, equipment_type_id),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.delete("/api/gyms/{gym_id}/inventory/{equipment_type_id}", status_code=204)
def delete_gym_inventory(
    gym_id: int,
    equipment_type_id: int,
    current_user: dict = Depends(require_roles("Staff")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            DELETE i
            FROM EquipmentInventory i
            JOIN OutdoorGyms g ON g.gym_id = i.gym_id
            WHERE i.gym_id = %s AND i.equipment_type_id = %s AND g.entity_id = %s
            """,
            (gym_id, equipment_type_id, current_user["entity_id"]),
        )
        if cursor.rowcount == 0:
            conn.rollback()
            raise HTTPException(
                status_code=404,
                detail="Inventory item not found in your municipality",
            )
        conn.commit()
        return Response(status_code=204)
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

#~~~~~~~~~#
# REVIEWS #
#~~~~~~~~~#

@app.get("/api/gyms/{gym_id}/reviews")
def list_gym_reviews(gym_id: int):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT gym_id FROM OutdoorGyms WHERE gym_id = %s",
            (gym_id,),
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Gym not found")

        cursor.execute(
            """
            SELECT r.review_id, r.user_id, u.first_name, u.last_name,
                   r.rating, r.comment, r.created_at, r.updated_at
            FROM Reviews r
            JOIN Users u ON u.user_id = r.user_id
            WHERE r.gym_id = %s
            ORDER BY r.created_at DESC
            """,
            (gym_id,),
        )
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/users/me/reviews")
def list_my_reviews(current_user: dict = Depends(require_roles("Member"))):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT r.review_id, r.gym_id, g.gym_name, r.rating, r.comment,
                   r.created_at, r.updated_at
            FROM Reviews r
            JOIN OutdoorGyms g ON g.gym_id = r.gym_id
            WHERE r.user_id = %s
            ORDER BY r.created_at DESC, r.review_id DESC
            """,
            (current_user["user_id"],),
        )
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.post("/api/gyms/{gym_id}/reviews", status_code=201)
def create_review(
    gym_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Member")),
):
    rating = body.get("rating")
    comment = body.get("comment")

    if not isinstance(rating, int) or isinstance(rating, bool):
        raise HTTPException(status_code=400, detail="rating (int) is required")

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT gym_id FROM OutdoorGyms WHERE gym_id = %s AND is_active = TRUE",
            (gym_id,),
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Gym not found or inactive")

        cursor.execute(
            """
            INSERT INTO Reviews (user_id, gym_id, rating, comment)
            VALUES (%s, %s, %s, %s)
            """,
            (current_user["user_id"], gym_id, rating, comment),
        )
        conn.commit()

        new_review_id = cursor.lastrowid
        cursor.execute(
            """
            SELECT review_id, user_id, gym_id, rating, comment, created_at, updated_at
            FROM Reviews
            WHERE review_id = %s
            """,
            (new_review_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e, "You have already reviewed this gym")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.put("/api/reviews/{review_id}")
def update_review(
    review_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Member")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT review_id, rating, comment
            FROM Reviews
            WHERE review_id = %s AND user_id = %s
            """,
            (review_id, current_user["user_id"]),
        )
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Review not found")

        if "rating" in body:
            rating = body["rating"]
            if not isinstance(rating, int) or isinstance(rating, bool):
                raise HTTPException(status_code=400, detail="rating must be an integer")
        else:
            rating = existing["rating"]

        comment = body.get("comment", existing["comment"])

        cursor.execute(
            """
            UPDATE Reviews
            SET rating = %s, comment = %s
            WHERE review_id = %s AND user_id = %s
            """,
            (rating, comment, review_id, current_user["user_id"]),
        )
        conn.commit()

        cursor.execute(
            """
            SELECT review_id, user_id, gym_id, rating, comment, created_at, updated_at
            FROM Reviews
            WHERE review_id = %s
            """,
            (review_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.delete("/api/reviews/{review_id}", status_code=204)
def delete_review(
    review_id: int,
    current_user: dict = Depends(require_roles("Member")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "DELETE FROM Reviews WHERE review_id = %s AND user_id = %s",
            (review_id, current_user["user_id"]),
        )
        if cursor.rowcount == 0:
            conn.rollback()
            raise HTTPException(status_code=404, detail="Review not found")
        conn.commit()
        return Response(status_code=204)
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

#~~~~~~~~~~~~~#
# MAINTENANCE #
#~~~~~~~~~~~~~#

@app.post("/api/gyms/{gym_id}/maintenance-requests", status_code=201)
def create_maintenance_request(
    gym_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Member")),
):
    description = (body.get("description") or "").strip()
    equipment_type_id = body.get("equipment_type_id")

    if not description:
        raise HTTPException(status_code=400, detail="description is required")
    if equipment_type_id is not None and (
        not isinstance(equipment_type_id, int) or isinstance(equipment_type_id, bool)
    ):
        raise HTTPException(
            status_code=400, detail="equipment_type_id must be an integer"
        )

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        assert_gym_takes_reports(cursor, gym_id)
        cursor.execute(
            """
            INSERT INTO MaintenanceRequests (gym_id, user_id, equipment_type_id, description)
            SELECT g.gym_id, %s, %s, %s
            FROM OutdoorGyms g
            WHERE g.gym_id = %s AND g.is_active = TRUE
            """,
            (current_user["user_id"], equipment_type_id, description, gym_id),
        )
        if cursor.rowcount == 0:
            conn.rollback()
            raise HTTPException(status_code=404, detail="Gym not found or inactive")
        conn.commit()

        new_request_id = cursor.lastrowid
        cursor.execute(
            """
            SELECT request_id, gym_id, user_id, equipment_type_id, description,
                   request_status, status_notes, submitted_at, updated_at, resolved_at
            FROM MaintenanceRequests
            WHERE request_id = %s
            """,
            (new_request_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

# Adds each request's history, oldest first. Gym pages show it to everyone, so names are
# a first name and last initial, like on reviews.
def with_updates(cursor, rows: list[dict]) -> list[dict]:
    requests = {row["request_id"]: {**row, "updates": []} for row in rows}
    if not requests:
        return []

    placeholders = ", ".join(["%s"] * len(requests))
    cursor.execute(
        f"""
        SELECT mu.update_id, mu.request_id, mu.previous_status, mu.new_status,
               mu.status_notes, mu.created_at,
               CONCAT(u.first_name, ' ', LEFT(u.last_name, 1), '.') AS author_name,
               CASE WHEN mu.user_id = mr.user_id THEN 'Reporter' ELSE u.role END AS author_role,
               e.entity_name AS author_entity
        FROM MaintenanceUpdates mu
        JOIN MaintenanceRequests mr ON mr.request_id = mu.request_id
        JOIN Users u ON u.user_id = mu.user_id
        LEFT JOIN MunicipalEntities e ON e.entity_id = u.entity_id
        WHERE mu.request_id IN ({placeholders})
        ORDER BY mu.update_id
        """,
        tuple(requests),
    )
    for update in cursor.fetchall():
        requests[update.pop("request_id")]["updates"].append(update)
    return list(requests.values())

@app.get("/api/gyms/{gym_id}/maintenance-requests")
def list_gym_maintenance_requests(gym_id: int):
    with transaction() as cursor:
        cursor.execute("SELECT gym_id FROM OutdoorGyms WHERE gym_id = %s", (gym_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Gym not found")

        cursor.execute(
            """
            SELECT mr.request_id, mr.gym_id, mr.equipment_type_id, et.equipment_name,
                   mr.description, mr.request_status, mr.submitted_at, mr.resolved_at,
                   CONCAT(ru.first_name, ' ', LEFT(ru.last_name, 1), '.') AS reporter_name
            FROM MaintenanceRequests mr
            JOIN Users ru ON ru.user_id = mr.user_id
            LEFT JOIN EquipmentTypes et ON et.equipment_type_id = mr.equipment_type_id
            WHERE mr.gym_id = %s
            ORDER BY mr.submitted_at DESC, mr.request_id DESC
            """,
            (gym_id,),
        )
        return with_updates(cursor, cursor.fetchall())

@app.get("/api/users/me/maintenance-requests")
def list_my_maintenance_requests(
    current_user: dict = Depends(require_roles("Member")),
):
    with transaction() as cursor:
        cursor.execute(
            f"""
            SELECT mr.request_id, mr.gym_id, g.gym_name, g.is_active,
                   {GYM_TAKES_REPORTS} AS takes_reports, mr.equipment_type_id,
                   et.equipment_name, mr.description, mr.request_status,
                   mr.status_notes, mr.submitted_at, mr.resolved_at
            FROM MaintenanceRequests mr
            JOIN OutdoorGyms g ON g.gym_id = mr.gym_id
            LEFT JOIN EquipmentTypes et ON et.equipment_type_id = mr.equipment_type_id
            WHERE mr.user_id = %s
            ORDER BY mr.submitted_at DESC, mr.request_id DESC
            """,
            (current_user["user_id"],),
        )
        return with_updates(cursor, cursor.fetchall())

@app.get("/api/maintenance-requests/{request_id}")
def get_maintenance_request(
    request_id: int,
    current_user: dict = Depends(require_roles("Member", "Staff", "Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT mr.request_id, mr.gym_id, g.entity_id, mr.user_id,
                   CONCAT(ru.first_name, ' ', LEFT(ru.last_name, 1), '.') AS reporter_name,
                   mr.equipment_type_id, mr.description, mr.request_status,
                   mr.status_notes, mr.submitted_at, mr.updated_at, mr.resolved_at
            FROM MaintenanceRequests mr
            JOIN Users ru ON ru.user_id = mr.user_id
            JOIN OutdoorGyms g ON g.gym_id = mr.gym_id
            WHERE mr.request_id = %s
            """,
            (request_id,),
        )
        req = cursor.fetchone()
        if not req:
            raise HTTPException(
                status_code=404, detail="Maintenance request not found"
            )

        if (
            current_user["role"] == "Member"
            and req["user_id"] != current_user["user_id"]
        ):
            raise HTTPException(
                status_code=403,
                detail="You do not have access to this maintenance request",
            )
        if current_user["role"] == "Staff":
            assert_entity_access(current_user, req["entity_id"])

        return req
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/municipal-entities/{entity_id}/maintenance-requests")
def list_entity_maintenance_requests(
    entity_id: int,
    status: str | None = None,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    assert_entity_access(current_user, entity_id)
    status = (status or "").strip() or None

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT entity_id FROM MunicipalEntities WHERE entity_id = %s",
            (entity_id,),
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Municipal entity not found")

        sql = """
            SELECT mr.request_id, mr.gym_id, g.gym_name, mr.user_id,
                   mr.equipment_type_id, et.equipment_name, mr.description, mr.request_status,
                   mr.submitted_at, mr.resolved_at,
                   CONCAT(ru.first_name, ' ', LEFT(ru.last_name, 1), '.') AS reporter_name
            FROM MaintenanceRequests mr
            JOIN OutdoorGyms g ON g.gym_id = mr.gym_id
            JOIN Users ru ON ru.user_id = mr.user_id
            LEFT JOIN EquipmentTypes et ON et.equipment_type_id = mr.equipment_type_id
            WHERE g.entity_id = %s
        """
        params = [entity_id]
        if status:
            sql += " AND mr.request_status = %s"
            params.append(status)
        sql += " ORDER BY mr.submitted_at DESC"

        cursor.execute(sql, tuple(params))
        return with_updates(cursor, cursor.fetchall())
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.patch("/api/maintenance-requests/{request_id}/status")
def update_maintenance_request_status(
    request_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Staff")),
):
    allowed_statuses = {"Pending", "In Progress", "Resolved", "Rejected"}
    request_status = (body.get("request_status") or "").strip()
    status_notes = body.get("status_notes")

    if request_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="request_status must be one of: Pending, In Progress, Resolved, Rejected",
        )

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        conn.start_transaction()

        cursor.execute(
            """
            SELECT mr.request_status
            FROM MaintenanceRequests mr
            JOIN OutdoorGyms g ON g.gym_id = mr.gym_id
            WHERE mr.request_id = %s AND g.entity_id = %s
            FOR UPDATE OF mr
            """,
            (request_id, current_user["entity_id"]),
        )
        existing = cursor.fetchone()
        if not existing:
            conn.rollback()
            raise HTTPException(
                status_code=404,
                detail="Maintenance request not found in your municipality",
            )

        previous_status = existing["request_status"]
        if previous_status == "Cancelled":
            conn.rollback()
            raise HTTPException(
                status_code=409,
                detail="Cancelled maintenance requests cannot be updated",
            )

        cursor.execute(
            """
            UPDATE MaintenanceRequests mr
            JOIN OutdoorGyms g ON g.gym_id = mr.gym_id
            SET mr.request_status = %s,
                mr.status_notes = %s,
                -- A note added later doesn't change when it was fixed.
                mr.resolved_at = CASE WHEN %s = 'Resolved' THEN COALESCE(mr.resolved_at, CURRENT_TIMESTAMP) END
            WHERE mr.request_id = %s
              AND g.entity_id = %s
              AND mr.request_status <> 'Cancelled'
            """,
            (
                request_status,
                status_notes,
                request_status,
                request_id,
                current_user["entity_id"],
            ),
        )

        cursor.execute(
            """
            INSERT INTO MaintenanceUpdates (
                request_id, user_id, previous_status, new_status, status_notes
            )
            VALUES (%s, %s, %s, %s, %s)
            """,
            (
                request_id,
                current_user["user_id"],
                previous_status,
                request_status,
                status_notes,
            ),
        )
        conn.commit()

        cursor.execute(
            """
            SELECT request_id, gym_id, user_id, equipment_type_id, description,
                   request_status, status_notes, submitted_at, updated_at, resolved_at
            FROM MaintenanceRequests
            WHERE request_id = %s
            """,
            (request_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

# A note from any member, such as "still broken". It joins the history without changing
# the status, so previous_status and new_status are the same.
@app.post("/api/maintenance-requests/{request_id}/updates", status_code=201)
def add_maintenance_request_update(
    request_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Member")),
):
    note = body.get("note")
    note = note.strip() if isinstance(note, str) else ""
    if not note:
        raise HTTPException(status_code=400, detail="Write an update first")
    if len(note) > 1000:
        raise HTTPException(status_code=400, detail="Updates can be up to 1000 characters")

    with transaction() as cursor:
        cursor.execute(
            """
            SELECT gym_id, request_status
            FROM MaintenanceRequests
            WHERE request_id = %s
            FOR UPDATE
            """,
            (request_id,),
        )
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Maintenance request not found")

        status = existing["request_status"]
        if status not in ("Pending", "In Progress"):
            raise HTTPException(
                status_code=409,
                detail="This request is closed, so it can't be updated. You can send a new one.",
            )
        assert_gym_takes_reports(cursor, existing["gym_id"])

        cursor.execute(
            """
            INSERT INTO MaintenanceUpdates (
                request_id, user_id, previous_status, new_status, status_notes
            )
            VALUES (%s, %s, %s, %s, %s)
            """,
            (request_id, current_user["user_id"], status, status, note),
        )
        cursor.execute(
            """
            SELECT update_id, request_id, previous_status, new_status, status_notes, created_at
            FROM MaintenanceUpdates
            WHERE update_id = %s
            """,
            (cursor.lastrowid,),
        )
        return cursor.fetchone()

@app.delete("/api/maintenance-requests/{request_id}", status_code=204)
def cancel_maintenance_request(
    request_id: int,
    current_user: dict = Depends(require_roles("Member")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        conn.start_transaction()

        cursor.execute(
            """
            SELECT request_status
            FROM MaintenanceRequests
            WHERE request_id = %s AND user_id = %s
            FOR UPDATE
            """,
            (request_id, current_user["user_id"]),
        )
        existing = cursor.fetchone()
        if not existing:
            conn.rollback()
            raise HTTPException(
                status_code=404, detail="Maintenance request not found"
            )

        previous_status = existing["request_status"]
        if previous_status not in ("Pending", "In Progress"):
            conn.rollback()
            raise HTTPException(
                status_code=409,
                detail="Only Pending or In Progress maintenance requests can be cancelled",
            )

        cursor.execute(
            """
            UPDATE MaintenanceRequests
            SET request_status = 'Cancelled',
                status_notes = 'Cancelled by the member.',
                resolved_at = NULL
            WHERE request_id = %s
              AND user_id = %s
              AND request_status IN ('Pending', 'In Progress')
            """,
            (request_id, current_user["user_id"]),
        )

        cursor.execute(
            """
            INSERT INTO MaintenanceUpdates (
                request_id, user_id, previous_status, new_status, status_notes
            )
            VALUES (%s, %s, %s, 'Cancelled', 'Cancelled by the member.')
            """,
            (request_id, current_user["user_id"], previous_status),
        )
        conn.commit()
        return Response(status_code=204)
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/maintenance-requests/{request_id}/history")
def list_maintenance_request_history(
    request_id: int,
    current_user: dict = Depends(require_roles("Member", "Staff", "Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT mr.request_id, mr.user_id, g.entity_id
            FROM MaintenanceRequests mr
            JOIN OutdoorGyms g ON g.gym_id = mr.gym_id
            WHERE mr.request_id = %s
            """,
            (request_id,),
        )
        req = cursor.fetchone()
        if not req:
            raise HTTPException(
                status_code=404, detail="Maintenance request not found"
            )

        if (
            current_user["role"] == "Member"
            and req["user_id"] != current_user["user_id"]
        ):
            raise HTTPException(
                status_code=403,
                detail="You do not have access to this maintenance request",
            )
        if current_user["role"] == "Staff":
            assert_entity_access(current_user, req["entity_id"])

        cursor.execute(
            """
            SELECT mu.*, u.first_name, u.last_name
            FROM MaintenanceUpdates mu
            JOIN Users u ON u.user_id = mu.user_id
            WHERE mu.request_id = %s
            ORDER BY mu.update_id ASC
            """,
            (request_id,),
        )
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

#~~~~~~~~~~~~~~~~~~~~~~~#
# SUBSCRIPTIONS & PLANS #
#~~~~~~~~~~~~~~~~~~~~~~~#

@app.get("/api/subscription-plans")
def list_subscription_plans():
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT plan_id, plan_name, monthly_price, max_gyms, description, is_active
            FROM SubscriptionPlans
            ORDER BY monthly_price ASC, plan_name ASC
            """
        )
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/subscription-plans/{plan_id}")
def get_subscription_plan(plan_id: int):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT plan_id, plan_name, monthly_price, max_gyms, description,
                   is_active, created_at, updated_at
            FROM SubscriptionPlans
            WHERE plan_id = %s
            """,
            (plan_id,),
        )
        plan = cursor.fetchone()
        if not plan:
            raise HTTPException(status_code=404, detail="Subscription plan not found")
        return plan
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.post("/api/subscription-plans", status_code=201)
def create_subscription_plan(
    body: dict,
    current_user: dict = Depends(require_roles("Admin")),
):
    plan_name = (body.get("plan_name") or "").strip()
    monthly_price = body.get("monthly_price")
    max_gyms = parse_max_gyms(body.get("max_gyms"))
    description = body.get("description")

    if (
        not plan_name
        or not isinstance(monthly_price, (int, float))
        or isinstance(monthly_price, bool)
    ):
        raise HTTPException(
            status_code=400,
            detail="plan_name and monthly_price (number) are required",
        )

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            INSERT INTO SubscriptionPlans (plan_name, monthly_price, max_gyms, description)
            VALUES (%s, %s, %s, %s)
            """,
            (plan_name, monthly_price, max_gyms, description),
        )
        conn.commit()

        new_plan_id = cursor.lastrowid
        cursor.execute(
            """
            SELECT plan_id, plan_name, monthly_price, max_gyms, description,
                   is_active, created_at, updated_at
            FROM SubscriptionPlans
            WHERE plan_id = %s
            """,
            (new_plan_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e, "Subscription plan already exists")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.put("/api/subscription-plans/{plan_id}")
def update_subscription_plan(
    plan_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT plan_id, plan_name, monthly_price, max_gyms, description, is_active
            FROM SubscriptionPlans
            WHERE plan_id = %s
            """,
            (plan_id,),
        )
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Subscription plan not found")

        if "plan_name" in body:
            plan_name = (body["plan_name"] or "").strip()
            if not plan_name:
                raise HTTPException(status_code=400, detail="plan_name cannot be empty")
        else:
            plan_name = existing["plan_name"]

        if "monthly_price" in body:
            monthly_price = body["monthly_price"]
            if not isinstance(monthly_price, (int, float)) or isinstance(
                monthly_price, bool
            ):
                raise HTTPException(
                    status_code=400, detail="monthly_price must be a number"
                )
        else:
            monthly_price = existing["monthly_price"]

        max_gyms = parse_max_gyms(body.get("max_gyms", existing["max_gyms"]))
        description = body.get("description", existing["description"])
        is_active = body.get("is_active", bool(existing["is_active"]))

        if not isinstance(is_active, bool):
            raise HTTPException(status_code=400, detail="is_active must be a boolean")

        cursor.execute(
            """
            UPDATE SubscriptionPlans
            SET plan_name = %s, monthly_price = %s, max_gyms = %s, description = %s,
                is_active = %s
            WHERE plan_id = %s
            """,
            (plan_name, monthly_price, max_gyms, description, is_active, plan_id),
        )
        conn.commit()

        cursor.execute(
            """
            SELECT plan_id, plan_name, monthly_price, max_gyms, description,
                   is_active, created_at, updated_at
            FROM SubscriptionPlans
            WHERE plan_id = %s
            """,
            (plan_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e, "Subscription plan already exists")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

# Reads subscriptions the way the dashboards show them. "Expired" isn't stored: it's an Active
# one whose paid time has run out, so nothing has to run each night to set it.
SUBSCRIPTION_SQL = f"""
    SELECT s.subscription_id, s.entity_id, e.entity_name, s.plan_id, p.plan_name, p.max_gyms,
           CASE WHEN s.subscription_status = 'Active' AND s.end_date < CURRENT_DATE()
                THEN 'Expired' ELSE s.subscription_status END AS subscription_status,
           s.monthly_price, s.start_date, s.end_date, {SUBSCRIPTION_IS_OPEN} AS is_open
    FROM MunicipalSubscriptions s
    JOIN MunicipalEntities e ON e.entity_id = s.entity_id
    JOIN SubscriptionPlans p ON p.plan_id = s.plan_id
"""

def get_subscription(cursor, subscription_id: int) -> dict:
    cursor.execute(SUBSCRIPTION_SQL + " WHERE s.subscription_id = %s", (subscription_id,))
    return cursor.fetchone()

def month_end(start: date) -> date:
    """The last day of the month that begins on start: Jan 15 to Feb 14, Jan 31 to Feb 28."""
    year, month = (start.year, start.month + 1) if start.month < 12 else (start.year + 1, 1)
    try:
        following = date(year, month, start.day)
    except ValueError:
        # That month is too short, so this one covers all of it.
        following = date(year + month // 12, month % 12 + 1, 1)
    return following - timedelta(days=1)

def get_today(cursor) -> date:
    cursor.execute("SELECT CURRENT_DATE() AS today")
    return cursor.fetchone()["today"]

def lock_entity(cursor, entity_id: int):
    """Makes changes to one city's subscription, payments, and gyms take turns."""
    cursor.execute(
        "SELECT entity_id, is_active FROM MunicipalEntities WHERE entity_id = %s FOR UPDATE",
        (entity_id,),
    )
    entity = cursor.fetchone()
    if not entity:
        raise HTTPException(status_code=404, detail="Municipal entity not found")
    return entity

def lock_subscription(cursor, current_user: dict, subscription_id: int) -> dict:
    """For an admin, or a manager of the subscription's city. The status is the stored one."""
    cursor.execute(
        "SELECT entity_id FROM MunicipalSubscriptions WHERE subscription_id = %s",
        (subscription_id,),
    )
    found = cursor.fetchone()
    if not found:
        raise HTTPException(status_code=404, detail="Subscription not found")
    assert_manager_access(cursor, current_user, found["entity_id"])
    lock_entity(cursor, found["entity_id"])
    cursor.execute(
        """
        SELECT subscription_id, entity_id, plan_id, monthly_price, start_date, end_date,
               subscription_status
        FROM MunicipalSubscriptions
        WHERE subscription_id = %s
        FOR UPDATE
        """,
        (subscription_id,),
    )
    return cursor.fetchone()

def save_next_invoice(cursor, subscription_id: int):
    """Create a subscription's unpaid invoice, or bring the one it has up to date.

    It's for the month after the paid time ends, at the current price. The first invoice
    has no dates, because its month starts on the day it's paid.
    """
    cursor.execute(
        """
        SELECT subscription_status, monthly_price, end_date
        FROM MunicipalSubscriptions
        WHERE subscription_id = %s
        FOR UPDATE
        """,
        (subscription_id,),
    )
    subscription = cursor.fetchone()
    start = end = None
    if subscription["subscription_status"] == "Active" and subscription["end_date"]:
        start = subscription["end_date"] + timedelta(days=1)
        end = month_end(start)

    cursor.execute(
        """
        SELECT payment_id FROM Payments
        WHERE subscription_id = %s AND payment_status = 'Pending'
        ORDER BY payment_id
        LIMIT 1
        FOR UPDATE
        """,
        (subscription_id,),
    )
    invoice = cursor.fetchone()
    if invoice:
        cursor.execute(
            """
            UPDATE Payments
            SET amount = %s, billing_period_start = %s, billing_period_end = %s
            WHERE payment_id = %s
            """,
            (subscription["monthly_price"], start, end, invoice["payment_id"]),
        )
    else:
        cursor.execute(
            """
            INSERT INTO Payments (
                subscription_id, amount, payment_status, billing_period_start, billing_period_end
            )
            VALUES (%s, %s, 'Pending', %s, %s)
            """,
            (subscription_id, subscription["monthly_price"], start, end),
        )

def delete_unpaid_invoices(cursor, subscription_id: int):
    cursor.execute(
        "DELETE FROM Payments WHERE subscription_id = %s AND payment_status = 'Pending'",
        (subscription_id,),
    )

def assert_no_live_subscription(cursor, entity_id: int, other_than: int = 0):
    """A city has one subscription at a time, counting an expired one it can still renew."""
    cursor.execute(
        f"""
        SELECT s.subscription_status, s.end_date
        FROM MunicipalSubscriptions s
        WHERE s.entity_id = %s AND s.subscription_id <> %s
          AND (s.subscription_status IN ('Pending', 'Active', 'Suspended') OR {SUBSCRIPTION_IS_OPEN})
        LIMIT 1
        FOR UPDATE
        """,
        (entity_id, other_than),
    )
    if cursor.fetchone():
        raise HTTPException(
            status_code=409,
            detail="This city already has a subscription. Change or renew that one on the Billing page.",
        )

def assert_gyms_fit(cursor, entity_id: int, plan: dict):
    if plan["max_gyms"] is None:
        return
    cursor.execute(
        "SELECT gym_id FROM OutdoorGyms WHERE entity_id = %s AND is_active = TRUE FOR SHARE",
        (entity_id,),
    )
    open_gyms = len(cursor.fetchall())
    if open_gyms > plan["max_gyms"]:
        raise HTTPException(
            status_code=409,
            detail=f"The {plan['plan_name']} plan's limit for open gyms is {plan['max_gyms']}, "
            f"and this city has {open_gyms}. Close some first, or choose a bigger plan.",
        )

def start_subscription(cursor, entity_id: int, plan_id: int) -> int:
    """Add a pending subscription and its first invoice. Paying the invoice starts it."""
    entity = lock_entity(cursor, entity_id)
    if not entity["is_active"]:
        raise HTTPException(status_code=409, detail="The municipality is inactive")
    assert_no_live_subscription(cursor, entity_id)
    cursor.execute(
        """
        SELECT plan_name, monthly_price, max_gyms
        FROM SubscriptionPlans
        WHERE plan_id = %s AND is_active = TRUE
        FOR SHARE
        """,
        (plan_id,),
    )
    plan = cursor.fetchone()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found, or no longer offered")
    assert_gyms_fit(cursor, entity_id, plan)
    cursor.execute(
        """
        INSERT INTO MunicipalSubscriptions (
            entity_id, plan_id, monthly_price, start_date, subscription_status
        )
        VALUES (%s, %s, %s, CURRENT_DATE(), 'Pending')
        """,
        (entity_id, plan_id, plan["monthly_price"]),
    )
    subscription_id = cursor.lastrowid
    save_next_invoice(cursor, subscription_id)
    return subscription_id

@app.get("/api/municipal-entities/{entity_id}/subscriptions")
def list_entity_subscriptions(
    entity_id: int,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    with transaction() as cursor:
        assert_manager_access(cursor, current_user, entity_id)
        cursor.execute(
            "SELECT entity_id FROM MunicipalEntities WHERE entity_id = %s", (entity_id,)
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Municipal entity not found")
        cursor.execute(
            SUBSCRIPTION_SQL
            + " WHERE s.entity_id = %s ORDER BY s.start_date DESC, s.subscription_id DESC",
            (entity_id,),
        )
        return cursor.fetchall()

@app.post("/api/municipal-entities/{entity_id}/subscriptions", status_code=201)
def create_entity_subscription(
    entity_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Admin")),
):
    """Start a city again after its last subscription ended."""
    plan_id = body.get("plan_id")
    if not isinstance(plan_id, int) or isinstance(plan_id, bool):
        raise HTTPException(status_code=400, detail="plan_id (int) is required")
    with transaction() as cursor:
        return get_subscription(cursor, start_subscription(cursor, entity_id, plan_id))

@app.put("/api/municipal-entities/{entity_id}/subscription")
def change_entity_plan(
    entity_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    """Move a city to another plan today.

    The new gym limit applies now, and the new price from the next invoice. Paid invoices
    keep the amount that was paid.
    """
    plan_id = body.get("plan_id")
    if not isinstance(plan_id, int) or isinstance(plan_id, bool):
        raise HTTPException(status_code=400, detail="plan_id (int) is required")

    with transaction() as cursor:
        require_account_manager(cursor, current_user, entity_id)
        # The same lock as assert_room_for_gym, so a gym can't be added meanwhile.
        lock_entity(cursor, entity_id)

        cursor.execute(
            """
            SELECT subscription_id, plan_id
            FROM MunicipalSubscriptions
            WHERE entity_id = %s AND subscription_status IN ('Pending', 'Active')
            ORDER BY subscription_status = 'Active' DESC
            LIMIT 1
            FOR UPDATE
            """,
            (entity_id,),
        )
        current = cursor.fetchone()
        if not current:
            raise HTTPException(
                status_code=409, detail="There's no subscription to change. Undo cancelling it first, or contact Vigor."
            )
        if current["plan_id"] == plan_id:
            raise HTTPException(status_code=409, detail="You're already on this plan")

        cursor.execute(
            """
            SELECT plan_name, monthly_price, max_gyms
            FROM SubscriptionPlans
            WHERE plan_id = %s AND is_active = TRUE
            FOR SHARE
            """,
            (plan_id,),
        )
        plan = cursor.fetchone()
        if not plan:
            raise HTTPException(status_code=404, detail="Plan not found, or no longer offered")

        assert_gyms_fit(cursor, entity_id, plan)
        cursor.execute(
            """
            UPDATE MunicipalSubscriptions
            SET plan_id = %s, monthly_price = %s
            WHERE subscription_id = %s
            """,
            (plan_id, plan["monthly_price"], current["subscription_id"]),
        )
        save_next_invoice(cursor, current["subscription_id"])
        return get_subscription(cursor, current["subscription_id"])

@app.patch("/api/subscriptions/{subscription_id}/status")
def update_subscription_status(
    subscription_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Admin")),
):
    allowed_statuses = {"Pending", "Active", "Cancelled", "Expired", "Suspended"}
    subscription_status = body.get("subscription_status")
    if (
        not isinstance(subscription_status, str)
        or subscription_status.strip() not in allowed_statuses
    ):
        raise HTTPException(
            status_code=400,
            detail="subscription_status must be one of: Pending, Active, Cancelled, Expired, Suspended",
        )
    subscription_status = subscription_status.strip()

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT subscription_id, end_date
            FROM MunicipalSubscriptions
            WHERE subscription_id = %s
            """,
            (subscription_id,),
        )
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Subscription not found")

        if "end_date" in body:
            end_date = body["end_date"]
            if end_date is not None:
                if not isinstance(end_date, str):
                    raise HTTPException(
                        status_code=400,
                        detail="end_date must be a YYYY-MM-DD string or null",
                    )
                end_date = end_date.strip()
                try:
                    date.fromisoformat(end_date)
                except ValueError:
                    raise HTTPException(
                        status_code=400,
                        detail="end_date must be a valid YYYY-MM-DD date",
                    )
        else:
            end_date = existing["end_date"]

        cursor.execute(
            """
            UPDATE MunicipalSubscriptions
            SET subscription_status = %s, end_date = %s
            WHERE subscription_id = %s
            """,
            (subscription_status, end_date, subscription_id),
        )
        conn.commit()

        cursor.execute(
            """
            SELECT subscription_id, entity_id, plan_id, monthly_price,
                   start_date, end_date, subscription_status, created_at, updated_at
            FROM MunicipalSubscriptions
            WHERE subscription_id = %s
            """,
            (subscription_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e, "Municipality already has an active subscription")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.delete("/api/subscriptions/{subscription_id}", status_code=204)
def cancel_subscription(
    subscription_id: int,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    """Stop a subscription from renewing. The dashboard stays open until the paid time ends."""
    with transaction() as cursor:
        subscription = lock_subscription(cursor, current_user, subscription_id)
        status = subscription["subscription_status"]
        if status not in ("Pending", "Active", "Suspended"):
            raise HTTPException(status_code=409, detail="This subscription has already ended")
        if status == "Pending" and current_user["role"] != "Admin":
            raise HTTPException(
                status_code=403, detail="Contact Vigor to cancel before your subscription starts"
            )

        # One that never started has no paid time, so it gets no end date.
        end_date = None
        if status != "Pending":
            yesterday = get_today(cursor) - timedelta(days=1)
            end_date = subscription["end_date"] or max(subscription["start_date"], yesterday)
        cursor.execute(
            """
            UPDATE MunicipalSubscriptions
            SET subscription_status = 'Cancelled', end_date = %s
            WHERE subscription_id = %s
            """,
            (end_date, subscription_id),
        )
        delete_unpaid_invoices(cursor, subscription_id)
    return Response(status_code=204)

@app.post("/api/subscriptions/{subscription_id}/resume")
def resume_subscription(
    subscription_id: int,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    """Undo cancelling, while the paid time lasts."""
    with transaction() as cursor:
        subscription = lock_subscription(cursor, current_user, subscription_id)
        end_date = subscription["end_date"]
        if subscription["subscription_status"] != "Cancelled":
            raise HTTPException(status_code=409, detail="This subscription isn't cancelled")
        if not end_date or end_date < get_today(cursor):
            raise HTTPException(
                status_code=409, detail="This subscription has ended. Contact Vigor to start again."
            )
        assert_no_live_subscription(cursor, subscription["entity_id"], subscription_id)
        cursor.execute(
            "UPDATE MunicipalSubscriptions SET subscription_status = 'Active' WHERE subscription_id = %s",
            (subscription_id,),
        )
        save_next_invoice(cursor, subscription_id)
        return get_subscription(cursor, subscription_id)

#~~~~~~~~~~~~~~~#
# PLAN REQUESTS #
#~~~~~~~~~~~~~~~#

PLAN_REQUEST_SQL = """
    SELECT r.plan_request_id, r.plan_id, p.plan_name, p.monthly_price, r.entity_id,
           r.city_name, r.contact_name, r.contact_email, r.contact_phone, r.message,
           r.request_status, r.created_at, r.updated_at
    FROM PlanRequests r
    JOIN SubscriptionPlans p ON p.plan_id = r.plan_id
"""

def lock_pending_plan_request(cursor, plan_request_id: int) -> dict:
    cursor.execute(
        """
        SELECT plan_request_id, plan_id, city_name, contact_email,
               contact_phone, request_status
        FROM PlanRequests
        WHERE plan_request_id = %s
        FOR UPDATE
        """,
        (plan_request_id,),
    )
    plan_request = cursor.fetchone()
    if not plan_request:
        raise HTTPException(status_code=404, detail="Plan request not found")
    if plan_request["request_status"] != "Pending":
        raise HTTPException(
            status_code=409,
            detail=f"This request was already {plan_request['request_status'].lower()}",
        )
    return plan_request

@app.post("/api/plan-requests", status_code=201)
def create_plan_request(body: dict):
    plan_id = body.get("plan_id")
    if not isinstance(plan_id, int) or isinstance(plan_id, bool):
        raise HTTPException(status_code=400, detail="plan_id (int) is required")

    # Field name -> longest value allowed
    limits = {
        "city_name": 150,
        "contact_name": 200,
        "contact_email": 255,
        "contact_phone": 30,
        "message": 1000,
    }
    fields = {}
    for name, limit in limits.items():
        value = body.get(name)
        if value is not None and not isinstance(value, str):
            raise HTTPException(status_code=400, detail=f"{name} must be a string")
        fields[name] = (value or "").strip() or None
        if fields[name] and len(fields[name]) > limit:
            raise HTTPException(
                status_code=400, detail=f"{name} must be {limit} characters or fewer"
            )

    if not all([fields["city_name"], fields["contact_name"], fields["contact_email"]]):
        raise HTTPException(
            status_code=400,
            detail="city_name, contact_name, and contact_email are required",
        )
    if "@" not in fields["contact_email"]:
        raise HTTPException(status_code=400, detail="contact_email must be a valid email")

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT plan_request_id
            FROM PlanRequests
            WHERE city_name = %s AND contact_email = %s AND request_status = 'Pending'
            LIMIT 1
            """,
            (fields["city_name"], fields["contact_email"]),
        )
        if cursor.fetchone():
            raise HTTPException(
                status_code=409,
                detail="We already have your request and will be in touch",
            )

        cursor.execute(
            """
            INSERT INTO PlanRequests (
                plan_id, city_name, contact_name, contact_email, contact_phone, message
            )
            SELECT plan_id, %s, %s, %s, %s, %s
            FROM SubscriptionPlans
            WHERE plan_id = %s AND is_active = TRUE
            """,
            (*fields.values(), plan_id),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="That plan isn't available")
        conn.commit()
        return {"plan_request_id": cursor.lastrowid, "request_status": "Pending"}
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/plan-requests")
def list_plan_requests(
    status: str | None = None,
    current_user: dict = Depends(require_roles("Admin")),
):
    status = (status or "").strip() or None

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        sql = PLAN_REQUEST_SQL
        params = []
        if status:
            sql += " WHERE r.request_status = %s"
            params.append(status)
        sql += " ORDER BY r.created_at DESC, r.plan_request_id DESC"
        cursor.execute(sql, tuple(params))
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.post("/api/plan-requests/{plan_request_id}/approve")
def approve_plan_request(
    plan_request_id: int,
    body: dict,
    response: Response,
    current_user: dict = Depends(require_roles("Admin")),
):
    """Set a city up in one go: its record, subscription, first invoice, and first manager.

    entity_id attaches it to a municipality that already exists. manager is optional, for
    cities that already have one.
    """
    entity_id = body.get("entity_id")
    if entity_id is not None and (
        not isinstance(entity_id, int) or isinstance(entity_id, bool)
    ):
        raise HTTPException(status_code=400, detail="entity_id must be an integer")
    account = body.get("manager")
    if account is not None:
        if not isinstance(account, dict):
            raise HTTPException(status_code=400, detail="manager must be an object")
        account = parse_new_account(account)
        temporary_password = generate_temporary_password()
        password_hash = hash_password(temporary_password)

    with transaction("Email is already registered") as cursor:
        plan_request = lock_pending_plan_request(cursor, plan_request_id)
        if entity_id is None:
            cursor.execute(
                """
                INSERT INTO MunicipalEntities (entity_name, contact_email, contact_phone)
                VALUES (%s, %s, %s)
                """,
                (
                    plan_request["city_name"],
                    plan_request["contact_email"],
                    plan_request["contact_phone"],
                ),
            )
            entity_id = cursor.lastrowid

        start_subscription(cursor, entity_id, plan_request["plan_id"])
        manager = None
        if account:
            user = insert_account(cursor, account, password_hash, "Staff", entity_id, True)
            manager = {"user": user, "temporary_password": temporary_password}

        cursor.execute(
            """
            UPDATE PlanRequests
            SET request_status = 'Approved', entity_id = %s
            WHERE plan_request_id = %s
            """,
            (entity_id, plan_request_id),
        )
        cursor.execute(
            PLAN_REQUEST_SQL + " WHERE r.plan_request_id = %s", (plan_request_id,)
        )
        approved = cursor.fetchone()

    response.headers["Cache-Control"] = "no-store"
    return {**approved, "manager": manager}

@app.post("/api/plan-requests/{plan_request_id}/decline")
def decline_plan_request(
    plan_request_id: int,
    current_user: dict = Depends(require_roles("Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        conn.start_transaction()
        lock_pending_plan_request(cursor, plan_request_id)
        cursor.execute(
            """
            UPDATE PlanRequests
            SET request_status = 'Declined'
            WHERE plan_request_id = %s
            """,
            (plan_request_id,),
        )
        conn.commit()

        cursor.execute(
            PLAN_REQUEST_SQL + " WHERE r.plan_request_id = %s", (plan_request_id,)
        )
        return cursor.fetchone()
    except HTTPException:
        if conn:
            conn.rollback()
        raise
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

#~~~~~~~~~~#
# PAYMENTS #
#~~~~~~~~~~#

@app.get("/api/subscriptions/{subscription_id}/payments")
def list_subscription_payments(
    subscription_id: int,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT subscription_id, entity_id
            FROM MunicipalSubscriptions
            WHERE subscription_id = %s
            """,
            (subscription_id,),
        )
        sub = cursor.fetchone()
        if not sub:
            raise HTTPException(status_code=404, detail="Subscription not found")

        assert_manager_access(cursor, current_user, sub["entity_id"])

        cursor.execute(
            """
            SELECT payment_id, subscription_id, amount, currency, payment_date,
                   payment_status, transaction_reference, billing_period_start,
                   billing_period_end
            FROM Payments
            WHERE subscription_id = %s
            ORDER BY created_at ASC, payment_id ASC
            """,
            (subscription_id,),
        )
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/payments")
def list_payments(
    status: str | None = None,
    current_user: dict = Depends(require_roles("Admin")),
):
    status = (status or "").strip() or None

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        sql = """
            SELECT payment_id, subscription_id, amount, currency, payment_date,
                   payment_status, transaction_reference, billing_period_start,
                   billing_period_end
            FROM Payments
        """
        params = []
        if status:
            sql += " WHERE payment_status = %s"
            params.append(status)
        sql += " ORDER BY created_at DESC, payment_id DESC"

        cursor.execute(sql, tuple(params))
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/municipal-entities/{entity_id}/payments")
def list_entity_payments(
    entity_id: int,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        assert_manager_access(cursor, current_user, entity_id)
        cursor.execute(
            "SELECT entity_id FROM MunicipalEntities WHERE entity_id = %s",
            (entity_id,),
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Municipal entity not found")

        cursor.execute(
            """
            SELECT p.payment_id, p.subscription_id, p.amount, p.currency,
                   p.payment_date, p.payment_status, p.transaction_reference,
                   p.billing_period_start, p.billing_period_end
            FROM Payments p
            JOIN MunicipalSubscriptions s ON s.subscription_id = p.subscription_id
            WHERE s.entity_id = %s
            ORDER BY p.created_at DESC, p.payment_id DESC
            """,
            (entity_id,),
        )
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.get("/api/payments/summary")
def get_payments_summary(
    period_start: str,
    period_end: str,
    entity_id: int | None = None,
    current_user: dict = Depends(require_roles("Admin")),
):
    period_start = period_start.strip()
    period_end = period_end.strip()
    try:
        start_dt = date.fromisoformat(period_start)
        end_dt = date.fromisoformat(period_end)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="period_start and period_end must be valid YYYY-MM-DD dates",
        )

    if end_dt <= start_dt:
        raise HTTPException(
            status_code=400, detail="period_end must be after period_start"
        )

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)

        if entity_id is not None:
            cursor.execute(
                "SELECT entity_id FROM MunicipalEntities WHERE entity_id = %s",
                (entity_id,),
            )
            if not cursor.fetchone():
                raise HTTPException(
                    status_code=404, detail="Municipal entity not found"
                )

        total_sql = """
            SELECT COALESCE(SUM(p.amount), 0) AS total_successful
            FROM Payments p
            JOIN MunicipalSubscriptions s ON s.subscription_id = p.subscription_id
            WHERE p.payment_status = 'Successful'
              AND p.payment_date >= %s
              AND p.payment_date < %s
        """
        total_params = [period_start, period_end]
        if entity_id is not None:
            total_sql += " AND s.entity_id = %s"
            total_params.append(entity_id)

        cursor.execute(total_sql, tuple(total_params))
        total_row = cursor.fetchone()

        group_sql = """
            SELECT p.payment_status,
                   COUNT(*) AS payment_count,
                   COALESCE(SUM(p.amount), 0) AS total_amount
            FROM Payments p
            JOIN MunicipalSubscriptions s ON s.subscription_id = p.subscription_id
        """
        group_params = []
        if entity_id is not None:
            group_sql += " WHERE s.entity_id = %s"
            group_params.append(entity_id)
        group_sql += " GROUP BY p.payment_status ORDER BY p.payment_status"

        cursor.execute(group_sql, tuple(group_params))
        by_status = cursor.fetchall()

        return {
            "period_start": period_start,
            "period_end": period_end,
            "entity_id": entity_id,
            "total_successful": total_row["total_successful"],
            "by_status": by_status,
        }
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.post("/api/subscriptions/{subscription_id}/payments", status_code=201)
def create_subscription_payment(
    subscription_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Admin")),
):
    amount = body.get("amount")
    if not isinstance(amount, (int, float)) or isinstance(amount, bool):
        raise HTTPException(status_code=400, detail="amount (number) is required")

    payment_status = body.get("payment_status")
    if not isinstance(payment_status, str) or not payment_status.strip():
        raise HTTPException(status_code=400, detail="payment_status is required")
    payment_status = payment_status.strip()

    currency = body.get("currency", "USD")
    if currency is None:
        currency = "USD"
    elif not isinstance(currency, str) or not currency.strip():
        raise HTTPException(status_code=400, detail="currency must be a 3-letter code")
    currency = currency.strip().upper()

    payment_date = body.get("payment_date")
    if payment_date is not None:
        if not isinstance(payment_date, str):
            raise HTTPException(
                status_code=400, detail="payment_date must be an ISO datetime string"
            )
        try:
            parsed_dt = datetime.fromisoformat(payment_date.strip())
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail="payment_date must be a valid ISO datetime string",
            )
        if parsed_dt.tzinfo is not None:
            parsed_dt = parsed_dt.astimezone(timezone.utc).replace(tzinfo=None)
        payment_date = parsed_dt.strftime("%Y-%m-%d %H:%M:%S")

    transaction_reference = body.get("transaction_reference")
    if transaction_reference is not None:
        if not isinstance(transaction_reference, str):
            raise HTTPException(
                status_code=400, detail="transaction_reference must be a string"
            )
        transaction_reference = transaction_reference.strip() or None

    billing_period_start = body.get("billing_period_start")
    if billing_period_start is not None:
        if not isinstance(billing_period_start, str):
            raise HTTPException(
                status_code=400,
                detail="billing_period_start must be a YYYY-MM-DD string",
            )
        billing_period_start = billing_period_start.strip()
        try:
            date.fromisoformat(billing_period_start)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail="billing_period_start must be a valid YYYY-MM-DD date",
            )

    billing_period_end = body.get("billing_period_end")
    if billing_period_end is not None:
        if not isinstance(billing_period_end, str):
            raise HTTPException(
                status_code=400,
                detail="billing_period_end must be a YYYY-MM-DD string",
            )
        billing_period_end = billing_period_end.strip()
        try:
            date.fromisoformat(billing_period_end)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail="billing_period_end must be a valid YYYY-MM-DD date",
            )

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT subscription_id FROM MunicipalSubscriptions WHERE subscription_id = %s",
            (subscription_id,),
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Subscription not found")

        cursor.execute(
            """
            INSERT INTO Payments (
                subscription_id, amount, currency, payment_status, payment_date,
                transaction_reference, billing_period_start, billing_period_end
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                subscription_id,
                amount,
                currency,
                payment_status,
                payment_date,
                transaction_reference,
                billing_period_start,
                billing_period_end,
            ),
        )
        conn.commit()

        new_payment_id = cursor.lastrowid
        cursor.execute(
            """
            SELECT payment_id, subscription_id, amount, currency, payment_date,
                   payment_status, transaction_reference, billing_period_start,
                   billing_period_end, created_at
            FROM Payments
            WHERE payment_id = %s
            """,
            (new_payment_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e, "Transaction reference already exists")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

def record_payment(cursor, subscription: dict, payment_id: int, paid_at: str, reference: str | None):
    today = get_today(cursor)
    started = subscription["subscription_status"] != "Pending"
    paid_until = subscription["end_date"] if started else None
    start = paid_until + timedelta(days=1) if paid_until and paid_until >= today else today
    end = month_end(start)
    cursor.execute(
        """
        UPDATE Payments
        SET payment_status = 'Successful', payment_date = %s, transaction_reference = %s,
            billing_period_start = %s, billing_period_end = %s
        WHERE payment_id = %s
        """,
        (paid_at, reference, start, end, payment_id),
    )
    cursor.execute(
        """
        UPDATE MunicipalSubscriptions
        SET subscription_status = 'Active', start_date = %s, end_date = %s
        WHERE subscription_id = %s
        """,
        (subscription["start_date"] if started else start, end, subscription["subscription_id"]),
    )

def undo_payment(cursor, subscription: dict, payment: dict):
    """Take back the latest payment and the month it added."""
    cursor.execute(
        """
        SELECT payment_id, billing_period_end FROM Payments
        WHERE subscription_id = %s AND payment_status = 'Successful'
        ORDER BY billing_period_end DESC, payment_id DESC
        LIMIT 2
        FOR UPDATE
        """,
        (subscription["subscription_id"],),
    )
    paid = cursor.fetchall()
    if not paid or paid[0]["payment_id"] != payment["payment_id"]:
        raise HTTPException(status_code=409, detail="Only the latest payment can be undone")

    # This one becomes the next invoice again, in place of the one that paying it created.
    delete_unpaid_invoices(cursor, subscription["subscription_id"])
    cursor.execute(
        """
        UPDATE Payments
        SET payment_status = 'Pending', payment_date = NULL, transaction_reference = NULL
        WHERE payment_id = %s
        """,
        (payment["payment_id"],),
    )
    cursor.execute(
        """
        UPDATE MunicipalSubscriptions
        SET subscription_status = %s, end_date = %s
        WHERE subscription_id = %s
        """,
        (
            "Active" if len(paid) > 1 else "Pending",
            paid[1]["billing_period_end"] if len(paid) > 1 else None,
            subscription["subscription_id"],
        ),
    )

@app.patch("/api/payments/{payment_id}")
def update_payment(
    payment_id: int,
    body: dict,
    current_user: dict = Depends(require_roles("Admin")),
):
    """Record that an invoice was paid ("Successful"), or undo that ("Pending").

    Paying adds a month to the subscription and creates the next invoice. The month follows
    the paid time, or starts today when that has run out or never began.
    """
    payment_status = body.get("payment_status")
    if payment_status not in ("Successful", "Pending"):
        raise HTTPException(
            status_code=400, detail="payment_status must be Successful or Pending"
        )

    parsed_payment_date = None
    if body.get("payment_date") is not None:
        if not isinstance(body["payment_date"], str):
            raise HTTPException(
                status_code=400,
                detail="payment_date must be an ISO datetime string or null",
            )
        try:
            parsed_dt = datetime.fromisoformat(body["payment_date"].strip())
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail="payment_date must be a valid ISO datetime string",
            )
        if parsed_dt.tzinfo is not None:
            parsed_dt = parsed_dt.astimezone(timezone.utc).replace(tzinfo=None)
        parsed_payment_date = parsed_dt.strftime("%Y-%m-%d %H:%M:%S")

    if payment_status == "Successful" and not parsed_payment_date:
        raise HTTPException(status_code=400, detail="payment_date is required")

    parsed_reference = None
    if body.get("transaction_reference") is not None:
        if not isinstance(body["transaction_reference"], str):
            raise HTTPException(
                status_code=400,
                detail="transaction_reference must be a string or null",
            )
        parsed_reference = body["transaction_reference"].strip() or None

    with transaction("Transaction reference already exists") as cursor:
        cursor.execute(
            "SELECT subscription_id FROM Payments WHERE payment_id = %s", (payment_id,)
        )
        found = cursor.fetchone()
        if not found:
            raise HTTPException(status_code=404, detail="Payment not found")
        subscription = lock_subscription(cursor, current_user, found["subscription_id"])
        cursor.execute(
            "SELECT payment_id, payment_status FROM Payments WHERE payment_id = %s FOR UPDATE",
            (payment_id,),
        )
        payment = cursor.fetchone()
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found")
        if subscription["subscription_status"] == "Cancelled":
            raise HTTPException(
                status_code=409,
                detail="This subscription is cancelled. Undo that, or start a new one, first.",
            )

        if payment_status == "Successful":
            if payment["payment_status"] != "Pending":
                raise HTTPException(status_code=409, detail="This payment was already recorded")
            record_payment(cursor, subscription, payment_id, parsed_payment_date, parsed_reference)
        else:
            undo_payment(cursor, subscription, payment)
        save_next_invoice(cursor, subscription["subscription_id"])

        cursor.execute(
            """
            SELECT p.payment_id, p.subscription_id, p.amount, p.currency,
                   p.payment_date, p.payment_status, p.transaction_reference,
                   p.billing_period_start, p.billing_period_end, p.created_at,
                   s.subscription_status, s.end_date
            FROM Payments p
            JOIN MunicipalSubscriptions s ON s.subscription_id = p.subscription_id
            WHERE p.payment_id = %s
            """,
            (payment_id,),
        )
        return cursor.fetchone()

#~~~~~~~~~~~#
# CHECK-INS #
#~~~~~~~~~~~#

@app.post("/api/gyms/{gym_id}/checkins", status_code=201)
def create_checkin(
    gym_id: int,
    current_user: dict = Depends(require_roles("Member")),
):
    with transaction() as cursor:
        cursor.execute(
            "SELECT gym_id FROM OutdoorGyms WHERE gym_id = %s AND is_active = TRUE",
            (gym_id,),
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Gym not found or inactive")

        # Scanning the same QR code twice shouldn't count as two visits.
        cursor.execute(
            """
            SELECT checkin_id
            FROM Checkins
            WHERE user_id = %s AND gym_id = %s AND checked_in_at > NOW() - INTERVAL 1 HOUR
            LIMIT 1
            """,
            (current_user["user_id"], gym_id),
        )
        if cursor.fetchone():
            raise HTTPException(
                status_code=409,
                detail="You already checked in here within the last hour",
            )

        cursor.execute(
            "INSERT INTO Checkins (user_id, gym_id) VALUES (%s, %s)",
            (current_user["user_id"], gym_id),
        )
        cursor.execute(
            """
            SELECT checkin_id, user_id, gym_id, checked_in_at
            FROM Checkins
            WHERE checkin_id = %s
            """,
            (cursor.lastrowid,),
        )
        return cursor.fetchone()


@app.get("/api/users/me/checkins")
def list_my_checkins(current_user: dict = Depends(require_roles("Member"))):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT c.checkin_id, c.gym_id, g.gym_name, c.checked_in_at
            FROM Checkins c
            JOIN OutdoorGyms g ON g.gym_id = c.gym_id
            WHERE c.user_id = %s
            ORDER BY c.checked_in_at DESC, c.checkin_id DESC
            """,
            (current_user["user_id"],),
        )
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


@app.get("/api/gyms/{gym_id}/checkins")
def list_gym_checkins(
    gym_id: int,
    current_user: dict = Depends(require_roles("Staff", "Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT gym_id, entity_id FROM OutdoorGyms WHERE gym_id = %s",
            (gym_id,),
        )
        gym = cursor.fetchone()
        if not gym:
            raise HTTPException(status_code=404, detail="Gym not found")

        assert_entity_access(current_user, gym["entity_id"])

        cursor.execute(
            """
            SELECT checkin_id, user_id, checked_in_at
            FROM Checkins
            WHERE gym_id = %s
            ORDER BY checked_in_at DESC, checkin_id DESC
            """,
            (gym_id,),
        )
        return cursor.fetchall()
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()
