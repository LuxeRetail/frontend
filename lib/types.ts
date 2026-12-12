/** Shapes returned by the Spring services behind the API Gateway. */

export type Page<T> = {
  items: T[];
  nextCursor: string | null;
};

export type Variant = {
  sku: string;
  productId: string;
  variantName: string;
  optionValues: Record<string, string>;
  unitPriceMinor: number;
  currency: string;
  weightGrams: number | null;
  status: string;
  updatedAt: string;
};

export type Product = {
  productId: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  brand: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  variants: Variant[];
};

export type CustomerProfile = {
  customerId: string;
  firstName: string;
  lastName: string;
  contactEmail: string;
  phoneE164?: string | null;
  locale?: string | null;
  status?: string | null;
};

export type Me = {
  principalKey: string;
  issuer: string;
  subject: string;
  email: string;
  tokenRoles: string[];
  principal: {
    principalKey: string;
    status: string;
  } | null;
  customerProfile: CustomerProfile | null;
  employeeProfile: {
    employeeId: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  permissions: string[];
};

export type OrderItem = {
  sku: string;
  productId: string | null;
  productName: string;
  variantLabel: string | null;
  unitPriceMinor: number;
  quantity: number;
  lineDiscountMinor: number;
  lineTotalMinor: number;
};

export type OrderAddress = {
  addressType: string;
  recipientName: string;
  email: string | null;
  phoneE164: string | null;
  line1: string;
  line2: string | null;
  city: string;
  region: string | null;
  postalCode: string;
  countryCode: string;
};

export type Order = {
  orderId: string;
  orderNumber: string;
  customerId: string;
  status: string;
  currency: string;
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  taxMinor: number;
  totalMinor: number;
  createdAt: string;
  items: OrderItem[];
  addresses: OrderAddress[];
};

export function formatMoney(minor: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(minor / 100);
  } catch {
    return `${(minor / 100).toFixed(2)} ${currency}`;
  }
}

/** Cheapest ACTIVE variant, used for "from" pricing on catalog cards. */
export function fromPrice(product: Product): Variant | null {
  const active = product.variants.filter((v) => v.status === "ACTIVE");
  if (active.length === 0) return null;
  return active.reduce((min, v) =>
    v.unitPriceMinor < min.unitPriceMinor ? v : min,
  );
}
