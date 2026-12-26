"""User management and scope grants — super_admin only.

Creating, editing and deactivating admin users, plus granting/revoking
per-entity per-sector scopes (user_scopes table). Every change is audited.
"""

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..deps import get_client_context, require_role
from ..schemas import (
    ScopeGrant,
    ScopeGrantResponse,
    UserCreate,
    UserOut,
    UserPatch,
    UserScopeOut,
    UserWithScopes,
)
from ...db.models import User, UserScope
from ...db.session import get_db
from ...core.security import hash_password
from ...services.audit import log_action

router = APIRouter(prefix="/users", tags=["users"])

# Entity types and sectors that can be scoped. Mirrors the CHECK constraints
# on user_scopes in models.py so the API can reject invalid values early.
_MANAGEABLE_ENTITY_TYPES = (
    "site_settings",
    "nav",
    "content_blocks",
    "media",
    "news",
    "careers",
    "contact",
    "legal",
    "stock",
    "users",
    "audit",
)
_MANAGEABLE_SECTORS = ("", "food", "hospitality", "fuel")

_REDACTED = "<redacted>"  # same text as the AI key in ai.py


def _out(user: User) -> UserOut:
    return UserOut.model_validate(user)


def _get_or_404(db: Session, user_id: str) -> User:
    row = db.get(User, user_id)
    if row is None:
        raise HTTPException(status_code=404, detail="User not found")
    return row


def _commit_scopes(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError:  # another request granted the same scope first
        raise HTTPException(status_code=409, detail="Scope already exists")


def _ensure_super_admin_remains(db: Session, row: User) -> None:
    """400 when `row` is the last active super_admin, who may not lose access.

    The lock (PostgreSQL) stops two admins from removing each other at once.
    """
    if row.role != "super_admin" or not row.is_active:
        return
    active = db.scalars(
        select(User.id)
        .where(User.role == "super_admin", User.is_active.is_(True))
        .order_by(User.id)
        .with_for_update()
    ).all()
    if not any(user_id != row.id for user_id in active):
        raise HTTPException(
            status_code=400, detail="Cannot deactivate or demote the last super_admin"
        )


@router.get("", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    user: User = Depends(require_role("super_admin")),
) -> list[UserOut]:
    rows = db.scalars(select(User).order_by(User.email)).all()
    return [_out(row) for row in rows]


@router.post("", response_model=UserOut, status_code=201)
def create_user(
    payload: UserCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("super_admin")),
) -> UserOut:
    email = payload.email.lower().strip()
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        raise HTTPException(status_code=409, detail="User already exists")
    row = User(
        email=email,
        name=payload.name,
        role=payload.role,
        password_hash=hash_password(payload.password),
        is_active=True,
    )
    db.add(row)
    try:
        db.flush()  # assign the id before the audit row references it
    except IntegrityError:  # lost a race on the unique email
        raise HTTPException(status_code=409, detail="User already exists")

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="users",
        entity_id=row.id,
        action="create",
        new_value={"email": row.email, "name": row.name, "role": row.role},
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()
    return _out(row)


@router.get("/{user_id}", response_model=UserWithScopes)
def get_user(
    user_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("super_admin")),
) -> UserWithScopes:
    row = _get_or_404(db, user_id)
    scopes = [UserScopeOut.model_validate(s) for s in row.scopes]
    return UserWithScopes(**_out(row).model_dump(), scopes=scopes)


@router.put("/{user_id}", response_model=UserOut)
def update_user(
    user_id: str,
    payload: UserPatch,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("super_admin")),
) -> UserOut:
    row = _get_or_404(db, user_id)
    changes = payload.model_dump(exclude_unset=True)
    ip, user_agent = get_client_context(request)

    if row.id == user.id and changes.get("is_active") is False:
        raise HTTPException(status_code=400, detail="Cannot deactivate yourself")
    if changes.get("role", row.role) != "super_admin" or changes.get("is_active") is False:
        _ensure_super_admin_remains(db, row)

    if "password" in changes:
        changes["password_hash"] = hash_password(changes.pop("password"))

    updated_fields: list[str] = []
    for field, new_value in changes.items():
        old_value = getattr(row, field)
        if old_value == new_value:
            continue
        setattr(row, field, new_value)
        updated_fields.append(field)
        if field == "password_hash":  # a hash can be attacked offline
            field, old_value, new_value = "password", _REDACTED, _REDACTED
        log_action(
            db,
            actor_id=user.id,
            actor_email=user.email,
            entity_type="users",
            entity_id=row.id,
            action="update",
            field_path=field,
            old_value=old_value,
            new_value=new_value,
            ip_address=ip,
            user_agent=user_agent,
        )

    if updated_fields:
        db.commit()
        db.refresh(row)

    return _out(row)


