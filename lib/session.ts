import { cookies } from "next/headers";

export const SESSION_COOKIE = "luxe_session";
export const OAUTH_STATE_COOKIE = "luxe_oauth_state";

export type AuthMode = "local" | "cognito";

/** Local mints dev tokens; cognito uses the Cognito Hosted UI. */
export function authMode(): AuthMode {
  return (process.env.AUTH_MODE ?? "local").toLowerCase() === "cognito"
    ? "cognito"
    : "local";
}

export type CognitoConfig = {
  domain: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scopes: string;
};

export function cognitoConfig(): CognitoConfig {
  const domain = process.env.COGNITO_DOMAIN?.replace(/\/+$/, "");
  const clientId = process.env.COGNITO_CLIENT_ID;
  const redirectUri = process.env.COGNITO_REDIRECT_URI;
  if (!domain || !clientId || !redirectUri) {
    throw new Error(
      "COGNITO_DOMAIN, COGNITO_CLIENT_ID and COGNITO_REDIRECT_URI are required when AUTH_MODE=cognito",
    );
  }
  return {
    domain,
    clientId,
    clientSecret: process.env.COGNITO_CLIENT_SECRET ?? "",
    redirectUri,
    scopes: process.env.COGNITO_SCOPES ?? "openid email profile",
  };
}

/**
 * Public origin of the incoming request.
 *
 * The standalone server builds request.url from its bind address, so behind a
 * reverse proxy (Caddy in the EC2 stack) request.url is http://0.0.0.0:3000 and
 * an absolute redirect would send the browser to the container's loopback. The
 * proxy forwards the host the browser used in x-forwarded-host.
 */
export function requestOrigin(request: Request): string {
  const headers = request.headers;
  const forwardedHost = headers.get("x-forwarded-host")?.split(",")[0].trim();
  const host = forwardedHost || headers.get("host")?.trim();
  const forwardedProto = headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    .trim()
    .toLowerCase();
  const protocol = forwardedProto === "https" ? "https" : "http";
  if (host && /^[a-z0-9.\-[\]:]+$/i.test(host)) {
    return `${protocol}://${host}`;
  }
  return new URL(request.url).origin;
}

/**
 * Cookies over plain HTTP must not be marked Secure or the browser drops them.
 * Behind the ALB the original scheme is forwarded in x-forwarded-proto.
 */
export function isSecureRequest(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded) {
    return forwarded.split(",")[0].trim() === "https";
  }
  return new URL(request.url).protocol === "https:";
}

export function sessionCookieOptions(request: Request, maxAge = 60 * 60 * 8) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: isSecureRequest(request),
    maxAge,
  };
}

export async function sessionToken(): Promise<string | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return value && value.length > 0 ? value : null;
}

/** Only allow same-site relative redirects. */
export function safeNext(value: FormDataEntryValue | string | null): string {
  const next = typeof value === "string" ? value : "/account";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/account";
}
