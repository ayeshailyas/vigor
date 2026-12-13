import re
from fastapi import HTTPException

# Keep these rules in sync with frontend/src/utils/validation.js
EMAIL_PATTERN = re.compile(r"[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}")
MIN_PASSWORD_LENGTH = 5
MAX_PASSWORD_BYTES = 72  # bcrypt limit
SPECIAL_CHARACTERS = "!@#$%^&*?._-+"

def validate_email(email: str):
    if len(email) > 255 or not EMAIL_PATTERN.fullmatch(email):
        raise HTTPException(
            status_code=400,
            detail="Enter a valid email address, such as name@example.com",
        )

def validate_password(password: str):
    missing = []
    if len(password) < MIN_PASSWORD_LENGTH:
        missing.append(f"at least {MIN_PASSWORD_LENGTH} characters")
    if not re.search(r"[A-Za-z]", password):
        missing.append("a letter")
    if not re.search(r"[0-9]", password):
        missing.append("a number")
    if not any(char in SPECIAL_CHARACTERS for char in password):
        missing.append(f"a special character ({' '.join(SPECIAL_CHARACTERS)})")
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"Password needs {', '.join(missing)}",
        )
    if len(password.encode("utf-8")) > MAX_PASSWORD_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"Password is too long. Use {MAX_PASSWORD_BYTES} characters or fewer",
        )
