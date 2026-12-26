import { BACKEND_TIMEOUT_MS, clientHeaders, FASTAPI_URL } from "@/lib/admin/proxy";

export async function POST(request: Request) {
  const body = await request.text();

  let res: Response;
  try {
    res = await fetch(`${FASTAPI_URL}/api/v1/auth/login`, {
      method: "POST",
      headers: {
        ...clientHeaders(request),
        "content-type": "application/json",
      },
      body,
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
  } catch {
    return Response.json(
      { detail: "Cannot reach the admin API — is the backend running?" },
      { status: 503 },
    );
  }

  const data = await res.text();
  const response = new Response(data, {
    status: res.status,
    headers: {
      "content-type": "application/json",
    },
  });

  // Set-Cookie lets the browser store alder_session; Retry-After comes with a 429.
  for (const name of ["set-cookie", "retry-after"]) {
    const value = res.headers.get(name);
    if (value) response.headers.set(name, value);
  }

  return response;
}
