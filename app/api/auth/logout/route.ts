import { NextResponse } from "next/server";
import {
  authMode,
  cognitoConfig,
  requestOrigin,
  SESSION_COOKIE,
} from "@/lib/session";

export async function POST(request: Request) {
  const origin = requestOrigin(request);
  const response =
    authMode() === "cognito"
      ? NextResponse.redirect(cognitoLogoutUrl(), 303)
      : NextResponse.redirect(new URL("/", origin), 303);
  response.cookies.delete(SESSION_COOKIE);
  return response;
}

function cognitoLogoutUrl(): URL {
  const config = cognitoConfig();
  const logout = new URL(`${config.domain}/logout`);
  logout.searchParams.set("client_id", config.clientId);
  logout.searchParams.set("logout_uri", new URL("/", config.redirectUri).toString());
  return logout;
}
