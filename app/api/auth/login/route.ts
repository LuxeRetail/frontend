import { NextResponse } from "next/server";
import { gatewayFetch } from "@/lib/gateway";
import {
  authMode,
  cognitoConfig,
  OAUTH_STATE_COOKIE,
  requestOrigin,
  safeNext,
  sessionCookieOptions,
  SESSION_COOKIE,
} from "@/lib/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("next"));

  if (authMode() !== "cognito") {
    return NextResponse.redirect(new URL("/login", requestOrigin(request)));
  }

  const config = cognitoConfig();
  const state = crypto.randomUUID();
  const authorize = new URL(`${config.domain}/oauth2/authorize`);
  authorize.searchParams.set("client_id", config.clientId);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("scope", config.scopes);
  authorize.searchParams.set("redirect_uri", config.redirectUri);
  authorize.searchParams.set("state", state);

  const response = NextResponse.redirect(authorize);
  // The state cookie binds the callback to this browser (CSRF protection).
  response.cookies.set(OAUTH_STATE_COOKIE, `${state}|${next}`, {
    ...sessionCookieOptions(request, 600),
    httpOnly: true,
  });
  return response;
}

export async function POST(request: Request) {
  const origin = requestOrigin(request);
  if (authMode() === "cognito") {
    return GET(request);
  }

  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const next = safeNext(form.get("next"));

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.redirect(new URL("/login?error=email", origin), 303);
  }

  // Local development identity. Production uses Cognito through GET above.
  const roles = form.get("staff") === "on" ? ["STAFF"] : ["CUSTOMER"];
  const tokenResponse = await gatewayFetch("/api/users/auth/dev-token", {
    method: "POST",
    body: JSON.stringify({ subject: email, email, roles }),
  });
  if (!tokenResponse.ok) {
    return NextResponse.redirect(new URL("/login?error=auth", origin), 303);
  }
  const tokens = (await tokenResponse.json()) as { accessToken?: string };
  if (!tokens.accessToken) {
    return NextResponse.redirect(new URL("/login?error=auth", origin), 303);
  }

  const response = NextResponse.redirect(new URL(next, origin), 303);
  response.cookies.set(
    SESSION_COOKIE,
    tokens.accessToken,
    sessionCookieOptions(request),
  );
  return response;
}
