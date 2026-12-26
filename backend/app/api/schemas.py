"""Pydantic request/response models — the contract mirrored in
`src/lib/admin/types.ts` on the Next.js side. Changing a field name here
requires updating that file (and vice versa)."""

import json
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

Role = Literal["super_admin", "sub_admin", "editor", "reviewer", "viewer"]
Locale = Literal["en", "ar"]
BlockStatus = Literal["draft", "published"]

# A single content block's JSON must stay sane — 512 KB of rich text is
# already enormous; this stops accidental (or hostile) megabyte payloads.
_MAX_CONTENT_BYTES = 512_000


def _not_null(value: Any) -> Any:
    if value is None:
        raise ValueError("Cannot be null: leave the field out to keep its value")
    return value


def _reject_null(*fields: str):
    """For partial updates: these fields may be left out, but the column
    behind them takes no null."""
    return field_validator(*fields, mode="before")(_not_null)


# --------------------------------------------------------------------- auth


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=1024)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: str
    name: str
    role: Role
    is_active: bool


# -------------------------------------------------------------- site settings


class SiteSettingFields(BaseModel):
    """The editable fields — partial on input (exclude_unset), full on output."""

    model_config = ConfigDict(from_attributes=True)

    logo_en: str | None = None
    logo_ar: str | None = None
    favicon: str | None = None
    footer_copyright_en: str | None = None
    footer_copyright_ar: str | None = None
    social_links: dict[str, str] | None = None
    ga4_measurement_id: str | None = None


class SiteSettingOut(SiteSettingFields):
    updated_at: datetime | None = None


class SiteSettingUpdateResponse(BaseModel):
    setting: SiteSettingOut
    updated_fields: list[str]


# --------------------------------------------------------------------- audit


class AuditEntryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    actor_id: str | None
    actor_email: str
    entity_type: str
    entity_id: str | None
    action: str
    field_path: str | None
    old_value: Any
    new_value: Any
    ip_address: str | None
    user_agent: str | None
    occurred_at: datetime


class AuditPage(BaseModel):
    items: list[AuditEntryOut]
    total: int
    limit: int
    offset: int


class OkResponse(BaseModel):
    ok: bool = True


# ----------------------------------------------------------------------- nav


class NavItemCreate(BaseModel):
    label_en: str = Field(min_length=1, max_length=255)
    label_ar: str = Field(min_length=1, max_length=255)
    href: str = Field(min_length=1, max_length=255)
    sort_order: int = 0
    is_visible: bool = True
    is_external: bool = False
    parent_id: str | None = Field(default=None, max_length=36)


class NavItemPatch(BaseModel):
    """Partial update — only the fields present are touched (exclude_unset)."""

    label_en: str | None = Field(default=None, min_length=1, max_length=255)
    label_ar: str | None = Field(default=None, min_length=1, max_length=255)
    href: str | None = Field(default=None, min_length=1, max_length=255)
    sort_order: int | None = None
    is_visible: bool | None = None
    is_external: bool | None = None
    parent_id: str | None = Field(default=None, max_length=36)

    _no_null = _reject_null(
        "label_en",
        "label_ar",
        "href",
        "sort_order",
        "is_visible",
        "is_external",
    )


class NavItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    label_en: str
    label_ar: str
    href: str
    sort_order: int
    is_visible: bool
    is_external: bool
    parent_id: str | None
    created_at: datetime
    updated_at: datetime


class NavItemUpdateResponse(BaseModel):
    item: NavItemOut
    updated_fields: list[str]


# ------------------------------------------------------------ content blocks


def _check_content_size(value: dict[str, Any]) -> dict[str, Any]:
    if len(json.dumps(value, ensure_ascii=False)) > _MAX_CONTENT_BYTES:
        raise ValueError("Content payload too large (max 512 KB)")
    return value


class ContentBlockCreate(BaseModel):
    block_type: str = Field(min_length=1, max_length=32)
    locale: Locale
    entity_id: str = Field(default="", max_length=64)
    content: dict[str, Any] = Field(default_factory=dict)
    status: BlockStatus = "draft"

    @field_validator("content")
    @classmethod
    def _content_size(cls, value: dict[str, Any]) -> dict[str, Any]:
        return _check_content_size(value)


class ContentBlockPatch(BaseModel):
    """Partial update. `content` is replaced wholesale — the route diffs it
    sub-key by sub-key for the audit trail."""

    block_type: str | None = Field(default=None, min_length=1, max_length=32)
    locale: Locale | None = None
    entity_id: str | None = Field(default=None, max_length=64)
    content: dict[str, Any] | None = None
    status: BlockStatus | None = None

    @field_validator("content")
    @classmethod
    def _content_size(cls, value: dict[str, Any]) -> dict[str, Any]:
        return _check_content_size(value)

    _no_null = _reject_null("block_type", "locale", "entity_id", "content", "status")


class ContentBlockOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    block_type: str
    entity_id: str
    locale: Locale
    content: dict[str, Any]
    status: BlockStatus
    updated_at: datetime
    published_at: datetime | None


class ContentBlockUpdateResponse(BaseModel):
    block: ContentBlockOut
    updated_fields: list[str]


# ------------------------------------------------------------------- uploads


class UploadOut(BaseModel):
    url: str
    filename: str
    size: int
    content_type: str


# ---------------------------------------------------------------------- media


class MediaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    filename: str
    url: str
    original_name: str
    content_type: str | None
    size: int
    alt_en: str | None
    alt_ar: str | None
    updated_at: datetime


class MediaPatch(BaseModel):
    """Partial update — only the fields present are touched (exclude_unset)."""

    alt_en: str | None = Field(default=None, max_length=512)
    alt_ar: str | None = Field(default=None, max_length=512)


class MediaUpdateResponse(BaseModel):
    media: MediaOut
    updated_fields: list[str]


# ----------------------------------------------------------------------- users


class UserCreate(BaseModel):
    email: EmailStr
    name: str = Field(min_length=1, max_length=255)
    role: Role = "editor"
    password: str = Field(min_length=8, max_length=1024)


class UserPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    role: Role | None = None
    is_active: bool | None = None
    password: str | None = Field(default=None, min_length=8, max_length=1024)

    _no_null = _reject_null("name", "role", "is_active", "password")


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    role: Role
    is_active: bool
    created_at: datetime
    updated_at: datetime


class UserScopeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    entity_type: str
    sector: str
    can_view: bool
    can_edit: bool
    can_publish: bool
    can_delete: bool


class UserWithScopes(UserOut):
    scopes: list[UserScopeOut] = []


class ScopeGrant(BaseModel):
    entity_type: str = Field(min_length=1, max_length=32)
    sector: str = Field(default="", max_length=16)
    can_view: bool = True
    can_edit: bool = False
    can_publish: bool = False
    can_delete: bool = False


class ScopeGrantResponse(BaseModel):
    scopes: list[UserScopeOut]


# ------------------------------------------------------------------------ news


class NewsCreate(BaseModel):
    title_en: str = Field(min_length=1, max_length=255)
    title_ar: str = Field(min_length=1, max_length=255)
    slug: str = Field(min_length=1, max_length=255)
    body_en: str = Field(min_length=1)
    body_ar: str = Field(min_length=1)
    featured_image_url: str | None = Field(default=None, max_length=512)
    status: BlockStatus = "draft"


class NewsPatch(BaseModel):
    title_en: str | None = Field(default=None, min_length=1, max_length=255)
    title_ar: str | None = Field(default=None, min_length=1, max_length=255)
    slug: str | None = Field(default=None, min_length=1, max_length=255)
    body_en: str | None = Field(default=None, min_length=1)
    body_ar: str | None = Field(default=None, min_length=1)
    featured_image_url: str | None = Field(default=None, max_length=512)
    status: BlockStatus | None = None

    _no_null = _reject_null("title_en", "title_ar", "slug", "body_en", "body_ar", "status")


class NewsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title_en: str
    title_ar: str
    slug: str
    body_en: str
    body_ar: str
    featured_image_url: str | None
    status: str
    published_at: datetime | None
    created_at: datetime
    updated_at: datetime


class NewsUpdateResponse(BaseModel):
    news: NewsOut
    updated_fields: list[str]


# ------------------------------------------------------------------- careers


class CareerCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    department: str = Field(min_length=1, max_length=128)
    location: str = Field(min_length=1, max_length=128)
    description_en: str = Field(min_length=1)
    description_ar: str = Field(min_length=1)
    requirements_en: str = Field(min_length=1)
    requirements_ar: str = Field(min_length=1)
    status: BlockStatus = "draft"


