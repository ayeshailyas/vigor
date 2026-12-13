"""Create the first admin. Run once per database, from backend/:

    python create_admin.py

After that, admins add other admins from the dashboard.
"""
import getpass
import sys
from fastapi import HTTPException
from auth import hash_password
from db import get_connection
from validation import validate_email, validate_password

def main():
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT 1 FROM Users WHERE role = 'Admin' AND is_active = TRUE LIMIT 1")
        if cursor.fetchone():
            sys.exit("An admin already exists. Log in as an admin to add another.")

        first_name = input("First name: ").strip()
        last_name = input("Last name: ").strip()
        email = input("Email: ").strip().lower()
        password = getpass.getpass("Password: ")
        if not first_name or not last_name:
            sys.exit("First and last name are required.")
        if password != getpass.getpass("Password again: "):
            sys.exit("The passwords don't match.")
        try:
            validate_email(email)
            validate_password(password)
        except HTTPException as e:
            sys.exit(e.detail)

        cursor.execute("SELECT 1 FROM Users WHERE email = %s", (email,))
        if cursor.fetchone():
            sys.exit("That email already has an account. Use a different one.")

        cursor.execute(
            """
            INSERT INTO Users (email, password_hash, first_name, last_name, role)
            VALUES (%s, %s, %s, %s, 'Admin')
            """,
            (email, hash_password(password), first_name, last_name),
        )
        conn.commit()
        print(f"Admin created. Log in as {email}.")
    finally:
        cursor.close()
        conn.close()

if __name__ == "__main__":
    main()
