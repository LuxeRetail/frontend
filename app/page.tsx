import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { gatewayJson } from "@/lib/gateway";
import type { Page, Product } from "@/lib/types";
import ProductCard from "@/app/components/ProductCard";

export const metadata: Metadata = {
  title: "LuxeRetail · Considered objects",
};

async function listProducts(): Promise<{ products: Product[]; failed: boolean }> {
  try {
    const page = await gatewayJson<Page<Product>>(
      "/api/products?storefront=true&limit=48",
    );
    return { products: page.items, failed: false };
  } catch {
    return { products: [], failed: true };
  }
}

export default async function HomePage() {
  const { products, failed } = await listProducts();

  return (
    <main className="flex-1">
      <section className="relative overflow-hidden border-b border-black/10">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 py-16 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <p className="text-[11px] uppercase tracking-[0.32em] text-[#7f5b2b]">
              Autumn collection · Edition 01
            </p>
            <h1 className="font-display mt-5 max-w-3xl text-5xl leading-[1.03] sm:text-6xl lg:text-7xl">
              Objects made to be kept.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-black/60">
              A small, considered collection of pieces for the home and the everyday.
              Quiet materials, honest construction, no noise.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <Link
                href="#collection"
                className="rounded-full bg-[#141414] px-7 py-3 text-sm text-[#faf8f4] transition-opacity hover:opacity-80"
              >
                Browse the collection
              </Link>
              <Link
                href="#atelier"
                className="group inline-flex items-center gap-2 text-sm text-black/70 transition-colors hover:text-black"
              >
                Inside the atelier
                <span
                  aria-hidden
                  className="transition-transform duration-300 group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            </div>

            <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-black/10 pt-6 text-xs">
              <div>
                <dt className="uppercase tracking-[0.18em] text-black/60">Delivery</dt>
                <dd className="mt-1.5 text-black/70">Free over $150</dd>
              </div>
              <div>
                <dt className="uppercase tracking-[0.18em] text-black/60">Returns</dt>
                <dd className="mt-1.5 text-black/70">30 days</dd>
              </div>
              <div>
                <dt className="uppercase tracking-[0.18em] text-black/60">Care</dt>
                <dd className="mt-1.5 text-black/70">Lifetime</dd>
              </div>
            </dl>
          </div>

          <div className="relative">
            <div className="relative mx-auto aspect-4/5 w-full max-w-md overflow-hidden rounded-t-[12rem] rounded-b-md border border-black/10 bg-[#efe7da] shadow-[0_36px_90px_-48px_rgba(20,20,20,0.55)]">
              <Image
                src="/images/hero-editorial.svg"
                alt="Editorial still life with over-ear headphones, a ceramic vase and afternoon light"
                fill
                sizes="(max-width: 1024px) 90vw, 460px"
                preload
                fetchPriority="high"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/25" />
            </div>
            <div className="mx-auto mt-4 flex w-full max-w-md items-center justify-between text-[10px] uppercase tracking-[0.22em] text-black/60">
              <span>Edition 01</span>
              <span>Studio headphones</span>
            </div>
          </div>
        </div>
      </section>

      <section id="collection" className="mx-auto w-full max-w-6xl px-5 py-16 sm:py-20">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#7f5b2b]">
              The collection
            </p>
            <h2 className="font-display mt-2 text-3xl leading-tight sm:text-4xl">
              Quietly exceptional everyday objects.
            </h2>
          </div>
          <span className="text-xs uppercase tracking-[0.2em] text-black/60">
            {products.length} {products.length === 1 ? "piece" : "pieces"}
          </span>
        </div>

        {failed ? (
          <p className="mt-10 rounded-md border border-black/10 bg-white/60 px-5 py-4 text-sm text-black/60">
            The catalog is temporarily unavailable. Please refresh in a moment.
          </p>
        ) : products.length === 0 ? (
          <p className="mt-10 rounded-md border border-black/10 bg-white/60 px-5 py-4 text-sm text-black/60">
            The collection is being prepared. Check back soon.
          </p>
        ) : (
          <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.productId} product={product} />
            ))}
          </div>
        )}
      </section>

      <section id="atelier" className="border-y border-black/10 bg-[#f2ece2]">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16">
          <div className="relative aspect-3/2 overflow-hidden rounded-md border border-black/10 bg-[#e7dccb]">
            <Image
              src="/images/atelier.svg"
              alt="A quiet design atelier workbench with tools, leather offcuts and a disassembled headphone"
              fill
              sizes="(max-width: 1024px) 100vw, 560px"
              className="object-cover"
            />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#7f5b2b]">
              The atelier
            </p>
            <h2 className="font-display mt-2 text-3xl leading-tight sm:text-4xl">
              Small batch, by hand.
            </h2>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-black/60">
              We work with a short list of makers and a long list of reasons to slow
              down. Everything is assembled, checked and packed by hand, then kept in
              service for as long as you own it.
            </p>
            <ul className="mt-7 space-y-3 text-sm text-black/70">
              <li className="flex gap-3">
                <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#a8824c]" />
                Materials chosen for how they age, not how they photograph.
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#a8824c]" />
                Small runs, repaired rather than replaced.
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#a8824c]" />
                Every piece carries a reference we can service for life.
              </li>
            </ul>
            <Link
              href="#collection"
              className="mt-8 inline-flex items-center gap-2 text-sm text-black/70 underline decoration-[#a8824c]/50 underline-offset-4 transition-colors hover:text-black hover:decoration-[#a8824c]"
            >
              See what is available
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:py-20">
        <div className="rounded-md bg-[#141414] px-6 py-12 text-center text-[#faf8f4] sm:px-12 sm:py-16">
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#c8a878]">
            Considered, not crowded
          </p>
          <p className="font-display mx-auto mt-4 max-w-2xl text-3xl leading-tight sm:text-4xl">
            A short list of pieces, chosen to last longer than the season.
          </p>
          <Link
            href="#collection"
            className="mt-8 inline-block rounded-full border border-white/25 px-6 py-2.5 text-sm transition-colors hover:bg-white/10"
          >
            Browse the collection
          </Link>
        </div>
      </section>
    </main>
  );
}
