import os
import secrets
from datetime import datetime, timedelta, timezone
import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET")
if not JWT_SECRET:
    raise RuntimeError("JWT_SECRET is not set in environment variables")

JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_MINUTES = 15  # sessions.py keeps users logged in beyond this
TEMP_PASSWORD_DAYS = 7
BCRYPT_SALT_ROUNDS = int(os.getenv("BCRYPT_SALT_ROUNDS", 10))

bearer_scheme = HTTPBearer()

def hash_password(plain_password: str) -> str:
    salt = bcrypt.gensalt(rounds=BCRYPT_SALT_ROUNDS)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")

def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            password_hash.encode("utf-8"),
        )
    except ValueError:
        return False

def generate_temporary_password() -> str:
    """For example kw7m-9RtB-x3qH. Leaves out characters that are easy to mix up."""
    letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ"
    digits = "23456789"
    while True:
        chars = [secrets.choice(letters + digits) for _ in range(12)]
        if any(c in letters for c in chars) and any(c in digits for c in chars):
            return "-".join("".join(chars[i:i + 4]) for i in range(0, 12, 4))

def create_access_token(user: dict) -> str:
    payload = {
        "sub": str(user["user_id"]),
        "user_id": user["user_id"],
        "role": user["role"],
        "entity_id": user["entity_id"],
        "must_change_password": bool(user["must_change_password"]),
        "exp": datetime.now(timezone.utc) + timedelta(minutes=JWT_EXPIRATION_MINUTES),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> dict:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return {
            "user_id": payload["user_id"],
            "role": payload["role"],
            "entity_id": payload.get("entity_id"),
            "must_change_password": payload.get("must_change_password", False),
        }
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token",
        )

def require_roles(*allowed_roles: str, allow_temporary_password: bool = False):
    """People with a temporary password can't do anything until they replace it."""
    def role_checker(current_user: dict = Depends(get_current_user)) -> dict:
        if current_user["role"] not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        if current_user["must_change_password"] and not allow_temporary_password:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Choose your own password to continue",
            )
        return current_user

    return role_checker
