"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import type { Brand, Item } from "@/lib/catalog";
import type { FragranceFeature } from "@/lib/content";
import { ImageSlot, ProductCard } from "./store";
import styles from "./fragrance-storefront.module.css";

const searchable = (text: string) =>
  text.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase();

export function FragranceSearch({
  brands,
  products,
}: {
  brands: Pick<Brand, "name" | "slug">[];
  products: Pick<Item, "name" | "slug" | "brand" | "notes">[];
}) {
  const [query, setQuery] = useState("");
  const id = useId();
  const term = searchable(query.trim());
  const houses = term
    ? brands
        .filter((brand) => searchable(brand.name).includes(term))
        .slice(0, 5)
    : [];
  const perfumes = term
    ? products
        .filter((product) =>
          searchable(
            [product.name, product.brand, ...product.notes].join(" "),
          ).includes(term),
        )
        .slice(0, 5)
    : [];

  return (
    <div
      className={styles.search}
      role="search"
      aria-label="Fragrance search"
      onKeyDown={(event) => {
        if (event.key === "Escape" && query) {
          setQuery("");
          event.currentTarget.querySelector("input")?.focus();
        }
      }}
    >
      <label htmlFor={id} className={styles.visuallyHidden}>
        Search houses and perfumes
      </label>
      <input
        id={id}
        type="search"
        value={query}
        placeholder="Search houses and perfumes"
        autoComplete="off"
        onChange={(event) => setQuery(event.target.value)}
      />
      <span className={styles.visuallyHidden} aria-live="polite">
        {term ? `${houses.length + perfumes.length} search results` : ""}
      </span>
      {term && (
        <div className={styles.searchResults}>
          {houses.length > 0 && (
            <section aria-label="Houses">
              <h2>Houses</h2>
              <ul>
                {houses.map((brand) => (
                  <li key={brand.slug}>
                    <Link href={`/fragrance/brands/${brand.slug}`}>
                      {brand.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {perfumes.length > 0 && (
            <section aria-label="Perfumes">
              <h2>Perfumes</h2>
              <ul>
                {perfumes.map((product) => (
                  <li key={product.slug}>
                    <Link href={`/products/${product.slug}`}>
                      {product.name}
                      <small>{product.brand}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!houses.length && !perfumes.length && (
            <p>No houses or perfumes match your search.</p>
          )}
        </div>
      )}
    </div>
  );
}

function FeatureTile({
  feature,
  name,
  href,
  image,
}: {
  feature: FragranceFeature;
  name: string;
  href: string;
  image: string;
}) {
  return (
    <Link className={styles.feature} href={href}>
      <ImageSlot
        className={styles.featureImage}
        src={image}
        alt=""
        focus={feature.focus}
        sizes="(max-width: 760px) 92vw, 46vw"
      />
      <span>
        {name} <span aria-hidden="true">↗</span>
      </span>
    </Link>
  );
}

const emptyFilters = {
  brand: "",
  family: "",
  min: "",
  max: "",
  available: false,
};
const options = (list: string[]) =>
  [...new Set(list)].sort((a, b) => a.localeCompare(b));

export function FragranceCatalog({
  brands,
  products,
  features,
}: {
  brands: Pick<Brand, "name" | "slug" | "image">[];
  products: Item[];
  features: FragranceFeature[];
}) {
  const [filters, setFilters] = useState(emptyFilters);
  const active = Object.values(filters).filter(Boolean).length;
  const min = filters.min === "" ? 0 : Math.round(Number(filters.min) * 100);
  const max =
    filters.max === "" ? Infinity : Math.round(Number(filters.max) * 100);
  const results = products.filter((product) => {
    const price = product.variants[0]?.price;
    return (
      (!filters.brand || product.brand === filters.brand) &&
      (!filters.family || product.family === filters.family) &&
      (!filters.available ||
        product.variants.some((variant) => variant.available)) &&
      (!(filters.min || filters.max) ||
        (price !== undefined && price >= min && price <= max))
    );
  });
  const featuresByPosition = new Map<number, ReactNode[]>();
  const promoted = new Set(
    active
      ? []
      : features
          .filter((feature) => feature.kind === "product")
          .map((feature) => feature.target),
  );
  const cards = results.filter((product) => !promoted.has(product.slug));

  if (!active)
    features.forEach((feature, index) => {
      const target =
        feature.kind === "brand"
          ? brands.find((brand) => brand.slug === feature.target)
          : products.find((product) => product.slug === feature.target);
      if (!target) return;
      const image = feature.image || target.image;
      const href =
        feature.kind === "brand"
          ? `/fragrance/brands/${target.slug}`
          : `/products/${target.slug}`;
      const position = Math.min(feature.after, cards.length);
      const tiles = featuresByPosition.get(position) ?? [];
      tiles.push(
        <FeatureTile
          key={`feature-${index}`}
          feature={feature}
          name={target.name}
          href={href}
          image={image}
        />,
      );
      featuresByPosition.set(position, tiles);
    });

  return (
    <section
      id="perfumes"
      className={styles.catalog}
      aria-labelledby="fragrance-catalog-title"
    >
      <div className={styles.catalogInner}>
        <div className={styles.catalogHeading}>
          <h2 id="fragrance-catalog-title">All fragrances</h2>
          <details className={styles.filters}>
            <summary>Filters{active > 0 ? ` (${active})` : ""}</summary>
            <div className={styles.filterPanel}>
              <label>
                House
                <select
                  aria-label="House"
                  value={filters.brand}
                  onChange={(event) =>
                    setFilters({ ...filters, brand: event.target.value })
                  }
                >
                  <option value="">All houses</option>
                  {options(products.map((product) => product.brand)).map(
                    (brand) => (
                      <option key={brand}>{brand}</option>
                    ),
                  )}
                </select>
              </label>
              <label>
                Scent family
                <select
                  aria-label="Scent family"
                  value={filters.family}
                  onChange={(event) =>
                    setFilters({ ...filters, family: event.target.value })
                  }
                >
                  <option value="">All families</option>
                  {options(products.map((product) => product.family)).map(
                    (family) => (
                      <option key={family}>{family}</option>
                    ),
                  )}
                </select>
              </label>
              <fieldset className={styles.price}>
                <legend>Price (USD)</legend>
                <label>
                  Min
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={filters.min}
                    onChange={(event) =>
                      setFilters({ ...filters, min: event.target.value })
                    }
                  />
                </label>
                <label>
                  Max
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={filters.max}
                    onChange={(event) =>
                      setFilters({ ...filters, max: event.target.value })
                    }
                  />
                </label>
              </fieldset>
              <label className={styles.stock}>
                <input
                  type="checkbox"
                  checked={filters.available}
                  onChange={(event) =>
                    setFilters({ ...filters, available: event.target.checked })
                  }
                />{" "}
                In stock only
              </label>
              {active > 0 && (
                <button
                  type="button"
                  className={styles.reset}
                  onClick={() => setFilters(emptyFilters)}
                >
                  Clear filters
                </button>
              )}
            </div>
          </details>
        </div>
        <p className={styles.count} aria-live="polite">
          {results.length} {results.length === 1 ? "perfume" : "perfumes"}
        </p>
        {products.some((product) => product.demo) && (
          <p className={styles.demo}>
            Demo catalog. Product imagery and prices are illustrative.
          </p>
        )}
        {!results.length && (
          <p>
            {min > max
              ? "Enter a maximum price above the minimum."
              : active
                ? "No perfumes match these filters."
                : "There are no perfumes in the catalog yet."}
          </p>
        )}
        <div className={styles.grid}>
          {cards.flatMap((product, index) => [
            ...(featuresByPosition.get(index) ?? []),
            <ProductCard key={product.id} product={product} editorial />,
          ])}
          {featuresByPosition.get(cards.length)}
        </div>
      </div>
    </section>
  );
}
