import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { gatewayFetch } from "@/lib/gateway";
import { requestOrigin, SESSION_COOKIE } from "@/lib/session";

/** Links the signed-in Cognito subject to a customer profile. */
export async function POST(request: Request) {
  const origin = requestOrigin(request);
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", origin), 303);
  }

  const form = await request.formData();
  const firstName = String(form.get("firstName") ?? "").trim();
  const lastName = String(form.get("lastName") ?? "").trim();
  const contactEmail = String(form.get("email") ?? "").trim().toLowerCase();

  if (!firstName || !lastName || !contactEmail) {
    return NextResponse.redirect(
      new URL("/account?error=profile", origin),
      303,
    );
  }

  const response = await gatewayFetch("/api/users/me/customer", {
    method: "POST",
    token,
    body: JSON.stringify({ firstName, lastName, contactEmail, locale: "en-US" }),
  });
  const target = response.ok ? "/account" : `/account?error=onboard-${response.status}`;
  return NextResponse.redirect(new URL(target, origin), 303);
}
