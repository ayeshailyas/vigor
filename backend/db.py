import os
import certifi
from dotenv import load_dotenv
from mysql.connector import pooling

load_dotenv()

_pool = None

def get_connection():
    global _pool
    if _pool is None:
        pool_config = {
            "pool_name": "vigor_pool",
            "pool_size": int(os.getenv("DB_CONNECTION_LIMIT", 10)),
            "host": os.getenv("DB_HOST"),
            "port": int(os.getenv("DB_PORT", 3306)),
            "database": os.getenv("DB_NAME"),
            "user": os.getenv("DB_USER"),
            "password": os.getenv("DB_PASSWORD"),
            "connection_timeout": 10,
        }

        if os.getenv("DB_SSL", "true").lower() == "true":
            pool_config["ssl_disabled"] = False
            pool_config["ssl_ca"] = os.getenv("DB_SSL_CA") or certifi.where()

        _pool = pooling.MySQLConnectionPool(**pool_config)

    return _pool.get_connection()