"""End-to-end smoke test for the admin stack.

Exercises the full production-shaped chain:
    browser-equivalent → Next.js (:3000) → /api/v1 rewrite → FastAPI (:8000)
    → JWT cookie → settings PUT → audit rows → /admin shell guard →
    revalidate webhook receiver.

Prerequisites (two terminals, from a clean checkout):

    # terminal 1
    cd backend
    python -m app.db.bootstrap init
    python -m app.db.bootstrap create-user --email admin@alder.dev \
        --name "Admin" --role super_admin --password "YourPass123!"
    NEXT_REVALIDATE_URL=http://127.0.0.1:3000/api/revalidate \
    REVALIDATE_SECRET=smoketest-secret \
        python -m uvicorn app.main:app --port 8000

    # terminal 2  (requires `npm run build` first)
    REVALIDATE_SECRET=smoketest-secret npm run start

    # run
    cd backend && python scripts/smoke_e2e.py \
        --email admin@alder.dev --password "YourPass123!"

Exit code 0 = every check passed.
"""

from __future__ import annotations

import argparse
import sys
import uuid

import httpx

FAILURES: list[str] = []
PASSES: list[str] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    if ok:
        PASSES.append(name)
        print(f"  ok   {name}")
    else:
        FAILURES.append(name)
        print(f"  FAIL {name}{f' - {detail}' if detail else ''}")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="http://127.0.0.1:3000")
    parser.add_argument("--email", required=True)
    parser.add_argument("--password", required=True)
    args = parser.parse_args()

    with httpx.Client(base_url=args.base, follow_redirects=False, timeout=10) as client:
        print("\n1. Auth through the Next.js /api/v1 rewrite")
        res = client.post(
            "/api/v1/auth/login",
            json={"email": args.email, "password": args.password},
        )
        check("login returns 200", res.status_code == 200, res.text[:200])
        check("session cookie set", "alder_session" in client.cookies)

        res = client.get("/api/v1/auth/me")
        check(
            "/auth/me echoes the user",
            res.status_code == 200 and res.json().get("email") == args.email,
            res.text[:200],
        )

        print("\n2. Admin shell guards")
        res = client.get("/admin")
        check("signed-in /admin renders", res.status_code == 200, str(res.status_code))
        check(
            "/admin shows the shell",
            "Admin Panel" in res.text,
        )

        anon = httpx.Client(base_url=args.base, follow_redirects=False, timeout=10)
        res = anon.get("/admin")
        check(
            "anonymous /admin redirects to login",
            res.status_code in (302, 307)
            and (res.headers.get("location") or "").endswith("/admin/login"),
            f"{res.status_code} {res.headers.get('location')}",
        )
        res = anon.get("/admin/login")
        check("anonymous /admin/login renders", res.status_code == 200)
        anon.close()

        print("\n3. Settings edit + audit trail")
        marker = f"Smoke © {uuid.uuid4().hex[:8]}"
        res = client.put(
            "/api/v1/settings/site",
            json={"footer_copyright_en": marker},
        )
        check("PUT settings returns 200", res.status_code == 200, res.text[:300])
        body = res.json() if res.status_code == 200 else {}
        check(
            "changed field reported",
            "footer_copyright_en" in body.get("updated_fields", []),
            str(body),
        )

        res = client.get("/api/v1/settings/site")
        check(
            "GET reflects the new value",
            res.status_code == 200 and res.json().get("footer_copyright_en") == marker,
            res.text[:200],
        )

        res = client.get(
            "/api/v1/audit",
            params={"action": "update", "entity_type": "site_settings"},
        )
        entries = res.json().get("items", []) if res.status_code == 200 else []
        hit = next(
            (
                e
                for e in entries
                if e.get("field_path") == "footer_copyright_en"
                and e.get("new_value") == marker
            ),
            None,
        )
        check(
            "audit row records old->new for the field",
            hit is not None,
            f"{len(entries)} update rows, none matched",
        )
        if hit:
            check(
                "audit row names the actor",
                hit.get("actor_email") == args.email,
                str(hit.get("actor_email")),
            )

        print("\n4. Revalidate webhook receiver")
        res = client.post(
            "/api/revalidate",
            json={"secret": "wrong-secret", "paths": ["/en"]},
        )
        check("webhook rejects bad secret (401)", res.status_code == 401, str(res.status_code))
        res = client.post(
            "/api/revalidate",
            json={"secret": "smoketest-secret", "paths": ["/en", "/ar"]},
        )
        check(
            "webhook accepts the shared secret",
            res.status_code == 200 and res.json().get("revalidated") == ["/en", "/ar"],
            f"{res.status_code} {res.text[:200]}",
        )

        print("\n5. Logout")
        res = client.post("/api/v1/auth/logout")
        check("logout returns 200", res.status_code == 200, res.text[:200])
        res = client.get("/api/v1/auth/me")
        check("session is dead after logout", res.status_code == 401, str(res.status_code))

    print(f"\n{len(PASSES)} passed, {len(FAILURES)} failed.")
    if FAILURES:
        print("Failed checks:")
        for name in FAILURES:
            print(f"  - {name}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
