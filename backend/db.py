import os
import time
import mysql.connector
from mysql.connector import Error

DB_CONFIG = {
    'host': os.environ.get('DB_HOST', 'mysql_db'),
    'user': os.environ.get('DB_USER', 'root'),
    'password': os.environ.get('DB_PASSWORD', 'root'),
    'database': os.environ.get('DB_NAME', 'accreditation'),
    'port': int(os.environ.get('DB_PORT', 3306)),
    'charset': 'utf8mb4',
    'collation': 'utf8mb4_unicode_ci',
    'use_unicode': True,
}


def get_connection():
    """Return a fresh MySQL connection using env-configured credentials."""
    return mysql.connector.connect(**DB_CONFIG)


def init_db(max_attempts: int = 40, delay_seconds: int = 2) -> None:
    """Wait for MySQL, then ensure the posts table exists with utf8mb4."""
    last_error = None
    for attempt in range(1, max_attempts + 1):
        try:
            conn = get_connection()
            cursor = conn.cursor()

            # Make sure the database itself is utf8mb4
            cursor.execute(
                "ALTER DATABASE `{}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
                .format(DB_CONFIG['database'])
            )

            cursor.execute(
                """
                CREATE TABLE IF NOT EXISTS posts (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    title VARCHAR(255) NOT NULL,
                    content TEXT NOT NULL,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                """
            )

            # Convert the table in case it was created earlier with latin1
            cursor.execute(
                "ALTER TABLE posts CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )

            conn.commit()
            cursor.close()
            conn.close()
            print("[db] initialized (utf8mb4)")
            return
        except Error as e:
            last_error = e
            print(f"[db] waiting for MySQL (attempt {attempt}/{max_attempts}): {e}")
            time.sleep(delay_seconds)
    raise RuntimeError(f"Could not connect to database after retries: {last_error}")
