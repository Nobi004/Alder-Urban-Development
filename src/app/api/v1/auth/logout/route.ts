const FASTAPI_URL = process.env.FASTAPI_URL ?? "http://127.0.0.1:8000";

export async function POST(request: Request) {
  const res = await fetch(`${FASTAPI_URL}/api/v1/auth/logout`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // FastAPI reads the session from here to record who signed out.
      cookie: request.headers.get("cookie") ?? "",
    },
  });

  const data = await res.text();
  const response = new Response(data, {
    status: res.status,
    headers: {
      "content-type": "application/json",
    },
  });

  // Forward the Set-Cookie header so the browser clears alder_session
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) {
    response.headers.set("set-cookie", setCookie);
  }

  return response;
}
