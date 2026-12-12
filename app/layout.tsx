import type { Metadata } from "next";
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
        <footer className="border-t border-black/10 px-5 py-8">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 text-xs text-black/50 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-display tracking-[0.18em] uppercase">LuxeRetail</span>
            <span>Considered objects, quietly delivered.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
