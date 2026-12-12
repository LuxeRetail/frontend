"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useState,
  useSyncExternalStore,
  type FormEvent,
  type InputHTMLAttributes,
} from "react";
import {
  clearCart,
  getCartServerSnapshot,
  getCartSnapshot,
  removeFromCart,
  setQuantity,
  subscribeCart,
} from "@/lib/cart";
import { formatMoney } from "@/lib/types";

type CheckoutState = "idle" | "sending" | "error";

export default function CartView() {
  const router = useRouter();
  const { lines, ready } = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    getCartServerSnapshot,
  );
  const [state, setState] = useState<CheckoutState>("idle");
  const [message, setMessage] = useState<string | null>(null);

  if (!ready) {
    return <div className="mt-10 h-40 animate-pulse rounded bg-black/5" />;
  }

  if (lines.length === 0) {
    return (
      <div className="mt-12 rounded border border-black/10 bg-white/60 px-6 py-10">
        <p className="font-display text-2xl">Your cart is empty.</p>
        <p className="mt-2 text-sm text-black/60">Pieces you add will appear here.</p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-full bg-[#141414] px-6 py-2.5 text-sm text-[#faf8f4] hover:opacity-80"
        >
          Browse the collection
        </Link>
      </div>
    );
  }

  const currency = lines[0].currency;
  const subtotal = lines.reduce(
    (sum, line) => sum + line.unitPriceMinor * line.quantity,
    0,
  );
  const mixedCurrency = lines.some((line) => line.currency !== currency);

  function update(sku: string, quantity: number) {
    setQuantity(sku, quantity);
  }

  function remove(sku: string) {
    removeFromCart(sku);
  }

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mixedCurrency) {
      setState("error");
      setMessage("Please check out one currency at a time.");
      return;
    }
    setState("sending");
    setMessage(null);

    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();

    const payload = {
      currency,
      items: lines.map((line) => ({
        sku: line.sku,
        productId: line.productId,
        productName: line.productName,
        variantLabel: line.variantLabel,
        unitPriceMinor: line.unitPriceMinor,
        quantity: line.quantity,
      })),
      shippingAddress: {
        recipientName: value("recipientName"),
        email: value("email"),
        phoneE164: value("phoneE164") || null,
        line1: value("line1"),
        line2: value("line2") || null,
        city: value("city"),
        region: value("region") || null,
        postalCode: value("postalCode"),
        countryCode: value("countryCode").toUpperCase(),
      },
      billingAddress: null,
    };

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        router.push("/login?next=/cart");
        return;
      }
      const data = (await response.json().catch(() => ({}))) as {
        orderId?: string;
        message?: string;
      };
      if (!response.ok || !data.orderId) {
        setState("error");
        setMessage(data.message ?? "Checkout could not be completed. Please try again.");
        return;
      }

      clearCart();
      router.push(`/account/orders/${data.orderId}`);
    } catch {
      setState("error");
      setMessage("The checkout service is unreachable right now.");
    }
  }

  return (
    <div className="mt-10 grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
      <section aria-label="Cart items">
        <ul className="divide-y divide-black/10 border-y border-black/10">
          {lines.map((line) => (
            <li key={line.sku} className="flex gap-4 py-5">
              <div className="font-display flex h-20 w-16 shrink-0 items-center justify-center rounded border border-black/10 bg-gradient-to-br from-[#efe9df] to-[#d8ccb8] text-2xl text-black/20">
                {line.productName.charAt(0).toUpperCase()}
              </div>
              <div className="flex flex-1 flex-col gap-1">
                <div className="flex justify-between gap-4">
                  <div>
                    <p className="font-display text-lg leading-snug">{line.productName}</p>
                    <p className="text-xs text-black/50">{line.variantLabel}</p>
                  </div>
                  <p className="text-sm">
                    {formatMoney(line.unitPriceMinor * line.quantity, line.currency)}
                  </p>
                </div>
                <div className="mt-2 flex items-center gap-4 text-sm">
                  <label className="flex items-center gap-2 text-black/60">
                    Qty
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={line.quantity}
                      onChange={(event) => update(line.sku, Number(event.target.value) || 1)}
                      className="w-14 rounded border border-black/20 bg-white px-2 py-1 text-center text-black"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => remove(line.sku)}
                    className="text-black/50 underline underline-offset-4 hover:text-black"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex items-baseline justify-between">
          <span className="text-sm uppercase tracking-[0.2em] text-black/50">Subtotal</span>
          <span className="font-display text-2xl">{formatMoney(subtotal, currency)}</span>
        </div>
        <p className="mt-2 text-xs text-black/45">
          Shipping and tax are calculated by the order service at checkout.
        </p>
      </section>

      <section aria-label="Delivery details" className="lg:pt-1">
        <h2 className="font-display text-2xl">Delivery</h2>
        <p className="mt-1 text-sm text-black/55">
          Where should we send this? You must be signed in to complete an order.
        </p>

        <form onSubmit={checkout} className="mt-6 space-y-4">
          <Field label="Full name" name="recipientName" autoComplete="name" required />
          <Field label="Email" name="email" type="email" autoComplete="email" required />
          <Field label="Phone (optional)" name="phoneE164" autoComplete="tel" />
          <Field label="Address" name="line1" autoComplete="address-line1" required />
          <Field label="Apartment, suite (optional)" name="line2" autoComplete="address-line2" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City" name="city" autoComplete="address-level2" required />
            <Field label="State / region" name="region" autoComplete="address-level1" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Postal code" name="postalCode" autoComplete="postal-code" required />
            <Field
              label="Country (2 letters)"
              name="countryCode"
              autoComplete="country"
              defaultValue="US"
              maxLength={2}
              minLength={2}
              required
            />
          </div>

          {message ? (
            <p className="rounded border border-red-900/20 bg-red-50 px-4 py-3 text-sm text-red-900">
              {message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={state === "sending"}
            className="w-full rounded-full bg-[#141414] px-6 py-3 text-sm text-[#faf8f4] transition-opacity hover:opacity-80 disabled:opacity-40"
          >
            {state === "sending" ? "Placing order…" : "Place order"}
          </button>
          <p className="text-xs text-black/45">
            Stock is reserved before payment. Unpaid orders can be cancelled from your account.
          </p>
        </form>
      </section>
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
