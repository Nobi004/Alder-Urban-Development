"""Pydantic request/response models — the contract mirrored in
`src/lib/admin/types.ts` on the Next.js side. Changing a field name here
requires updating that file (and vice versa)."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

Role = Literal["super_admin", "sub_admin", "editor", "reviewer", "viewer"]
Locale = Literal["en", "ar"]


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
    updated_by: str | None = None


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
