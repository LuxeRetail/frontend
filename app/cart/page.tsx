import type { Metadata } from "next";
import CartView from "@/app/cart/CartView";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12">
      <p className="text-[11px] uppercase tracking-[0.3em] text-[#7f5b2b]">Checkout</p>
      <h1 className="font-display mt-3 text-4xl sm:text-5xl">Your selection</h1>
      <CartView />
    </main>
  );
}
