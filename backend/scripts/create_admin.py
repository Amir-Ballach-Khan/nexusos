
import getpass

from sqlalchemy import select

from app.database import SessionLocal
from app.core.security import hash_password
from app.models import Role, User


def main():
    print("\n=== NexusOS Administrator Setup ===\n")

    full_name = input("Administrator full name: ").strip()
    email = input("Administrator email: ").strip().lower()
    password = getpass.getpass("Administrator password: ")
    confirm_password = getpass.getpass("Confirm password: ")

    if not full_name or not email:
        print("Name and email are required.")
        return

    if len(password) < 8:
        print("Password must contain at least 8 characters.")
        return

    if password != confirm_password:
        print("Passwords do not match.")
        return

    db = SessionLocal()

    try:
        existing_user = db.scalar(
            select(User).where(User.email == email)
        )

        if existing_user:
            print("An account with this email already exists.")
            return

        role_names = ["Admin", "Manager", "Employee"]
        roles = {}

        for role_name in role_names:
            role = db.scalar(
                select(Role).where(Role.name == role_name)
            )

            if role is None:
                role = Role(
                    name=role_name,
                    description=f"NexusOS {role_name} role",
                )
                db.add(role)
                db.flush()

            roles[role_name] = role

        admin = User(
            full_name=full_name,
            email=email,
            hashed_password=hash_password(password),
            is_active=True,
            role_id=roles["Admin"].id,
        )

        db.add(admin)
        db.commit()

        print("\nAdministrator account created successfully.")
        print(f"Name: {admin.full_name}")
        print(f"Email: {admin.email}")
        print(f"Role: {admin.role.name}")

    except Exception as error:
        db.rollback()
        print(f"\nSetup failed: {error}")

    finally:
        db.close()


if __name__ == "__main__":
    main()
