import Link from "next/link";
import { sessionToken } from "@/lib/session";
import CartLink from "@/app/components/CartLink";

export default async function SiteHeader() {
  const token = await sessionToken();

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-[#faf8f4]/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-5">
        <Link href="/" className="font-display text-xl tracking-[0.18em] uppercase">
          Luxe<span className="text-[#7f5b2b]">Retail</span>
        </Link>

        <nav className="flex items-center gap-5 text-sm">
          <Link href="/#collection" className="hidden text-black/70 transition-colors hover:text-black sm:block">
            Shop
          </Link>
          <Link href="/#atelier" className="hidden text-black/70 transition-colors hover:text-black sm:block">
            Atelier
          </Link>
          <CartLink />
          {token ? (
            <>
              <Link href="/account" className="text-black/70 transition-colors hover:text-black">
                Account
              </Link>
              <form action="/api/auth/logout" method="post">
                <button
                  type="submit"
                  className="rounded-full border border-black/15 px-4 py-1.5 text-black/70 transition-colors hover:border-black hover:text-black"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-full bg-[#141414] px-4 py-1.5 text-[#faf8f4] transition-opacity hover:opacity-80"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

export function SiteHeaderFallback() {
  return (
    <header className="border-b border-black/10 bg-[#faf8f4]">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5">
        <span className="font-display text-xl tracking-[0.18em] uppercase">
          Luxe<span className="text-[#7f5b2b]">Retail</span>
        </span>
        <span className="text-sm text-black/60">Loading…</span>
      </div>
    </header>
  );
}
