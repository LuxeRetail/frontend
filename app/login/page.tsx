import type { Metadata } from "next";
import Link from "next/link";
import { authMode, safeNext } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const ERRORS: Record<string, string> = {
  email: "Enter a valid email address.",
  auth: "We could not sign you in. Please try again.",
  state: "The sign-in attempt expired. Please try again.",
};

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : "/account");
  const mode = authMode();
  const errorKey = typeof params.error === "string" ? params.error : "";
  const error = ERRORS[errorKey];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-5 py-16">
      <div className="grid w-full gap-12 md:grid-cols-2 md:gap-20">
        <div className="hidden flex-col justify-between rounded-md border border-black/10 bg-gradient-to-br from-[#efe9df] via-[#e6ddcf] to-[#d8ccb8] p-10 md:flex">
          <span className="font-display text-3xl">LuxeRetail</span>
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-black/40">Members</p>
            <p className="font-display mt-3 text-3xl leading-tight">
              A quieter way to shop.
            </p>
            <p className="mt-3 max-w-xs text-sm text-black/55">
              Sign in to keep your cart, place orders and follow every delivery.
            </p>
          </div>
        </div>

        <div className="max-w-md">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#7f5b2b]">Account</p>
          <h1 className="font-display mt-3 text-4xl">Sign in</h1>

          {error ? (
            <p className="mt-5 rounded border border-red-900/20 bg-red-50 px-4 py-3 text-sm text-red-900">
              {error}
            </p>
          ) : null}

          {mode === "cognito" ? (
            <div className="mt-8">
              <p className="text-sm text-black/60">
                You will be redirected to our secure sign-in provider.
              </p>
              <a
                href={`/api/auth/login?next=${encodeURIComponent(next)}`}
                className="mt-6 inline-block rounded-full bg-[#141414] px-7 py-3 text-sm text-[#faf8f4] hover:opacity-80"
              >
                Continue with Cognito
              </a>
            </div>
          ) : (
            <form action="/api/auth/login" method="post" className="mt-8 space-y-5">
              <input type="hidden" name="next" value={next} />
              <label className="block">
                <span className="text-[11px] uppercase tracking-[0.18em] text-black/60">
                  Email
                </span>
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded border border-black/20 bg-white px-3 py-2.5 text-sm outline-none focus:border-black"
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-black/60">
                <input type="checkbox" name="staff" className="h-4 w-4 accent-[#141414]" />
                Sign in as staff
              </label>
              <button
                type="submit"
                className="w-full rounded-full bg-[#141414] px-6 py-3 text-sm text-[#faf8f4] hover:opacity-80"
              >
                Continue
              </button>
              <p className="text-xs leading-relaxed text-black/45">
                Local development mode mints a short-lived token from the user service.
                Production uses Cognito and the checkbox is ignored.
              </p>
            </form>
          )}

          <p className="mt-8 text-sm text-black/60">
            Just browsing?{" "}
            <Link href="/" className="text-black underline underline-offset-4">
              Return to the shop
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
