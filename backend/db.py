import os
import threading
import certifi
from dotenv import load_dotenv
from mysql.connector import pooling

load_dotenv()

_pool = None
_pool_lock = threading.Lock()

def get_connection():
    global _pool
    if _pool is None:
        with _pool_lock:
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
                    # The frontend reads every timestamp as UTC.
                    "time_zone": "+00:00",
                }

                if os.getenv("DB_SSL", "true").lower() == "true":
                    pool_config["ssl_disabled"] = False
                    pool_config["ssl_ca"] = os.getenv("DB_SSL_CA") or certifi.where()
                    pool_config["ssl_verify_cert"] = True
                    pool_config["ssl_verify_identity"] = True

                _pool = pooling.MySQLConnectionPool(**pool_config)

    conn = _pool.get_connection()
    conn.ping(reconnect=True, attempts=3, delay=1)
    return conn