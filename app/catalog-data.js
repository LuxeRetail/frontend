// Catalog rules shared by the back-office screens: loading, naming and publishing.
import { useState } from "react";
import { list } from "./shop";

const enc = encodeURIComponent;
export const productsPath = "/api/products?storefront=false&limit=100";
export const categoriesPath = "/api/products/categories?limit=100";
export const productPath = (p) => "/api/products/" + enc(p.productId);
export const categoryPath = (c) =>
  "/api/products/categories/" + enc(c.categoryId);
export const variantPath = (p, v) => productPath(p) + "/variants/" + enc(v.sku);

export async function allPages(call, path) {
  let rows = [],
    cursor = "";
  for (let i = 0; i < 10; i++) {
    const page = await call(path + (cursor ? "&cursor=" + enc(cursor) : ""));
    rows = rows.concat(list(page));
    cursor = page?.nextCursor;
    if (!cursor) break;
  }
  return rows;
}

export const slugify = (text) =>
  String(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "item-" + Date.now().toString(36);

// Readable stock code with a random tail so two similar items never collide.
export function newSku(productName, option, colour) {
  const words = slugify([productName, colour || option].join(" "))
    .toUpperCase()
    .slice(0, 40)
    .replace(/-+$/, "");
  const tail = crypto.randomUUID().slice(0, 4).toUpperCase();
  return words + "-" + tail;
}

// A category and its parents, top level first.
export function lineage(categories, categoryId) {
  const chain = [],
    seen = new Set();
  let id = categoryId;
  while (id && !seen.has(id)) {
    seen.add(id);
    const found = categories.find((c) => c.categoryId === id);
    if (!found) break;
    chain.unshift(found);
    id = found.parentCategoryId;
  }
  return chain;
}

export const categoryLabel = (categories, categoryId) =>
  lineage(categories, categoryId)
    .map((c) => c.name)
    .join(" › ");

/** Puts a category (and any unpublished parent) live. Returns the names published. */
export async function publishCategory(call, categories, categoryId) {
  const chain = lineage(categories, categoryId);
  const archived = chain.find((c) => c.status === "ARCHIVED");
  if (archived) throw Error("Category " + archived.name + " is archived.");
  const published = [];
  for (const c of chain) {
    if (c.status === "ACTIVE") continue;
    await call(categoryPath(c) + "/status", "PUT", { status: "ACTIVE" });
    published.push(c.name);
  }
  return published;
}

/** Publishes everything a shopper needs to see the product: category, variants, product. */
export async function publishProduct(call, categories, productId) {
  const product = await call("/api/products/" + enc(productId));
  const variants = product.variants || [];
  if (!variants.some((v) => v.status === "ACTIVE")) {
    const ready = variants.filter((v) => v.status !== "ARCHIVED");
    if (!ready.length) throw Error("Add a variant with a price first.");
    for (const v of ready)
      await call(variantPath(product, v) + "/status", "PUT", {
        status: "ACTIVE",
      });
  }
  const also = await publishCategory(call, categories, product.categoryId);
  await call(productPath(product) + "/status", "PUT", { status: "ACTIVE" });
  return also;
}

const remembered = "lr-staff-id";

/**
 * The employee recorded as creator of catalog entries. Taken from the signed-in
 * account; when that account has no employee profile, staff pick a name once.
 */
export function useCreator(call) {
  const [people, setPeople] = useState([]),
    [creator, setCreator] = useState("");
  const choose = (id) => {
    setCreator(id);
    localStorage.setItem(remembered, id);
  };
  async function find() {
    const me = await call("/api/users/me").catch(() => null);
    const own = me?.employeeProfile?.employeeId;
    if (own) return setCreator(own);
    const active = list(
      await call("/api/users/employees").catch(() => []),
    ).filter((e) => e.employmentStatus === "ACTIVE");
    setPeople(active);
    const email = me?.email?.toLowerCase();
    const match =
      active.find((e) => email && e.workEmail?.toLowerCase() === email) ||
      active.find(
        (e) => e.employeeId === localStorage.getItem(remembered),
      ) ||
      (active.length === 1 ? active[0] : null);
    setCreator(match?.employeeId || "");
  }
  return { creator, people, choose, find };
}
