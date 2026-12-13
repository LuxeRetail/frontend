"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  getCartServerSnapshot,
  getCartSnapshot,
  subscribeCart,
} from "@/lib/cart";

export default function CartLink() {
  const { lines } = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    getCartServerSnapshot,
  );
  const count = lines.reduce((n, line) => n + line.quantity, 0);

  return (
    <Link href="/cart" className="text-black/70 transition-colors hover:text-black">
      Cart{count > 0 ? <span className="ml-1 text-[#7f5b2b]">({count})</span> : null}
    </Link>
  );
}