class CareerPatch(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    department: str | None = Field(default=None, min_length=1, max_length=128)
    location: str | None = Field(default=None, min_length=1, max_length=128)
    description_en: str | None = Field(default=None, min_length=1)
    description_ar: str | None = Field(default=None, min_length=1)
    requirements_en: str | None = Field(default=None, min_length=1)
    requirements_ar: str | None = Field(default=None, min_length=1)
    status: BlockStatus | None = None

    _no_null = _reject_null(
        "title",
        "department",
        "location",
        "description_en",
        "description_ar",
        "requirements_en",
        "requirements_ar",
        "status",
    )


class CareerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    department: str
    location: str
    description_en: str
    description_ar: str
    requirements_en: str
    requirements_ar: str
    status: str
    created_at: datetime
    updated_at: datetime


class CareerUpdateResponse(BaseModel):
    career: CareerOut
    updated_fields: list[str]


# ------------------------------------------------------------------ contact


class ContactOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    address_en: str
    address_ar: str
    phone: str | None
    email: str | None
    map_url: str | None
    updated_at: datetime


class ContactPatch(BaseModel):
    address_en: str | None = Field(default=None, min_length=1)
    address_ar: str | None = Field(default=None, min_length=1)
    phone: str | None = Field(default=None, max_length=64)
    email: str | None = Field(default=None, max_length=255)
    map_url: str | None = Field(default=None, max_length=512)

    _no_null = _reject_null("address_en", "address_ar")


class ContactUpdateResponse(BaseModel):
    contact: ContactOut
    updated_fields: list[str]


# ------------------------------------------------------------------- legal


class LegalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    page_type: str
    title_en: str
    title_ar: str
    body_en: str
    body_ar: str
    updated_at: datetime


class LegalPatch(BaseModel):
    title_en: str | None = Field(default=None, min_length=1, max_length=255)
    title_ar: str | None = Field(default=None, min_length=1, max_length=255)
    body_en: str | None = Field(default=None, min_length=1)
    body_ar: str | None = Field(default=None, min_length=1)

    _no_null = _reject_null("title_en", "title_ar", "body_en", "body_ar")


class LegalUpdateResponse(BaseModel):
    legal: LegalOut
    updated_fields: list[str]


# ------------------------------------------------------------------ versions


class ContentVersionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    content_block_id: str
    version_number: int
    block_type: str
    entity_id: str
    locale: Locale
    content: dict[str, Any]
    status: BlockStatus
    created_by: str | None
    created_at: datetime


class ContentVersionListResponse(BaseModel):
    versions: list[ContentVersionOut]


# ------------------------------------------------------------------------ ai


class AIAssistRequest(BaseModel):
    block_type: str = Field(min_length=1, max_length=32)
    locale: Locale
    current_content: str
    instruction: str = Field(min_length=1)


class AIAssistResponse(BaseModel):
    result: str


class AIQARequest(BaseModel):
    en_content: str
    ar_content: str
    block_type: str = Field(min_length=1, max_length=32)


class AIQAResponse(BaseModel):
    result: str


class AIProvidersResponse(BaseModel):
    providers: list[dict[str, str]]


class AISettingsRequest(BaseModel):
    api_key: str = Field(min_length=1)


class AISettingsResponse(BaseModel):
    ok: bool = True
    message: str


# ------------------------------------------------------------------------ stock


class StockItemCreate(BaseModel):
    sku: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=1024)
    category: str = Field(default="general", max_length=64)
    unit: str = Field(default="units", max_length=32)
    quantity: int = Field(default=0)
    reorder_point: int = Field(default=0)
    location_id: str | None = Field(default=None, max_length=36)


class StockItemPatch(BaseModel):
    sku: str | None = Field(default=None, min_length=1, max_length=64)
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=1024)
    category: str | None = Field(default=None, max_length=64)
    unit: str | None = Field(default=None, max_length=32)
    quantity: int | None = None
    reorder_point: int | None = None
    location_id: str | None = Field(default=None, max_length=36)

    _no_null = _reject_null("sku", "name", "category", "unit", "quantity", "reorder_point")


class StockItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    sku: str
    name: str
    description: str | None
    category: str
    unit: str
    quantity: int
    reorder_point: int
    location_id: str | None
    created_at: datetime
    updated_at: datetime


class StockMovementCreate(BaseModel):
    item_id: str = Field(min_length=1, max_length=36)
    movement_type: str = Field(min_length=1, max_length=16)  # in, out, adjustment
    quantity_change: int
    reason: str | None = Field(default=None, max_length=1024)
    reference: str | None = Field(default=None, max_length=255)


class StockMovementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    item_id: str
    movement_type: str
    quantity_change: int
    quantity_before: int
    quantity_after: int
    reason: str | None
    reference: str | None
    user_id: str | None
    user_email: str | None
    created_at: datetime


class StockAdjustmentCreate(BaseModel):
    item_id: str = Field(min_length=1, max_length=36)
    new_quantity: int
    reason: str = Field(min_length=1, max_length=1024)


class StockAdjustmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    item_id: str
    old_quantity: int
    new_quantity: int
    reason: str
    user_id: str | None
    user_email: str | None
    created_at: datetime


class StockLowStockOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    sku: str
    name: str
    quantity: int
    reorder_point: int
    unit: str

