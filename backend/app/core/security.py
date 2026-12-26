"""Password hashing (bcrypt) and JWT issuing/verification (HS256)."""

import hashlib
import hmac
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import bcrypt
from jose import jwt
from jose.exceptions import JWTError

from .config import get_settings

# bcrypt silently truncates inputs at 72 bytes; long passphrases still hash
# safely (the prefix bytes are what matter) but guard the obvious case.
_MAX_PASSWORD_BYTES = 72


def hash_password(password: str) -> str:
    raw = password.encode("utf-8")[:_MAX_PASSWORD_BYTES]
    return bcrypt.hashpw(raw, bcrypt.gensalt()).decode("utf-8")


# Checked when an account does not exist, so that answer takes as long as a
# wrong password. Nobody knows the password behind it.
DUMMY_PASSWORD_HASH = hash_password(uuid4().hex)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        raw = password.encode("utf-8")[:_MAX_PASSWORD_BYTES]
        return bcrypt.checkpw(raw, password_hash.encode("utf-8"))
    except (ValueError, TypeError):
        # Malformed hash stored — never crash on a bad row.
        return False


def _password_fingerprint(password_hash: str) -> str:
    key = get_settings().jwt_secret.encode("utf-8")
    message = b"session-password:" + password_hash.encode("utf-8")
    return hmac.new(key, message, hashlib.sha256).hexdigest()


def create_access_token(
    *, sub: str, role: str, password_hash: str, expires_minutes: int | None = None
) -> str:
    """`pwd` ties the session to the current password: changing the password
    ends it. `jti` names the session, so signing out can revoke it."""
    settings = get_settings()
    minutes = expires_minutes or settings.access_token_expire_minutes
    payload = {
        "sub": sub,
        "role": role,
        "jti": str(uuid4()),
        "pwd": _password_fingerprint(password_hash),
        "exp": datetime.now(timezone.utc) + timedelta(minutes=minutes),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict | None:
    """The payload, or None for anything invalid, expired or tampered with,
    and for tokens from before sessions had a `jti` and a `pwd`."""
    settings = get_settings()
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    except JWTError:
        return None
    if not all(isinstance(payload.get(claim), str) for claim in ("sub", "jti", "pwd")):
        return None
    return payload


def token_matches_password(payload: dict, password_hash: str) -> bool:
    return hmac.compare_digest(
        payload["pwd"].encode("utf-8"), _password_fingerprint(password_hash).encode("utf-8")
    )
