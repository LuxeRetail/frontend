import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { gatewayFetch } from "@/lib/gateway";
import type { Product } from "@/lib/types";
import ProductPurchase from "@/app/components/ProductPurchase";

type Props = { params: Promise<{ productId: string }> };

async function getProduct(productId: string): Promise<Product | null> {
  const response = await gatewayFetch(`/api/products/${encodeURIComponent(productId)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Product request failed: ${response.status}`);
  return (await response.json()) as Product;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { productId } = await params;
  const product = await getProduct(productId);
  return { title: product?.name ?? "Piece not found" };
}

export default async function ProductPage({ params }: Props) {
  const { productId } = await params;
  const product = await getProduct(productId);
  if (!product) notFound();

  const monogram = product.name.trim().charAt(0).toUpperCase() || "L";

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12">
      <Link href="/" className="text-xs uppercase tracking-[0.22em] text-black/50 hover:text-black">
        ← Back to the collection
      </Link>

      <div className="mt-8 grid gap-12 md:grid-cols-2 md:gap-16">
        <div className="relative aspect-4/5 overflow-hidden rounded-md border border-black/10 bg-gradient-to-br from-[#efe9df] via-[#e6ddcf] to-[#d8ccb8]">
          <span className="font-display absolute inset-0 flex items-center justify-center text-[9rem] text-black/10">
            {monogram}
          </span>
        </div>

        <div className="flex flex-col">
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#a8824c]">
            {product.brand ?? "LuxeRetail"}
          </p>
          <h1 className="font-display mt-3 text-4xl leading-tight sm:text-5xl">
            {product.name}
          </h1>
          {product.description ? (
            <p className="mt-5 text-base leading-relaxed text-black/65">
              {product.description}
            </p>
          ) : null}

          <ProductPurchase product={product} />

          <dl className="mt-10 space-y-3 border-t border-black/10 pt-6 text-sm">
            <div className="flex justify-between gap-6">
              <dt className="text-black/50">Dispatch</dt>
              <dd>Within 2 working days</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt className="text-black/50">Returns</dt>
              <dd>30 days, unworn</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt className="text-black/50">Reference</dt>
              <dd className="font-mono text-xs text-black/60">{product.productId}</dd>
            </div>
          </dl>
        </div>
      </div>
    </main>
  );
}
