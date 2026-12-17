
import secrets

from sqlalchemy import select, text

from app.database import SessionLocal
from app.core.security import hash_password
from app.models import Department, Role, User


# Safety guard: never seed a different database.
EXPECTED_DATABASE = "nexusos_test"

DEPARTMENTS = [
    {
        "name": "Engineering",
        "description": "Software engineering, platform development and technology.",
    },
    {
        "name": "Operations",
        "description": "Business operations and operational management.",
    },
    {
        "name": "Human Resources",
        "description": "People management and workforce administration.",
    },
    {
        "name": "Finance",
        "description": "Financial planning, reporting and administration.",
    },
    {
        "name": "Product & Design",
        "description": "Product strategy, research and user experience design.",
    },
]

USERS = [
    {
        "full_name": "Engineering Manager",
        "email": "engineering.manager@example.com",
        "role": "Manager",
        "department": "Engineering",
    },
    {
        "full_name": "Operations Manager",
        "email": "operations.manager@example.com",
        "role": "Manager",
        "department": "Operations",
    },
    {
        "full_name": "Software Engineer",
        "email": "software.engineer@example.com",
        "role": "Employee",
        "department": "Engineering",
    },
    {
        "full_name": "Operations Executive",
        "email": "operations.executive@example.com",
        "role": "Employee",
        "department": "Operations",
    },
    {
        "full_name": "HR Executive",
        "email": "hr.executive@example.com",
        "role": "Employee",
        "department": "Human Resources",
    },
]


def main():
    db = SessionLocal()
    generated_credentials = []
    created_departments = []
    created_users = []
    existing_users = []

    try:
        database_name = db.execute(
            text("SELECT current_database()")
        ).scalar_one()

        if database_name != EXPECTED_DATABASE:
            raise RuntimeError(
                f"Safety check failed. Connected to '{database_name}', "
                f"expected '{EXPECTED_DATABASE}'. No records were created."
            )

        print(f"\nConnected database: {database_name}")
        print("Preparing NexusOS test organization...\n")

        roles = {}

        for role_name in ["Admin", "Manager", "Employee"]:
            role = db.scalar(
                select(Role).where(Role.name == role_name)
            )

            if role is None:
                raise RuntimeError(
                    f"Required role '{role_name}' does not exist."
                )

            roles[role_name] = role

        departments = {}

        for item in DEPARTMENTS:
            department = db.scalar(
                select(Department).where(
                    Department.name == item["name"]
                )
            )

            if department is None:
                department = Department(
                    name=item["name"],
                    description=item["description"],
                )
                db.add(department)
                db.flush()

                created_departments.append(department.name)

            departments[item["name"]] = department

        for item in USERS:
            existing_user = db.scalar(
                select(User).where(
                    User.email == item["email"]
                )
            )

            if existing_user:
                existing_users.append(existing_user.email)
                continue

            temporary_password = secrets.token_urlsafe(18)

            user = User(
                full_name=item["full_name"],
                email=item["email"],
                hashed_password=hash_password(temporary_password),
                is_active=True,
                role_id=roles[item["role"]].id,
                department_id=departments[
                    item["department"]
                ].id,
            )

            db.add(user)
            db.flush()

            created_users.append(user.email)

            generated_credentials.append(
                {
                    "name": user.full_name,
                    "email": user.email,
                    "password": temporary_password,
                    "role": item["role"],
                    "department": item["department"],
                }
            )

        db.commit()

        print("Organization seeding completed successfully.")

        print("\nDepartments created:")
        for name in created_departments:
            print(f"  + {name}")

        if not created_departments:
            print("  No new departments; all already existed.")

        print("\nUsers created:")
        for email in created_users:
            print(f"  + {email}")

        if existing_users:
            print("\nExisting users preserved:")
            for email in existing_users:
                print(f"  = {email}")

        if generated_credentials:
            print("\n" + "=" * 65)
            print("TEMPORARY ACCOUNT CREDENTIALS")
            print("Save these securely. Passwords are shown only once.")
            print("=" * 65)

            for account in generated_credentials:
                print(f"\nName:       {account['name']}")
                print(f"Email:      {account['email']}")
                print(f"Password:   {account['password']}")
                print(f"Role:       {account['role']}")
                print(f"Department: {account['department']}")

            print("\n" + "=" * 65)
        else:
            print(
                "\nNo new accounts were created. "
                "Existing passwords were not changed."
            )

        print("\nYour existing Admin account was not modified.")

    except Exception as error:
        db.rollback()
        print(f"\nSEED FAILED: {error}")
        raise

    finally:
        db.close()


if __name__ == "__main__":
    main()
