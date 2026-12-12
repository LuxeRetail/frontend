import type { Metadata } from "next";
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
      <section className="border-b border-black/10">
        <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:py-28">
          <p className="text-[11px] uppercase tracking-[0.32em] text-[#a8824c]">
            Autumn collection
          </p>
          <h1 className="font-display mt-5 max-w-3xl text-5xl leading-[1.05] sm:text-7xl">
            Objects made to be kept.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-black/60">
            A small, considered collection of pieces for the home and the everyday.
            Quiet materials, honest construction, no noise.
          </p>
          <Link
            href="#collection"
            className="mt-9 inline-block rounded-full bg-[#141414] px-7 py-3 text-sm text-[#faf8f4] transition-opacity hover:opacity-80"
          >
            Browse the collection
          </Link>
        </div>
      </section>

      <section id="collection" className="mx-auto w-full max-w-6xl px-5 py-16">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl">The collection</h2>
          <span className="text-xs uppercase tracking-[0.2em] text-black/40">
            {products.length} {products.length === 1 ? "piece" : "pieces"}
          </span>
        </div>

        {failed ? (
          <p className="mt-10 rounded border border-black/10 bg-white/60 px-5 py-4 text-sm text-black/60">
            The catalog is temporarily unavailable. Please refresh in a moment.
          </p>
        ) : products.length === 0 ? (
          <p className="mt-10 rounded border border-black/10 bg-white/60 px-5 py-4 text-sm text-black/60">
            The collection is being prepared. Check back soon.
          </p>
        ) : (
          <div className="mt-9 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.productId} product={product} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
