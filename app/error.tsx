"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center px-5 py-24">
      <p className="text-xs uppercase tracking-[0.3em] text-[#7f5b2b]">Something went wrong</p>
      <h1 className="font-display mt-4 text-4xl leading-tight">We could not load this page.</h1>
      <p className="mt-3 text-black/60">
        The storefront could not reach its services. Please try again in a moment.
      </p>
      <button
        onClick={reset}
        className="mt-8 rounded-full bg-[#141414] px-6 py-2.5 text-sm text-[#faf8f4] hover:opacity-80"
      >
        Try again
      </button>
    </main>
  );
}
