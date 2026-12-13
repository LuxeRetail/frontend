import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { gatewayFetch } from "@/lib/gateway";
import type { Product } from "@/lib/types";
import { productImage } from "@/lib/productImage";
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

  const image = productImage(product);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12">
      <Link
        href="/#collection"
        className="text-xs uppercase tracking-[0.22em] text-black/60 transition-colors hover:text-black"
      >
        ← Back to the collection
      </Link>

      <div className="mt-8 grid gap-12 md:grid-cols-[1.05fr_0.95fr] md:gap-16">
        <div className="flex flex-col gap-4">
          <div className="relative aspect-4/5 overflow-hidden rounded-md border border-black/10 bg-[#efe7da]">
            <Image
              src={image.src}
              alt={image.alt}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 560px"
              preload
              fetchPriority="high"
              className="object-cover"
            />
            <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/20" />
          </div>

          <div className="hidden gap-4 md:grid md:grid-cols-2">
            <div className="relative aspect-3/2 overflow-hidden rounded-md border border-black/10 bg-[#efe7da]">
              <Image
                src="/images/atelier.svg"
                alt="Hand-finished components on the atelier workbench"
                fill
                sizes="(max-width: 1200px) 25vw, 270px"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-center rounded-md border border-black/10 bg-white/50 px-5 py-4">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#7f5b2b]">
                Made in small batches
              </p>
              <p className="mt-2 text-sm leading-relaxed text-black/60">
                Each piece is assembled, checked and packed by hand in our studio.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col">
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#7f5b2b]">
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
              <dt className="text-black/60">Dispatch</dt>
              <dd>Within 2 working days</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt className="text-black/60">Returns</dt>
              <dd>30 days, unworn</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt className="text-black/60">Servicing</dt>
              <dd>Lifetime, in our atelier</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt className="text-black/60">Reference</dt>
              <dd className="font-mono text-xs text-black/60">{product.productId}</dd>
            </div>
          </dl>
        </div>
      </div>
    </main>
  );
}
