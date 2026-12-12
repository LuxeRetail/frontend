import { NextResponse } from "next/server";
import { gatewayFetch } from "@/lib/gateway";
import { sessionToken } from "@/lib/session";

/** Creates an order through the gateway; the browser never holds the JWT. */
export async function POST(request: Request) {
  const token = await sessionToken();
  if (!token) {
    return NextResponse.json({ message: "Sign in to check out." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid checkout payload." }, { status: 400 });
  }

  const response = await gatewayFetch("/api/orders", {
    method: "POST",
    token,
    headers: { "idempotency-key": crypto.randomUUID() },
    body: JSON.stringify(body),
  });

  if (response.status === 403) {
    return NextResponse.json(
      { message: "Complete your customer profile in your account before checking out." },
      { status: 403 },
    );
  }
  if (response.status === 401) {
    return NextResponse.json({ message: "Your session expired." }, { status: 401 });
  }

  const data = (await response.json().catch(() => ({}))) as {
    orderId?: string;
    message?: string;
  };

  if (!response.ok) {
    return NextResponse.json(
      { message: data.message ?? `Order service responded ${response.status}.` },
      { status: response.status },
    );
  }

  return NextResponse.json({ orderId: data.orderId });
}
