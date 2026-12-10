from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from mysql.connector import Error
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

@app.get("/api/health")
def health_check():
    return {"status": "ok"}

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
        raise HTTPException(status_code=500, detail=f"Database error: {e.msg}")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()