"""Core schema: users, scopes, audit log, site settings, nav, content blocks.

Phase-2 tables (news, careers, contact, legal, media, versions) are specified
in docs/site-architecture-plan.md and added with their feature phases — this
file intentionally ships only what B1 needs.

Portability notes
-----------------
* IDs are UUID strings so SQLite (dev/tests) and PostgreSQL (prod) match.
* `audit_logs` is append-only, enforced here at the ORM layer AND (on PG) by
  database triggers installed via `python -m app.db.bootstrap install-trigger`.
* Nullable-unique pitfalls: `content_blocks.entity_id` and `user_scopes.sector`
  are NOT NULL with an empty-string sentinel, because UNIQUE treats NULLs as
  distinct on both engines and the upsert would silently miss.
"""

from datetime import datetime

from sqlalchemy import (
    JSON,
    BigInteger,
    CheckConstraint,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy import event as sa_event
from sqlalchemy.exc import InvalidRequestError
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, new_id, utcnow

ROLES = ("super_admin", "sub_admin", "editor", "reviewer", "viewer")
AUDIT_ACTIONS = (
    "create",
    "update",
    "delete",
    "publish",
    "unpublish",
    "restore",
    "upload",
    "replace",
    "login",
    "logout",
)
BLOCK_STATUSES = ("draft", "published")
SECTORS = ("food", "hospitality", "fuel")


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(
            "role IN ('super_admin','sub_admin','editor','reviewer','viewer')",
            name="role_values",
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(255))
    # Never deleted — only deactivated — so audit foreign keys survive.
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(32))
    is_active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(default=utcnow, onupdate=utcnow)

    scopes: Mapped[list["UserScope"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class RevokedToken(Base):
    """A session ended by signing out, kept until its token would expire.

    `expires_at` is seconds since the epoch, like the token's `exp`.
    """

    __tablename__ = "revoked_tokens"

    jti: Mapped[str] = mapped_column(String(36), primary_key=True)
    expires_at: Mapped[int] = mapped_column(BigInteger, index=True)


class UserScope(Base):
    """Per-entity grant for non-super admins. `sector=''` means all sectors."""

    __tablename__ = "user_scopes"
    __table_args__ = (
        UniqueConstraint("user_id", "entity_type", "sector", name="user_entity_sector"),
        CheckConstraint(
            "sector IN ('','food','hospitality','fuel')", name="sector_values"
        ),
        CheckConstraint(
            "entity_type IN ('site_settings','nav','content_blocks','hero','intro','sector','news',"
            "'careers','contact','legal','media','users','audit','stock')",
            name="entity_values",
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    entity_type: Mapped[str] = mapped_column(String(32))
    sector: Mapped[str] = mapped_column(String(16), default="")
    can_view: Mapped[bool] = mapped_column(default=True)
    can_edit: Mapped[bool] = mapped_column(default=False)
    can_publish: Mapped[bool] = mapped_column(default=False)
    can_delete: Mapped[bool] = mapped_column(default=False)

    user: Mapped[User] = relationship(back_populates="scopes")


class AuditLog(Base):
    """Append-only who-did-what trail. One row per changed field."""

    __tablename__ = "audit_logs"
    __table_args__ = (
        CheckConstraint(
            "action IN ('create','update','delete','publish','unpublish','restore',"
            "'upload','replace','login','logout')",
            name="action_values",
        ),
        Index("ix_audit_entity_time", "entity_type", "entity_id", "occurred_at"),
        Index("ix_audit_actor_time", "actor_id", "occurred_at"),
        Index("ix_audit_action_time", "action", "occurred_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    # Nullable: failed logins are audited before a user is known to exist.
    actor_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL")
    )
    actor_email: Mapped[str] = mapped_column(String(255))
    entity_type: Mapped[str] = mapped_column(String(64))
    entity_id: Mapped[str | None] = mapped_column(String(255))
    action: Mapped[str] = mapped_column(String(16))
    field_path: Mapped[str | None] = mapped_column(String(255))
    old_value: Mapped[dict | list | str | int | None] = mapped_column(JSON)
    new_value: Mapped[dict | list | str | int | None] = mapped_column(JSON)
    ip_address: Mapped[str | None] = mapped_column(String(64))
    user_agent: Mapped[str | None] = mapped_column(Text)
    occurred_at: Mapped[datetime] = mapped_column(default=utcnow, index=True)


@sa_event.listens_for(AuditLog, "before_update")
def _audit_log_is_append_only(mapper, connection, target) -> None:  # noqa: ANN001
    raise InvalidRequestError("audit_logs is append-only: UPDATE is not allowed")


@sa_event.listens_for(AuditLog, "before_delete")
def _audit_log_cannot_be_deleted(mapper, connection, target) -> None:  # noqa: ANN001
    raise InvalidRequestError("audit_logs is append-only: DELETE is not allowed")


class SiteSetting(Base):
    """Singleton row (the app keeps at most one). Read synthesises defaults
    when the row has not been created yet; PUT upserts."""

    __tablename__ = "site_settings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    logo_en: Mapped[str | None] = mapped_column(Text)
    logo_ar: Mapped[str | None] = mapped_column(Text)
    favicon: Mapped[str | None] = mapped_column(String(255))
    footer_copyright_en: Mapped[str | None] = mapped_column(Text)
    footer_copyright_ar: Mapped[str | None] = mapped_column(Text)
    social_links: Mapped[dict] = mapped_column(JSON, default=dict)
    ga4_measurement_id: Mapped[str | None] = mapped_column(String(64))
    updated_by: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL")
    )
    updated_at: Mapped[datetime] = mapped_column(default=utcnow, onupdate=utcnow)
    ai_api_key_encrypted: Mapped[str | None] = mapped_column(Text)


class NavItem(Base):
    __tablename__ = "nav_items"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    label_en: Mapped[str] = mapped_column(String(255))
    label_ar: Mapped[str] = mapped_column(String(255))
    href: Mapped[str] = mapped_column(String(255), index=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)
    is_visible: Mapped[bool] = mapped_column(default=True)
    is_external: Mapped[bool] = mapped_column(default=False)
    parent_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("nav_items.id", ondelete="SET NULL")
    )
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(default=utcnow, onupdate=utcnow)


class ContentBlock(Base):
    """Polymorphic editable section. `entity_id=''` for singleton blocks
    (hero, intro) — empty string, not NULL, so the unique index works."""

    __tablename__ = "content_blocks"
    __table_args__ = (
        UniqueConstraint("block_type", "entity_id", "locale", name="block_scope_locale"),
        CheckConstraint("locale IN ('en','ar')", name="locale_values"),
        CheckConstraint("status IN ('draft','published')", name="status_values"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    block_type: Mapped[str] = mapped_column(String(32), index=True)
    entity_id: Mapped[str] = mapped_column(String(64), default="")
    locale: Mapped[str] = mapped_column(String(2))
    content: Mapped[dict] = mapped_column(JSON, default=dict)
    status: Mapped[str] = mapped_column(String(16), default="draft")
    updated_by: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL")
    )
    updated_at: Mapped[datetime] = mapped_column(default=utcnow, onupdate=utcnow)
    published_at: Mapped[datetime | None] = mapped_column(nullable=True)


class Media(Base):
    """An uploaded asset tracked in the media library.

    Files land in `settings.media_path` (default `<repo>/public/media`),
    served by Next.js at `/media/*`. The DB row tracks alt text per locale
    (EN/AR) so content blocks and nav items can reference an image with
    localized alt.
    """

    __tablename__ = "media"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    filename: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    url: Mapped[str] = mapped_column(String(512), unique=True)
    original_name: Mapped[str] = mapped_column(String(255))
    content_type: Mapped[str | None] = mapped_column(String(128))
    size: Mapped[int] = mapped_column(Integer)
    alt_en: Mapped[str | None] = mapped_column(Text)
    alt_ar: Mapped[str | None] = mapped_column(Text)
    uploaded_by: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL")
    )
    updated_at: Mapped[datetime] = mapped_column(default=utcnow, onupdate=utcnow)


# ----------------------------------------------------------------------- news


class News(Base):
    """News / press article with bilingual title + body and a slug for
    public URLs."""

    __tablename__ = "news"
    __table_args__ = (
        UniqueConstraint("slug", name="uq_news_slug"),
        CheckConstraint("status IN ('draft','published')", name="news_status_values"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    title_en: Mapped[str] = mapped_column(String(255))
    title_ar: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    body_en: Mapped[str] = mapped_column(Text)
    body_ar: Mapped[str] = mapped_column(Text)
    featured_image_url: Mapped[str | None] = mapped_column(String(512))
    status: Mapped[str] = mapped_column(String(16), default="draft")
    published_at: Mapped[datetime | None] = mapped_column(nullable=True)
    updated_by: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL")
    )
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(default=utcnow, onupdate=utcnow)


# -------------------------------------------------------------------- careers


class Career(Base):
    """Job opening with bilingual description + requirements."""

    __tablename__ = "careers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    title: Mapped[str] = mapped_column(String(255))
    department: Mapped[str] = mapped_column(String(128))
    location: Mapped[str] = mapped_column(String(128))
    description_en: Mapped[str] = mapped_column(Text)
    description_ar: Mapped[str] = mapped_column(Text)
    requirements_en: Mapped[str] = mapped_column(Text)
    requirements_ar: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(16), default="draft")
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(default=utcnow, onupdate=utcnow)


# ------------------------------------------------------------------ contact


class Contact(Base):
    """Singleton contact info (one row)."""

    __tablename__ = "contact"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    address_en: Mapped[str] = mapped_column(Text)
    address_ar: Mapped[str] = mapped_column(Text)
    phone: Mapped[str | None] = mapped_column(String(64))
    email: Mapped[str | None] = mapped_column(String(255))
    map_url: Mapped[str | None] = mapped_column(String(512))
    updated_by: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL")
    )
    updated_at: Mapped[datetime] = mapped_column(default=utcnow, onupdate=utcnow)


# ------------------------------------------------------------------- legal


class Legal(Base):
    """Legal pages (privacy, terms) with bilingual body."""

    __tablename__ = "legal"
    __table_args__ = (
        UniqueConstraint("page_type", name="uq_legal_page_type"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    page_type: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    title_en: Mapped[str] = mapped_column(String(255))
    title_ar: Mapped[str] = mapped_column(String(255))
    body_en: Mapped[str] = mapped_column(Text)
    body_ar: Mapped[str] = mapped_column(Text)
    updated_by: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL")
    )
    updated_at: Mapped[datetime] = mapped_column(default=utcnow, onupdate=utcnow)


# ----------------------------------------------------------------- content versions


class ContentVersion(Base):
    """Immutable snapshot of a content block at a point in time.

    Every successful PUT on a content block writes a version row capturing
    the *previous* state, so editors can roll back to any earlier published
    or draft state. Versions are append-only — the same immutability
    listeners as audit_logs apply.
    """

    __tablename__ = "content_versions"
    __table_args__ = (
        Index("ix_content_version_block_version", "content_block_id", "version_number"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    # Not a foreign key: the history outlives a deleted block, like the audit
    # trail does. A cascade would delete rows that are append-only.
    content_block_id: Mapped[str] = mapped_column(String(36), index=True)
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    block_type: Mapped[str] = mapped_column(String(32))
    entity_id: Mapped[str] = mapped_column(String(64))
    locale: Mapped[str] = mapped_column(String(2))
    content: Mapped[dict] = mapped_column(JSON, default=dict)
    status: Mapped[str] = mapped_column(String(16))
    created_by: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL")
    )
    created_at: Mapped[datetime] = mapped_column(default=utcnow)


@sa_event.listens_for(ContentVersion, "before_update")
def _content_version_is_append_only(mapper, connection, target) -> None:  # noqa: ANN001
    raise InvalidRequestError("content_versions is append-only: UPDATE is not allowed")


@sa_event.listens_for(ContentVersion, "before_delete")
def _content_version_cannot_be_deleted(mapper, connection, target) -> None:  # noqa: ANN001
    raise InvalidRequestError("content_versions is append-only: DELETE is not allowed")
