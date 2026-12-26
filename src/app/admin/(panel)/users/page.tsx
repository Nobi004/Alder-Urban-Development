import { AdminApiError, adminFetch } from "@/lib/admin/api";
import { getCurrentAdmin } from "@/lib/admin/session";
import type { User } from "@/lib/admin/types";
import { UserManager } from "@/components/admin/UserManager";
import { SessionExpired } from "@/components/admin/SessionExpired";

export const instant = false;

export const metadata = { title: "Users" };

/**
 * Server component: lists admin users and hands user lifecycle +
 * scope management to a client component.
 */
export default async function UsersPage() {
  const user = await getCurrentAdmin();
  if (!user) return <SessionExpired />;

  let users: User[] = [];
  let error: string | null = null;
  try {
    users = await adminFetch<User[]>("/users");
  } catch (e) {
    error =
      e instanceof AdminApiError
        ? e.message
        : "Could not load users — is the backend running?";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ink-950">Users</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Admin accounts and their per-entity per-sector scopes. Only super
          admins can create, edit or deactivate users.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded border border-gold-600/40 bg-white px-4 py-3 text-sm text-gold-600">
          {error}
        </p>
      ) : null}

      <UserManager
        initial={users}
        canManage={user.role === "super_admin"}
      />
    </div>
  );
}
