import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import SiteHeader, { SiteHeaderFallback } from "@/app/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "LuxeRetail",
    template: "%s · LuxeRetail",
  },
  description: "Considered objects, quietly delivered.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-[#faf8f4] text-[#141414]">
        <Suspense fallback={<SiteHeaderFallback />}>
          <SiteHeader />
        </Suspense>
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="border-t border-black/10 px-5 py-12">
          <div className="mx-auto grid w-full max-w-6xl gap-10 sm:grid-cols-[1.5fr_1fr_1fr]">
            <div>
              <span className="font-display text-lg tracking-[0.18em] uppercase">
                Luxe<span className="text-[#7f5b2b]">Retail</span>
              </span>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-black/60">
                Considered objects, quietly delivered. A short collection, made to be
                kept and kept in service.
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-black/60">Shop</p>
              <ul className="mt-3 space-y-2 text-sm text-black/60">
                <li>
                  <Link href="/#collection" className="transition-colors hover:text-black">
                    The collection
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className="transition-colors hover:text-black">
                    Cart
                  </Link>
                </li>
                <li>
                  <Link href="/account" className="transition-colors hover:text-black">
                    Account
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-black/60">Atelier</p>
              <ul className="mt-3 space-y-2 text-sm text-black/60">
                <li>
                  <Link href="/#atelier" className="transition-colors hover:text-black">
                    Our approach
                  </Link>
                </li>
                <li>Care & repairs</li>
                <li>Shipping & returns</li>
              </ul>
            </div>
          </div>
          <div className="mx-auto mt-10 flex w-full max-w-6xl flex-col gap-2 border-t border-black/10 pt-6 text-xs text-black/60 sm:flex-row sm:items-center sm:justify-between">
            <span>© 2026 LuxeRetail</span>
            <span>Considered objects, quietly delivered.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
