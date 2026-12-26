"""Auth: login (cookie), logout, current user.

Failed logins are audited too (actor_id NULL when the email is unknown) —
the trail answers "who tried to get in" as well as "who did what". They are
also what limits password guessing (services/login_throttle.py).
"""

import logging
import time

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..deps import bearer, extract_token, get_client_context, get_current_user
from ..schemas import LoginRequest, OkResponse, UserOut
from ...core.config import get_settings
from ...core.security import (
    DUMMY_PASSWORD_HASH,
    create_access_token,
    decode_access_token,
    verify_password,
)
from ...db.models import RevokedToken, User
from ...db.session import get_db
from ...services.audit import log_action
from ...services.login_throttle import seconds_until_allowed

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=UserOut)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> User:
    settings = get_settings()
    email = payload.email.lower().strip()
    ip, user_agent = get_client_context(request)

    wait = seconds_until_allowed(db, email, ip)
    if wait:
        logger.warning("Login refused for %s: too many failed attempts", ip)
        minutes = -(-wait // 60)
        raise HTTPException(
            status_code=429,
            detail=f"Too many failed sign-in attempts. Try again in {minutes} minute(s).",
            headers={"Retry-After": str(wait)},
        )

    user = db.scalar(select(User).where(func.lower(User.email) == email))
    # Always check a password, so the time taken does not tell whether the
    # account exists or is active.
    password_ok = verify_password(
        payload.password, user.password_hash if user is not None else DUMMY_PASSWORD_HASH
    )
    if user is None or not user.is_active or not password_ok:
        log_action(
            db,
            actor_id=user.id if user is not None else None,
            actor_email=email,
            entity_type="auth",
            entity_id=email,
            action="login",
            new_value={"result": "failed"},
            ip_address=ip,
            user_agent=user_agent,
        )
        db.commit()
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(
        sub=user.id, role=user.role, password_hash=user.password_hash
    )
    response.set_cookie(
        key=settings.cookie_name,
        value=token,
        max_age=settings.token_max_age,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="auth",
        entity_id=user.id,
        action="login",
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()
    return user


@router.post("/logout", response_model=OkResponse)
def logout(
    request: Request,
    response: Response,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> OkResponse:
    """Ends the session on the server too, so a copied token stops working.
    Always clears the cookie — even for an already-invalid token — so the
    browser can never get stuck on a dead session."""
    settings = get_settings()

    token = extract_token(request, credentials)
    payload = decode_access_token(token) if token else None
    if payload and db.get(RevokedToken, payload["jti"]) is None:
        db.execute(delete(RevokedToken).where(RevokedToken.expires_at < int(time.time())))
        db.add(RevokedToken(jti=payload["jti"], expires_at=int(payload["exp"])))
        user = db.get(User, payload["sub"])
        if user is not None:
            ip, user_agent = get_client_context(request)
            log_action(
                db,
                actor_id=user.id,
                actor_email=user.email,
                entity_type="auth",
                entity_id=user.id,
                action="logout",
                ip_address=ip,
                user_agent=user_agent,
            )
        try:
            db.commit()
        except IntegrityError:  # signed out twice at the same moment
            db.rollback()

    response.delete_cookie(
        key=settings.cookie_name, path="/", samesite=settings.cookie_samesite
    )
    return OkResponse()


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)) -> User:
    return user
