"use client";

import Link from "next/link";
import { useState } from "react";
import { addToCart } from "@/lib/cart";
import { formatMoney, type Product, type Variant } from "@/lib/types";

export default function ProductPurchase({ product }: { product: Product }) {
  const active = product.variants.filter((variant) => variant.status === "ACTIVE");
  const [sku, setSku] = useState(active[0]?.sku ?? "");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const selected = active.find((variant) => variant.sku === sku) ?? null;

  if (active.length === 0) {
    return (
      <p className="mt-6 rounded border border-black/10 bg-white/60 px-4 py-3 text-sm text-black/60">
        This piece is currently unavailable.
      </p>
    );
  }

  function handleAdd() {
    if (!selected) return;
    addToCart({
      sku: selected.sku,
      productId: product.productId,
      productName: product.name,
      variantLabel: selected.variantName,
      unitPriceMinor: selected.unitPriceMinor,
      currency: selected.currency,
      quantity,
    });
    setAdded(true);
  }

  return (
    <div className="mt-8 space-y-6">
      {active.length > 1 ? (
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-black/50">Edition</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {active.map((variant) => (
              <VariantButton
                key={variant.sku}
                variant={variant}
                selected={variant.sku === sku}
                onSelect={() => {
                  setSku(variant.sku);
                  setAdded(false);
                }}
              />
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex items-end justify-between gap-4">
        <p className="font-display text-2xl">
          {selected ? formatMoney(selected.unitPriceMinor, selected.currency) : "—"}
        </p>
        <label className="flex items-center gap-2 text-sm text-black/60">
          Qty
          <input
            type="number"
            min={1}
            max={99}
            value={quantity}
            onChange={(event) =>
              setQuantity(Math.max(1, Math.min(99, Number(event.target.value) || 1)))
            }
            className="w-16 rounded border border-black/20 bg-white px-2 py-1.5 text-center text-black"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleAdd}
          className="rounded-full bg-[#141414] px-7 py-3 text-sm text-[#faf8f4] transition-opacity hover:opacity-80"
        >
          Add to cart
        </button>
        {added ? (
          <Link href="/cart" className="text-sm underline underline-offset-4">
            View cart →
          </Link>
        ) : null}
      </div>
      {added ? (
        <p className="text-sm text-[#7a5f34]">Added to your cart.</p>
      ) : null}
    </div>
  );
}

function VariantButton({
  variant,
  selected,
  onSelect,
}: {
  variant: Variant;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
        selected
          ? "border-[#141414] bg-[#141414] text-[#faf8f4]"
          : "border-black/20 text-black/70 hover:border-black/50"
      }`}
    >
      {variant.variantName || variant.sku}
    </button>
  );
}
