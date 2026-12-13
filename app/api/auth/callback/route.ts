import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  authMode,
  cognitoConfig,
  OAUTH_STATE_COOKIE,
  requestOrigin,
  sessionCookieOptions,
  SESSION_COOKIE,
} from "@/lib/session";

export async function GET(request: Request) {
  const origin = requestOrigin(request);
  // Parse the callback query (code/state) from the incoming request; only the
  // redirect target needs the public origin.
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const stored = (await cookies()).get(OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !stored) {
    return NextResponse.redirect(new URL("/login?error=state", origin), 303);
  }
  const [expected, next] = stored.split("|");
  if (state !== expected) {
    return NextResponse.redirect(new URL("/login?error=state", origin), 303);
  }
  if (authMode() !== "cognito") {
    return NextResponse.redirect(new URL("/login", origin));
  }

  const config = cognitoConfig();
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
  });
  const headers: Record<string, string> = {
    "content-type": "application/x-www-form-urlencoded",
  };
  if (config.clientSecret) {
    headers.authorization = `Basic ${Buffer.from(
      `${config.clientId}:${config.clientSecret}`,
    ).toString("base64")}`;
  }

  const tokenResponse = await fetch(`${config.domain}/oauth2/token`, {
    method: "POST",
    headers,
    body,
    cache: "no-store",
  });
  if (!tokenResponse.ok) {
    return NextResponse.redirect(new URL("/login?error=auth", origin), 303);
  }
  const tokens = (await tokenResponse.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!tokens.access_token) {
    return NextResponse.redirect(new URL("/login?error=auth", origin), 303);
  }

  const response = NextResponse.redirect(
    new URL(next || "/account", origin),
    303,
  );
  response.cookies.set(
    SESSION_COOKIE,
    tokens.access_token,
    sessionCookieOptions(request, tokens.expires_in ?? 60 * 60 * 8),
  );
  response.cookies.delete(OAUTH_STATE_COOKIE);
  return response;
}
