from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from mysql.connector import Error
from auth import create_access_token, hash_password, require_roles, verify_password
from db import get_connection

app = FastAPI(title="Vigor API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
    ],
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
    raise HTTPException(status_code=500, detail=f"Database error: {e.msg}")

def assert_entity_access(current_user: dict, entity_id: int):
    if current_user["role"] == "Admin":
        return
    if current_user.get("entity_id") != entity_id:
        raise HTTPException(
            status_code=403,
            detail="You do not have access to this municipality",
        )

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
def register(body: dict):
    email = (body.get("email") or "").strip().lower()
    password = body.get("password") or ""
    first_name = (body.get("first_name") or "").strip()
    last_name = (body.get("last_name") or "").strip()

    if not all([email, password, first_name, last_name]):
        raise HTTPException(
            status_code=400,
            detail="email, password, first_name, and last_name are required",
        )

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
        conn.commit()

        new_user_id = cursor.lastrowid
        cursor.execute(
            """
            SELECT user_id, entity_id, email, first_name, last_name, role, created_at
            FROM Users
            WHERE user_id = %s
            """,
            (new_user_id,),
        )
        user = cursor.fetchone()
        token = create_access_token(user["user_id"], user["role"], user["entity_id"])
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
def login(body: dict):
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
            """
            SELECT user_id, entity_id, email, password_hash, first_name, last_name, role, is_active
            FROM Users
            WHERE email = %s
            """,
            (email,),
        )
        user = cursor.fetchone()

        if not user or not verify_password(password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email or password")

        if not user["is_active"]:
            raise HTTPException(status_code=403, detail="Account is deactivated")

        user.pop("password_hash")
        token = create_access_token(user["user_id"], user["role"], user["entity_id"])
        return {"token": token, "user": user}
    except Error as e:
        handle_db_error(e)
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@app.post("/api/auth/logout", status_code=204)
def logout(current_user: dict = Depends(require_roles("Member", "Staff", "Admin"))):
    return Response(status_code=204)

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
            """
            SELECT user_id, entity_id, email, first_name, last_name,
                   role, is_active, created_at, updated_at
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
            """
            SELECT user_id, entity_id, email, first_name, last_name,
                   role, is_active, created_at, updated_at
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
    current_user: dict = Depends(require_roles("Member", "Staff", "Admin")),
):
    current_password = body.get("current_password") or ""
    new_password = body.get("new_password") or ""

    if not current_password or not new_password:
        raise HTTPException(
            status_code=400,
            detail="current_password and new_password are required",
        )

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT password_hash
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

        new_hash = hash_password(new_password)
        cursor.execute(
            """
            UPDATE Users
            SET password_hash = %s
            WHERE user_id = %s
            """,
            (new_hash, current_user["user_id"]),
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

@app.delete("/api/users/{user_id}", status_code=204)
def deactivate_user(
    user_id: int,
    current_user: dict = Depends(require_roles("Admin")),
):
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT user_id FROM Users WHERE user_id = %s", (user_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="User not found")

        cursor.execute(
            """
            UPDATE Users
            SET is_active = FALSE
            WHERE user_id = %s
            """,
            (user_id,),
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

        cursor.execute(
            """
            SELECT user_id, email, first_name, last_name, role, is_active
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
    current_user: dict = Depends(require_roles("Admin")),
):
    email = (body.get("email") or "").strip().lower()
    password = body.get("password") or ""
    first_name = (body.get("first_name") or "").strip()
    last_name = (body.get("last_name") or "").strip()

    if not all([email, password, first_name, last_name]):
        raise HTTPException(
            status_code=400,
            detail="email, password, first_name, and last_name are required",
        )

    password_hash = hash_password(password)

    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            INSERT INTO Users (entity_id, email, password_hash, first_name, last_name, role)
            SELECT e.entity_id, %s, %s, %s, %s, 'Staff'
            FROM MunicipalEntities e
            WHERE e.entity_id = %s AND e.is_active = TRUE
            """,
            (email, password_hash, first_name, last_name, entity_id),
        )
        if cursor.rowcount == 0:
            conn.rollback()
            raise HTTPException(
                status_code=404,
                detail="Municipal entity not found or inactive",
            )
        conn.commit()

        new_user_id = cursor.lastrowid
        cursor.execute(
            """
            SELECT user_id, entity_id, email, first_name, last_name,
                   role, is_active, created_at
            FROM Users
            WHERE user_id = %s
            """,
            (new_user_id,),
        )
        return cursor.fetchone()
    except Error as e:
        if conn:
            conn.rollback()
        handle_db_error(e, "Email is already registered")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

#~~~~~~#
# GYMS #
#~~~~~~#

@app.get("/api/gyms")
def list_gyms():
    conn = None
    cursor = None
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT gym_id, entity_id, gym_name, address,
                   latitude, longitude, accessibility_info, image_url
            FROM OutdoorGyms
            WHERE is_active = TRUE
            ORDER BY gym_name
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