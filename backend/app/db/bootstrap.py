"""Schema/seed CLI.

    python -m app.db.bootstrap init
    python -m app.db.bootstrap create-user --email you@alder.dev --name "You" --role super_admin
    python -m app.db.bootstrap install-trigger     # PostgreSQL only, idempotent

`init` creates all tables (and, on PostgreSQL, the append-only triggers).
`create-user` is interactive for the password (or --password for CI).
"""

import argparse
import getpass
import sys

from sqlalchemy import select

from .base import Base
from .models import ROLES, User
from .session import SessionLocal, engine
from ..core.config import get_settings
from ..core.security import hash_password


def _is_postgres() -> bool:
    return get_settings().database_url.startswith(("postgresql", "postgres"))


def cmd_init(_args: argparse.Namespace) -> None:
    Base.metadata.create_all(bind=engine)
    print(f"Tables created on {engine.url.render_as_string(hide_password=True)}")
    if _is_postgres():
        cmd_install_trigger(_args)
    else:
        print("(SQLite: append-only enforced by the application layer.)")


def cmd_create_user(args: argparse.Namespace) -> None:
    if args.role not in ROLES:
        sys.exit(f"--role must be one of: {', '.join(ROLES)}")
    password = args.password or getpass.getpass("Password: ")
    if len(password) < 8:
        sys.exit("Password must be at least 8 characters.")

    with SessionLocal() as db:
        email = args.email.lower().strip()
        existing = db.scalar(select(User).where(User.email == email))
        if existing is not None:
            sys.exit(f"User already exists: {email}")
        user = User(
            email=email,
            name=args.name,
            password_hash=hash_password(password),
            role=args.role,
        )
        db.add(user)
        db.commit()
        print(f"Created {user.role}: {user.email}")


def cmd_install_trigger(_args: argparse.Namespace) -> None:
    """Defense-in-depth for PostgreSQL: even direct psql access cannot rewrite
    the trail. The ORM-level listeners in models.py already cover app code."""
    if not _is_postgres():
        print("Not PostgreSQL — trigger not needed (ORM listeners cover it).")
        return
    with engine.begin() as conn:
        conn.exec_driver_sql(
            """
            CREATE OR REPLACE FUNCTION prevent_audit_mutation() RETURNS trigger AS $fn$
            BEGIN
                RAISE EXCEPTION 'audit_logs is append-only';
            END;
            $fn$ LANGUAGE plpgsql;
            """
        )
        conn.exec_driver_sql(
            "DROP TRIGGER IF EXISTS audit_logs_no_update ON audit_logs"
        )
        conn.exec_driver_sql(
            """
            CREATE TRIGGER audit_logs_no_update BEFORE UPDATE ON audit_logs
                FOR EACH ROW EXECUTE FUNCTION prevent_audit_mutation();
            """
        )
        conn.exec_driver_sql(
            "DROP TRIGGER IF EXISTS audit_logs_no_delete ON audit_logs"
        )
        conn.exec_driver_sql(
            """
            CREATE TRIGGER audit_logs_no_delete BEFORE DELETE ON audit_logs
                FOR EACH ROW EXECUTE FUNCTION prevent_audit_mutation();
            """
        )
    print("audit_logs append-only triggers installed.")


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m app.db.bootstrap")
    sub = parser.add_subparsers(dest="command", required=True)

    p_init = sub.add_parser("init", help="create all tables")
    p_init.set_defaults(func=cmd_init)

    p_user = sub.add_parser("create-user", help="create an admin user")
    p_user.add_argument("--email", required=True)
    p_user.add_argument("--name", required=True)
    p_user.add_argument("--role", default="super_admin", choices=ROLES)
    p_user.add_argument("--password", help="omit to be prompted (recommended)")
    p_user.set_defaults(func=cmd_create_user)

    p_trig = sub.add_parser("install-trigger", help="PG append-only triggers")
    p_trig.set_defaults(func=cmd_install_trigger)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
