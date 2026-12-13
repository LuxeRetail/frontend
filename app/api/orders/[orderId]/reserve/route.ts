import { NextResponse } from "next/server";
import { gatewayFetch } from "@/lib/gateway";
import { requestOrigin, sessionToken } from "@/lib/session";

type Context = { params: Promise<{ orderId: string }> };

export async function POST(request: Request, { params }: Context) {
  const origin = requestOrigin(request);
  const { orderId } = await params;
  const token = await sessionToken();
  if (!token) {
    return NextResponse.redirect(
      new URL(`/login?next=/account/orders/${orderId}`, origin),
      303,
    );
  }

  const response = await gatewayFetch(
    `/api/orders/${encodeURIComponent(orderId)}/reserve`,
    { method: "POST", token },
  );

  const target = response.ok
    ? `/account/orders/${orderId}`
    : `/account/orders/${orderId}?error=reserve`;
  return NextResponse.redirect(new URL(target, origin), 303);
}
