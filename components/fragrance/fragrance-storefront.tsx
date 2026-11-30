"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { type Brand, type Item, productPrice } from "@/lib/catalog";
import type { FragranceFeature } from "@/lib/content";
import { ImageSlot, ProductCard } from "@/components/shared/store";
import styles from "./fragrance-storefront.module.css";

const searchable = (text: string) =>
  text.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase();

// Search suggestions link to perfume or house pages.
function FragranceSearch({
  brands,
  products,
}: {
  brands: Pick<Brand, "name" | "slug">[];
  products: Pick<Item, "name" | "slug" | "brand" | "notes">[];
}) {
  const [query, setQuery] = useState("");
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    field.current?.focus();
  }, []);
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
          event.preventDefault();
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
        ref={field}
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

// Editorial image tile. Manage its image and destination under Admin → Content.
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
    <Link
      className={styles.feature}
      href={href}
      data-fragrance-feature={feature.kind}
    >
      <ImageSlot
        className={styles.featureImage}
        src={image}
        alt=""
        focus={feature.focus}
        sizes="(max-width: 760px) 92vw, 46vw"
      />
      <span>{name}</span>
    </Link>
  );
}

// Default filter values used on load and reset.
const emptyFilters = {
  brand: "",
  family: "",
  min: "",
  max: "",
  available: false,
};
const options = (list: string[]) =>
  [...new Set(list)].sort((a, b) => a.localeCompare(b));

// Fragrance product grid, filters, and editorial tile placement.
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
  const [searchOpen, setSearchOpen] = useState(false);
  const searchToggle = useRef<HTMLButtonElement>(null);
  const searchId = useId();
  const active = Object.values(filters).filter(Boolean).length;
  const min = filters.min === "" ? 0 : Math.round(Number(filters.min) * 100);
  const max =
    filters.max === "" ? Infinity : Math.round(Number(filters.max) * 100);
  const results = products.filter((product) => {
    const price = productPrice(product)?.price;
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
      const position = Math.min(Math.max(feature.after, 4), results.length);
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
        {/* Fragrance heading and shopping controls. */}
        <div className={styles.catalogHeading}>
          <h1 id="fragrance-catalog-title">Fragrance</h1>
          <div className={styles.tools}>
            <button
              ref={searchToggle}
              type="button"
              className={styles.searchToggle}
              aria-expanded={searchOpen}
              aria-controls={searchId}
              onClick={() => setSearchOpen(!searchOpen)}
            >
              {searchOpen ? "Close search" : "Search"}
            </button>
            <a className={styles.bookcaseLink} href="#bookcase">
              Fragrance bookcase
            </a>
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
                      setFilters({
                        ...filters,
                        available: event.target.checked,
                      })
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
        </div>
        <div
          id={searchId}
          hidden={!searchOpen}
          className={styles.searchPanel}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !event.defaultPrevented) {
              setSearchOpen(false);
              searchToggle.current?.focus();
            }
          }}
        >
          {searchOpen && (
            <FragranceSearch brands={brands} products={products} />
          )}
        </div>
        <p className={styles.count} aria-live="polite">
          {results.length} {results.length === 1 ? "perfume" : "perfumes"}
        </p>
        {!results.length && (
          <p>
            {min > max
              ? "Enter a maximum price above the minimum."
              : active
                ? "No perfumes match these filters."
                : "There are no perfumes in the catalog yet."}
          </p>
        )}
        {/* Perfume cards and editorial tiles in catalog order. */}
        <div className={styles.grid}>
          {results.flatMap((product, index) => [
            ...(featuresByPosition.get(index) ?? []),
            <ProductCard key={product.id} product={product} editorial />,
          ])}
          {featuresByPosition.get(results.length)}
        </div>
        {products.some((product) => product.demo) && (
          <p className={styles.demo}>
            Preview collection. Product imagery and prices are illustrative.
          </p>
        )}
      </div>
    </section>
  );
}
