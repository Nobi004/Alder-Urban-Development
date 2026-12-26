"""Route dependencies: DB session, client context, session, role, scope.

Security model (docs/admin-panel-architecture.md §5):
  * FastAPI is the ONLY real gate — every route declares its guard here.
  * `require_scope` enforces user_scopes rows; super_admin bypasses them.
  * The Next.js admin shell performs the same checks for UX only.
"""

import hmac
import ipaddress
from collections.abc import Callable, Iterator

from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.config import get_settings
from ..core.security import decode_access_token, token_matches_password
from ..db.models import RevokedToken, User, UserScope
from ..db.session import get_db

bearer = HTTPBearer(auto_error=False)  # cookie is the primary transport

Action = str  # "view" | "edit" | "publish" | "delete"
_ACTION_COLUMN = {
    "view": UserScope.can_view,
    "edit": UserScope.can_edit,
    "publish": UserScope.can_publish,
    "delete": UserScope.can_delete,
}


def _parse_ip(value: str) -> ipaddress.IPv4Address | ipaddress.IPv6Address | None:
    """An address from a socket or X-Forwarded-For, which may carry a port."""
    value = value.strip()
    if value.startswith("["):  # [2001:db8::1]:443
        value = value[1:].partition("]")[0]
    elif value.count(":") == 1:  # 203.0.113.7:443
        value = value.partition(":")[0]
    try:
        address = ipaddress.ip_address(value)
    except ValueError:
        return None
    return getattr(address, "ipv4_mapped", None) or address


def get_client_context(request: Request) -> tuple[str | None, str | None]:
    """(ip, user_agent) of the visitor.

    Each proxy appends the address it was called from to X-Forwarded-For, so
    the header is read from the right and only while the sender is a trusted
    proxy. Whatever the visitor put in it themselves is further left.

    A hosted Next.js has no fixed address, so its sign-in and sign-out routes
    prove who they are with the secret both apps share.
    """
    user_agent = request.headers.get("user-agent")
    peer = request.client.host if request.client else None
    address = _parse_ip(peer) if peer else None
    if address is None:
        return peer, user_agent

    settings = get_settings()
    trusted = settings.trusted_proxy_networks
    sent = request.headers.get("x-alder-proxy-secret", "").encode("utf-8")
    known_sender = bool(settings.revalidate_secret) and hmac.compare_digest(
        sent, settings.revalidate_secret.encode("utf-8")
    )
    hops = ",".join(request.headers.getlist("x-forwarded-for")).split(",")
    while hops and (known_sender or any(address in network for network in trusted)):
        known_sender = False  # vouches for one hop, its own
        previous = _parse_ip(hops.pop())
        if previous is None:
            break
        address = previous
    return str(address), user_agent


def extract_token(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None,
) -> str | None:
    if credentials is not None:
        return credentials.credentials  # scripts / tests / future integrations
    return request.cookies.get(get_settings().cookie_name)


def _session_user(db: Session, token: str) -> User | None:
    """The user of a live session: not expired, not signed out, issued for
    the current password, and the account is still active."""
    payload = decode_access_token(token)
    if payload is None:
        return None
    user = db.get(User, payload["sub"])
    if (
        user is None
        or not user.is_active
        or not token_matches_password(payload, user.password_hash)
        or db.get(RevokedToken, payload["jti"]) is not None
    ):
        return None
    return user


def get_current_user_optional(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User | None:
    """Returns the current user, or None when no valid session exists."""
    token = extract_token(request, credentials)
    return _session_user(db, token) if token else None


def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    token = extract_token(request, credentials)
    if not token:
        raise HTTPException(status_code=401, detail="Not signed in")
    user = _session_user(db, token)
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    return user


def require_role(*roles: str) -> Callable[..., User]:
    """Dependency factory: 403 unless the user's role is listed."""

    def dependency(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(status_code=403, detail="Insufficient role")
        return user

    return dependency


def has_scope(
    db: Session, user: User | None, entity_type: str, action: Action, sector: str = ""
) -> bool:
    """True when the user may `action` `entity_type`.

    super_admin bypasses scopes entirely. Everyone else needs a matching
    user_scopes row (sector grant must be '' = all sectors, or the sector
    being touched) with the corresponding capability flag.
    """
    if user is None:
        return False
    if user.role == "super_admin":
        return True
    if action not in _ACTION_COLUMN:
        return False
    scope = db.scalar(
        select(UserScope).where(
            UserScope.user_id == user.id,
            UserScope.entity_type == entity_type,
            UserScope.sector.in_(("", sector)),
        )
    )
    return scope is not None and bool(getattr(scope, _ACTION_COLUMN[action].key))


def ensure_can_publish(db: Session, user: User, entity_type: str) -> None:
    """403 unless the user may publish. Call when a write changes `status`."""
    if not has_scope(db, user, entity_type, "publish"):
        raise HTTPException(status_code=403, detail="Not permitted to publish this content")


def can_view_drafts(entity_type: str) -> Callable[..., bool]:
    """Dependency factory for open GET routes: True when the caller may see
    unpublished rows. Everyone else gets published rows only."""

    def dependency(
        user: User | None = Depends(get_current_user_optional),
        db: Session = Depends(get_db),
    ) -> bool:
        return has_scope(db, user, entity_type, "view")

    return dependency


def require_scope(
    entity_type: str,
    action: Action,
    sector: str = "",
) -> Callable[..., User]:
    """Dependency factory: 403 unless the user may `action` `entity_type`."""

    def dependency(
        user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> User:
        if not has_scope(db, user, entity_type, action, sector):
            raise HTTPException(status_code=403, detail="Not permitted for this content")
        return user

    return dependency
