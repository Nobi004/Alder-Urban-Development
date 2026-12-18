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
