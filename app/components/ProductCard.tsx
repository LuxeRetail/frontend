import Link from "next/link";
import { formatMoney, fromPrice, type Product } from "@/lib/types";

export default function ProductCard({ product }: { product: Product }) {
  const variant = fromPrice(product);
  const monogram = product.name.trim().charAt(0).toUpperCase() || "L";

  return (
    <Link
      href={`/products/${product.productId}`}
      className="group flex flex-col focus:outline-none"
    >
      <div className="relative aspect-4/5 overflow-hidden rounded-md border border-black/10 bg-gradient-to-br from-[#efe9df] via-[#e6ddcf] to-[#d8ccb8]">
        <span className="font-display absolute inset-0 flex items-center justify-center text-6xl text-black/15 transition-transform duration-500 group-hover:scale-105">
          {monogram}
        </span>
        {variant === null ? (
          <span className="absolute top-3 left-3 rounded-full bg-white/80 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-black/60">
            Sold out
          </span>
        ) : null}
      </div>
      <div className="mt-4 flex flex-1 flex-col">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#a8824c]">
          {product.brand ?? "LuxeRetail"}
        </p>
        <h2 className="font-display mt-1 text-lg leading-snug group-hover:underline group-hover:underline-offset-4">
          {product.name}
        </h2>
        <p className="mt-auto pt-2 text-sm text-black/60">
          {variant ? `From ${formatMoney(variant.unitPriceMinor, variant.currency)}` : "Currently unavailable"}
        </p>
      </div>
    </Link>
  );
}
