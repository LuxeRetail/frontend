import Image from "next/image";
import Link from "next/link";
import { formatMoney, fromPrice, type Product } from "@/lib/types";
import { productImage } from "@/lib/productImage";

export default function ProductCard({ product }: { product: Product }) {
  const variant = fromPrice(product);
  const image = productImage(product);
  const finishes = new Set(
    product.variants.map((v) => v.optionValues?.Colour ?? v.variantName),
  ).size;

  return (
    <Link
      href={`/products/${product.productId}`}
      className="group flex flex-col focus:outline-none"
    >
      <div className="relative aspect-4/5 overflow-hidden rounded-md border border-black/10 bg-[#efe7da]">
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 360px"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="pointer-events-none absolute inset-0 rounded-md ring-1 ring-inset ring-white/20" />
        {variant === null ? (
          <span className="absolute top-3 left-3 rounded-full bg-white/85 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-black/60 backdrop-blur">
            Sold out
          </span>
        ) : null}
        <span className="absolute inset-x-3 bottom-3 translate-y-2 rounded-full bg-[#141414]/90 px-3 py-2 text-center text-[11px] uppercase tracking-[0.18em] text-[#faf8f4] opacity-0 backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          View piece
        </span>
      </div>
      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#7f5b2b]">
            {product.brand ?? "LuxeRetail"}
          </p>
          {finishes > 1 ? (
            <span className="text-[10px] uppercase tracking-[0.16em] text-black/60">
              {finishes} finishes
            </span>
          ) : null}
        </div>
        <h2 className="font-display mt-1 text-lg leading-snug group-hover:underline group-hover:underline-offset-4">
          {product.name}
        </h2>
        <p className="mt-auto pt-2 text-sm text-black/60">
          {variant
            ? `From ${formatMoney(variant.unitPriceMinor, variant.currency)}`
            : "Currently unavailable"}
        </p>
      </div>
    </Link>
  );
}
