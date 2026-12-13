export type ProductImage = {
  src: string;
  alt: string;
};

const AUDIO_IMAGES: ProductImage[] = [
  {
    src: "/images/product-headphones-noir.svg",
    alt: "Matte black over-ear headphones on a warm studio plinth",
  },
  {
    src: "/images/product-headphones-sand.svg",
    alt: "Sand and champagne over-ear headphones on an ivory backdrop",
  },
];

const STUDIO_IMAGES: ProductImage[] = [
  {
    src: "/images/atelier.svg",
    alt: "A quiet atelier workbench with tools, leather and a disassembled headphone",
  },
  {
    src: "/images/hero-editorial.svg",
    alt: "Editorial still life with over-ear headphones and afternoon light",
  },
];

/**
 * The catalog does not store imagery yet, so the storefront maps each product to
 * a curated studio shot.
 *
 * Finishes named in the product win, because they match the photograph. The rest
 * fall back to the first nibble of the product id: ids are UUIDs, so the first
 * hex digit is evenly spread and two neighbouring products rarely repeat a shot.
 */
export function productImage(product: {
  productId: string;
  name: string;
  slug?: string;
}): ProductImage {
  const text = `${product.name} ${product.slug ?? ""}`.toLowerCase();

  if (/headphone|headset|audio|earbud/.test(text)) {
    if (/noir|black|charcoal|graphite/.test(text)) return AUDIO_IMAGES[0];
    if (/sand|beige|champagne|tan|ivory/.test(text)) return AUDIO_IMAGES[1];
    return AUDIO_IMAGES[nibble(product.productId) % AUDIO_IMAGES.length];
  }

  return STUDIO_IMAGES[nibble(product.productId) % STUDIO_IMAGES.length];
}

function nibble(productId: string): number {
  const first = productId.trim().charAt(0);
  const hex = Number.parseInt(first, 16);
  return Number.isFinite(hex) ? hex : first.toUpperCase().charCodeAt(0);
}
