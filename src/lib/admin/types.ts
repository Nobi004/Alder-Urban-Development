/**
 * TypeScript mirrors of the FastAPI response schemas
 * (`backend/app/api/schemas.py`). Renaming a field here means renaming it
 * there — the two files are the contract.
 */

export type Role = "super_admin" | "sub_admin" | "editor" | "reviewer" | "viewer";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  is_active: boolean;
}

export interface SiteSetting {
  logo_en: string | null;
  logo_ar: string | null;
  favicon: string | null;
  footer_copyright_en: string | null;
  footer_copyright_ar: string | null;
  social_links: Record<string, string>;
  ga4_measurement_id: string | null;
  updated_at: string | null;
  updated_by: string | null;
}

export interface SettingsUpdateResponse {
  setting: SiteSetting;
  updated_fields: string[];
}

export interface AuditEntry {
  id: string;
  actor_id: string | null;
  actor_email: string;
  entity_type: string;
  entity_id: string | null;
  action: string;
  field_path: string | null;
  old_value: unknown;
  new_value: unknown;
  ip_address: string | null;
  user_agent: string | null;
  occurred_at: string;
}

export interface AuditPage {
  items: AuditEntry[];
  total: number;
  limit: number;
  offset: number;
}

export interface NavItem {
  id: string;
  label_en: string;
  label_ar: string;
  href: string;
  sort_order: number;
  is_visible: boolean;
  is_external: boolean;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface NavItemUpdateResponse {
  item: NavItem;
  updated_fields: string[];
}

export interface ContentBlock {
  id: string;
  block_type: string;
  entity_id: string;
  locale: "en" | "ar";
  content: unknown;
  status: "draft" | "published";
  updated_by: string | null;
  updated_at: string;
  published_at: string | null;
}

export interface ContentBlockUpdateResponse {
  block: ContentBlock;
  updated_fields: string[];
}

export interface UploadOut {
  url: string;
  filename: string;
  size: number;
  content_type: string;
}

export interface Media {
  id: string;
  filename: string;
  url: string;
  original_name: string;
  content_type: string | null;
  size: number;
  alt_en: string | null;
  alt_ar: string | null;
  uploaded_by: string | null;
  updated_at: string;
}

export interface MediaUpdateResponse {
  media: Media;
  updated_fields: string[];
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserScope {
  id: string;
  user_id: string;
  entity_type: string;
  sector: string;
  can_view: boolean;
  can_edit: boolean;
  can_publish: boolean;
  can_delete: boolean;
}

export interface UserWithScopes extends User {
  scopes: UserScope[];
}

export interface ScopeGrant {
  entity_type: string;
  sector: string;
  can_view: boolean;
  can_edit: boolean;
  can_publish: boolean;
  can_delete: boolean;
}

export interface UserUpdateResponse {
  user: User;
  updated_fields: string[];
}

// ------------------------------------------------------------------------ news

export interface News {
  id: string;
  title_en: string;
  title_ar: string;
  slug: string;
  body_en: string;
  body_ar: string;
  featured_image_url: string | null;
  status: "draft" | "published";
  published_at: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface NewsUpdateResponse {
  news: News;
  updated_fields: string[];
}

// ------------------------------------------------------------------- careers

export interface Career {
  id: string;
  title: string;
  department: string;
  location: string;
  description_en: string;
  description_ar: string;
  requirements_en: string;
  requirements_ar: string;
  status: "draft" | "published";
  created_at: string;
  updated_at: string;
}

export interface CareerUpdateResponse {
  career: Career;
  updated_fields: string[];
}

// ------------------------------------------------------------------ contact

export interface Contact {
  id: string;
  address_en: string;
  address_ar: string;
  phone: string | null;
  email: string | null;
  map_url: string | null;
  updated_by: string | null;
  updated_at: string;
}

export interface ContactUpdateResponse {
  contact: Contact;
  updated_fields: string[];
}

// ------------------------------------------------------------------- legal

export interface Legal {
  id: string;
  page_type: string;
  title_en: string;
  title_ar: string;
  body_en: string;
  body_ar: string;
  updated_by: string | null;
  updated_at: string;
}

export interface LegalUpdateResponse {
  legal: Legal;
  updated_fields: string[];
}

// ------------------------------------------------------------------ versions

export interface ContentVersion {
  id: string;
  content_block_id: string;
  version_number: number;
  block_type: string;
  entity_id: string;
  locale: "en" | "ar";
  content: unknown;
  status: "draft" | "published";
  created_by: string | null;
  created_at: string;
}

export interface ContentVersionListResponse {
  versions: ContentVersion[];
}

// ------------------------------------------------------------------ audit export

export interface AuditExportResponse {
  csv: string;
}
