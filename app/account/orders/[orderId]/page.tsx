import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { gatewayFetch } from "@/lib/gateway";
import { sessionToken } from "@/lib/session";
import { formatMoney, type Order } from "@/lib/types";

type Props = {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export const metadata: Metadata = { title: "Order" };

async function loadOrder(token: string, orderId: string): Promise<Order | null> {
  const response = await gatewayFetch(`/api/orders/${encodeURIComponent(orderId)}`, {
    token,
  });
  if (response.status === 401) redirect(`/login?next=/account/orders/${orderId}`);
  if (response.status === 403 || response.status === 404) return null;
  if (!response.ok) throw new Error(`Order request failed: ${response.status}`);
  return (await response.json()) as Order;
}

const CANCELLABLE = new Set(["PENDING", "RESERVED"]);

export default async function OrderPage({ params, searchParams }: Props) {
  const { orderId } = await params;
  const query = await searchParams;

  const token = await sessionToken();
  if (!token) redirect(`/login?next=/account/orders/${orderId}`);

  const order = await loadOrder(token, orderId);
  if (!order) notFound();

  const failed = query.error === "cancel" || query.error === "reserve";
  const cancellable = CANCELLABLE.has(order.status);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-12">
      <Link
        href="/account"
        className="text-xs uppercase tracking-[0.22em] text-black/60 hover:text-black"
      >
        ← Back to account
      </Link>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-black/10 pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#7f5b2b]">Order</p>
          <h1 className="font-display mt-2 font-mono text-2xl">{order.orderNumber}</h1>
        </div>
        <span className="rounded-full bg-[#141414] px-4 py-1.5 text-[11px] uppercase tracking-[0.18em] text-[#faf8f4]">
          {order.status}
        </span>
      </div>

      {failed ? (
        <p className="mt-6 rounded border border-red-900/20 bg-red-50 px-4 py-3 text-sm text-red-900">
          That action could not be completed. Please try again.
        </p>
      ) : null}

      {order.status === "PENDING" ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded border border-amber-900/20 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>Stock is not reserved yet for this order.</span>
          <form action={`/api/orders/${order.orderId}/reserve`} method="post">
            <button type="submit" className="underline underline-offset-4">
              Retry reservation
            </button>
          </form>
        </div>
      ) : null}

      <ul className="mt-8 divide-y divide-black/10 border-y border-black/10">
        {order.items.map((item) => (
          <li key={item.sku} className="flex justify-between gap-6 py-4">
            <div>
              <p className="font-display text-lg">{item.productName}</p>
              <p className="text-xs text-black/60">
                {item.variantLabel} · {item.sku} · qty {item.quantity}
              </p>
            </div>
            <p className="text-sm">
              {formatMoney(item.unitPriceMinor * item.quantity, order.currency)}
            </p>
          </li>
        ))}
      </ul>

      <dl className="mt-6 space-y-2 text-sm">
        <Total label="Subtotal" value={formatMoney(order.subtotalMinor, order.currency)} />
        {order.discountMinor > 0 ? (
          <Total
            label="Discount"
            value={`− ${formatMoney(order.discountMinor, order.currency)}`}
          />
        ) : null}
        <Total label="Shipping" value={formatMoney(order.shippingMinor, order.currency)} />
        <Total label="Tax" value={formatMoney(order.taxMinor, order.currency)} />
        <div className="flex justify-between border-t border-black/10 pt-3 text-base">
          <dt>Total</dt>
          <dd className="font-display text-xl">{formatMoney(order.totalMinor, order.currency)}</dd>
        </div>
      </dl>

      {order.addresses.length > 0 ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {order.addresses.map((address) => (
            <div key={address.addressType} className="rounded border border-black/10 bg-white/50 p-5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-black/45">
                {address.addressType}
              </p>
              <p className="mt-2 text-sm">{address.recipientName}</p>
              <p className="text-sm text-black/60">
                {address.line1}
                {address.line2 ? `, ${address.line2}` : ""}
              </p>
              <p className="text-sm text-black/60">
                {address.city}
                {address.region ? `, ${address.region}` : ""} {address.postalCode}
              </p>
              <p className="text-sm text-black/60">{address.countryCode}</p>
            </div>
          ))}
        </div>
      ) : null}

      {cancellable ? (
        <form action={`/api/orders/${order.orderId}/cancel`} method="post" className="mt-10">
          <button
            type="submit"
            className="rounded-full border border-black/20 px-6 py-2.5 text-sm text-black/70 hover:border-black hover:text-black"
          >
            Cancel order
          </button>
        </form>
      ) : null}
    </main>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-6">
      <dt className="text-black/60">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
