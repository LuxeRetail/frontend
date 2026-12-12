import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { InputHTMLAttributes } from "react";
import { gatewayFetch } from "@/lib/gateway";
import { sessionToken } from "@/lib/session";
import { formatMoney, type Me, type Order } from "@/lib/types";

export const metadata: Metadata = { title: "Account" };

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

async function loadMe(token: string): Promise<Me | null> {
  const response = await gatewayFetch("/api/users/me", { token });
  if (response.status === 401) redirect("/login?next=/account");
  if (!response.ok) throw new Error(`Profile request failed: ${response.status}`);
  return (await response.json()) as Me;
}

async function loadOrders(token: string): Promise<Order[]> {
  const response = await gatewayFetch("/api/orders", { token });
  if (!response.ok) return [];
  return (await response.json()) as Order[];
}

export default async function AccountPage({ searchParams }: Props) {
  const query = await searchParams;
  const token = await sessionToken();
  if (!token) redirect("/login?next=/account");

  const me = await loadMe(token);
  if (!me) redirect("/login?next=/account");

  const orders = me.customerProfile ? await loadOrders(token) : [];
  const profileError = typeof query.error === "string" && query.error.startsWith("onboard");
  const name = me.customerProfile
    ? `${me.customerProfile.firstName} ${me.customerProfile.lastName}`
    : me.employeeProfile
      ? `${me.employeeProfile.firstName} ${me.employeeProfile.lastName}`
      : me.email;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#a8824c]">Account</p>
          <h1 className="font-display mt-3 text-4xl sm:text-5xl">{name}</h1>
          <p className="mt-2 text-sm text-black/55">{me.email}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.16em]">
          {me.tokenRoles?.map((role) => (
            <span key={role} className="rounded-full border border-black/15 px-3 py-1 text-black/55">
              {role}
            </span>
          ))}
          {me.principal ? (
            <span className="rounded-full bg-[#141414] px-3 py-1 text-[#faf8f4]">
              {me.principal.status}
            </span>
          ) : null}
        </div>
      </div>

      {profileError ? (
        <p className="mt-6 rounded border border-red-900/20 bg-red-50 px-4 py-3 text-sm text-red-900">
          We could not create your customer profile. Check the details and try again.
        </p>
      ) : null}

      <div className="mt-10 grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <section className="rounded-md border border-black/10 bg-white/50 p-6">
          <h2 className="font-display text-2xl">
            {me.customerProfile ? "Customer profile" : "Complete your profile"}
          </h2>

          {me.customerProfile ? (
            <dl className="mt-5 space-y-3 text-sm">
              <Row label="Name" value={name} />
              <Row label="Email" value={me.customerProfile.contactEmail} />
              {me.customerProfile.phoneE164 ? (
                <Row label="Phone" value={me.customerProfile.phoneE164} />
              ) : null}
              <Row label="Customer ID" value={me.customerProfile.customerId} mono />
            </dl>
          ) : (
            <>
              <p className="mt-2 text-sm text-black/55">
                We need a delivery identity before you can place an order.
              </p>
              <form
                action="/api/auth/onboard"
                method="post"
                className="mt-5 space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="First name" name="firstName" required />
                  <Field label="Last name" name="lastName" required />
                </div>
                <Field
                  label="Contact email"
                  name="email"
                  type="email"
                  defaultValue={me.email}
                  required
                />
                <button
                  type="submit"
                  className="w-full rounded-full bg-[#141414] px-6 py-3 text-sm text-[#faf8f4] hover:opacity-80"
                >
                  Create customer profile
                </button>
              </form>
            </>
          )}
        </section>

        <section>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl">Orders</h2>
            <span className="text-xs uppercase tracking-[0.18em] text-black/40">
              {orders.length} total
            </span>
          </div>

          {!me.customerProfile ? (
            <p className="mt-5 rounded border border-black/10 bg-white/50 px-4 py-3 text-sm text-black/55">
              Orders appear here once your customer profile is complete.
            </p>
          ) : orders.length === 0 ? (
            <div className="mt-5 rounded border border-black/10 bg-white/50 px-5 py-8">
              <p className="font-display text-xl">No orders yet.</p>
              <p className="mt-1 text-sm text-black/55">
                When you place an order it will be listed here.
              </p>
              <Link
                href="/"
                className="mt-5 inline-block rounded-full border border-black/20 px-5 py-2 text-sm hover:border-black"
              >
                Browse the collection
              </Link>
            </div>
          ) : (
            <ul className="mt-5 divide-y divide-black/10 border-y border-black/10">
              {orders.map((order) => (
                <li key={order.orderId}>
                  <Link
                    href={`/account/orders/${order.orderId}`}
                    className="flex items-center justify-between gap-4 py-4 transition-colors hover:bg-white/50"
                  >
                    <div>
                      <p className="font-mono text-xs text-black/50">{order.orderNumber}</p>
                      <p className="mt-1 text-sm">
                        {order.items.length} {order.items.length === 1 ? "item" : "items"} ·{" "}
                        {order.items[0]?.productName ?? "Order"}
                      </p>
                      <p className="mt-1 text-xs text-black/40">
                        {new Date(order.createdAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm">{formatMoney(order.totalMinor, order.currency)}</p>
                      <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-black/45">
                        {order.status}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-6">
      <dt className="text-black/50">{label}</dt>
      <dd className={mono ? "font-mono text-xs text-black/70" : "text-right"}>{value}</dd>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  ...rest
}: {
  label: string;
  name: string;
  type?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-[11px] uppercase tracking-[0.18em] text-black/50">{label}</span>
      <input
        name={name}
        type={type}
        {...rest}
        className="mt-1 w-full rounded border border-black/20 bg-white px-3 py-2 text-sm text-black outline-none focus:border-black"
      />
    </label>
  );
}
