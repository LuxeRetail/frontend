import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center px-5 py-24">
      <p className="text-xs uppercase tracking-[0.3em] text-[#7f5b2b]">404</p>
      <h1 className="font-display mt-4 text-4xl leading-tight">This page has moved on.</h1>
      <p className="mt-3 text-black/60">The piece you were looking for is no longer here.</p>
      <Link
        href="/"
        className="mt-8 rounded-full bg-[#141414] px-6 py-2.5 text-sm text-[#faf8f4] hover:opacity-80"
      >
        Back to the shop
      </Link>
    </main>
  );
}