@router.delete("/{user_id}")
def deactivate_user(
    user_id: str,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("super_admin")),
) -> dict:
    row = _get_or_404(db, user_id)
    if row.id == user.id:
        raise HTTPException(status_code=400, detail="Cannot deactivate yourself")
    _ensure_super_admin_remains(db, row)
    row.is_active = False
    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="users",
        entity_id=row.id,
        action="delete",
        old_value={"email": row.email, "role": row.role},
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()
    return {"ok": True}


@router.get("/{user_id}/scopes", response_model=list[UserScopeOut])
def list_scopes(
    user_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("super_admin")),
) -> list[UserScopeOut]:
    _get_or_404(db, user_id)
    rows = db.scalars(
        select(UserScope)
        .where(UserScope.user_id == user_id)
        .order_by(UserScope.entity_type, UserScope.sector)
    ).all()
    return [UserScopeOut.model_validate(r) for r in rows]


@router.put("/{user_id}/scopes", response_model=ScopeGrantResponse)
def replace_scopes(
    user_id: str,
    grants: list[ScopeGrant],
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("super_admin")),
) -> ScopeGrantResponse:
    row = _get_or_404(db, user_id)
    ip, user_agent = get_client_context(request)

    seen: set[tuple[str, str]] = set()
    for g in grants:
        if (g.entity_type, g.sector) in seen:
            raise HTTPException(
                status_code=422,
                detail=f"Duplicate scope: {g.entity_type}, sector '{g.sector}'",
            )
        seen.add((g.entity_type, g.sector))
        if g.entity_type not in _MANAGEABLE_ENTITY_TYPES:
            raise HTTPException(status_code=422, detail=f"Unknown entity type: {g.entity_type}")
        if g.sector not in _MANAGEABLE_SECTORS:
            raise HTTPException(status_code=422, detail=f"Unknown sector: {g.sector}")

    # Replace all scopes for this user.
    db.execute(UserScope.__table__.delete().where(UserScope.user_id == user_id))

    new_scopes = []
    for g in grants:
        scope = UserScope(
            user_id=user_id,
            entity_type=g.entity_type,
            sector=g.sector,
            can_view=g.can_view,
            can_edit=g.can_edit,
            can_publish=g.can_publish,
            can_delete=g.can_delete,
        )
        db.add(scope)
        new_scopes.append(scope)

    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="users",
        entity_id=user_id,
        action="update",
        field_path="scopes",
        new_value=[g.model_dump() for g in grants],
        ip_address=ip,
        user_agent=user_agent,
    )
    _commit_scopes(db)
    return ScopeGrantResponse(
        scopes=[UserScopeOut.model_validate(s) for s in new_scopes]
    )


@router.post("/{user_id}/scopes", response_model=UserScopeOut, status_code=201)
def grant_scope(
    user_id: str,
    grant: ScopeGrant,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("super_admin")),
) -> UserScopeOut:
    row = _get_or_404(db, user_id)
    if grant.entity_type not in _MANAGEABLE_ENTITY_TYPES:
        raise HTTPException(status_code=422, detail=f"Unknown entity type: {grant.entity_type}")
    if grant.sector not in _MANAGEABLE_SECTORS:
        raise HTTPException(status_code=422, detail=f"Unknown sector: {grant.sector}")
    existing = db.scalar(
        select(UserScope).where(
            UserScope.user_id == user_id,
            UserScope.entity_type == grant.entity_type,
            UserScope.sector == grant.sector,
        )
    )
    if existing is not None:
        raise HTTPException(status_code=409, detail="Scope already exists")
    scope = UserScope(
        user_id=user_id,
        entity_type=grant.entity_type,
        sector=grant.sector,
        can_view=grant.can_view,
        can_edit=grant.can_edit,
        can_publish=grant.can_publish,
        can_delete=grant.can_delete,
    )
    db.add(scope)
    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="users",
        entity_id=user_id,
        action="create",
        field_path="scopes",
        new_value=grant.model_dump(),
        ip_address=ip,
        user_agent=user_agent,
    )
    _commit_scopes(db)
    db.refresh(scope)
    return UserScopeOut.model_validate(scope)


@router.delete("/{user_id}/scopes/{scope_id}")
def revoke_scope(
    user_id: str,
    scope_id: str,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("super_admin")),
) -> dict:
    _get_or_404(db, user_id)
    scope = db.get(UserScope, scope_id)
    if scope is None or scope.user_id != user_id:
        raise HTTPException(status_code=404, detail="Scope not found")
    ip, user_agent = get_client_context(request)
    old_value = {
        "entity_type": scope.entity_type,
        "sector": scope.sector,
        "can_view": scope.can_view,
        "can_edit": scope.can_edit,
        "can_publish": scope.can_publish,
        "can_delete": scope.can_delete,
    }
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="users",
        entity_id=user_id,
        action="delete",
        field_path="scopes",
        old_value=old_value,
        ip_address=ip,
        user_agent=user_agent,
    )
    db.delete(scope)
    db.commit()
    return {"ok": True}
