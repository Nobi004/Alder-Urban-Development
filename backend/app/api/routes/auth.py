"""Auth: login (cookie), logout, current user.

Failed logins are audited too (actor_id NULL when the email is unknown) —
the trail answers "who tried to get in" as well as "who did what".
"""

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..deps import get_client_context, get_current_user
from ..schemas import LoginRequest, OkResponse, UserOut
from ...core.config import get_settings
from ...core.security import create_access_token, decode_access_token, verify_password
from ...db.models import User
from ...db.session import get_db
from ...services.audit import log_action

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

    user = db.scalar(select(User).where(func.lower(User.email) == email))
    ok = (
        user is not None
        and user.is_active
        and verify_password(payload.password, user.password_hash)
    )
    if not ok:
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

    token = create_access_token(sub=user.id, role=user.role)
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
    db: Session = Depends(get_db),
) -> OkResponse:
    """Always clears the cookie — even for an already-invalid token — so the
    browser can never get stuck on a dead session."""
    settings = get_settings()
    ip, user_agent = get_client_context(request)

    token = request.cookies.get(settings.cookie_name)
    if token:
        payload = decode_access_token(token)
        if payload and payload.get("sub"):
            user = db.get(User, payload["sub"])
            if user is not None:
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
                db.commit()

    response.delete_cookie(
        key=settings.cookie_name, path="/", samesite=settings.cookie_samesite
    )
    return OkResponse()


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)) -> User:
    return user
