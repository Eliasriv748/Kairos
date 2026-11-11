"use client";
import { useRef, useState } from "react";
import { products, type Product } from "@/lib/products";
import { Arrow, Photo } from "./visuals";
export function Collection({ theme }: { theme: "one" | "two" }) {
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<Product | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const visible = products.filter(
    (product) => filter === "All" || product.category === filter,
  );
  function inspect(product: Product) {
    setSelected(product);
    dialog.current?.showModal();
  }
  return (
    <div className={`collection collection-${theme}`}>
      <div className="collection-tools">
        <div
          className="collection-filters"
          role="group"
          aria-label="Filter collection"
        >
          {["All", "Fragrance", "Tea & ritual"].map((item) => (
            <button
              type="button"
              key={item}
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
            >
              {item}
              {theme === "two" && (
                <span>
                  {item === "All" ? "03" : item === "Fragrance" ? "02" : "01"}
                </span>
              )}
            </button>
          ))}
        </div>
        <span className="collection-count" aria-live="polite">
          {String(visible.length).padStart(2, "0")} considered selections
        </span>
      </div>
      <div className="product-grid">
        {visible.map((product, index) => (
          <button
            type="button"
            key={product.id}
            className={`product-card product-${product.id}`}
            onClick={() => inspect(product)}
            aria-label={`Explore ${product.name}`}
          >
            <div className="product-image">
              <Photo src={product.image} alt={product.alt} />
              <span className="product-number">0{index + 1}</span>
              <span className="product-open">
                <Arrow diagonal />
              </span>
            </div>
            <div className="product-caption">
              <div>
                <span className="product-maker">{product.maker}</span>
                <h3>{product.name}</h3>
                <p>{product.descriptor}</p>
              </div>
              <span className="product-type">{product.category}</span>
            </div>
          </button>
        ))}
      </div>
      <p className="sample-note">
        An illustrative edit. Final products, availability, and experience
        details will be confirmed.
      </p>
      <dialog
        aria-labelledby="product-detail-title"
        ref={dialog}
        className={`product-dialog dialog-${theme}`}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        {selected && (
          <div className="dialog-content">
            <button
              type="button"
              className="dialog-close"
              onClick={() => dialog.current?.close()}
              aria-label="Close product details"
            >
              Close <span>×</span>
            </button>
            <Photo src={selected.image} alt={selected.alt} />
            <div className="dialog-copy">
              <span className="eyebrow">
                {selected.category} / The KAIROS edit
              </span>
              <p className="product-maker">{selected.maker}</p>
              <h2 id="product-detail-title">{selected.name}</h2>
              <p>{selected.description}</p>
              <ul>
                {selected.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
              <a
                className="text-link"
                href="#visit"
                onClick={() => dialog.current?.close()}
              >
                Discover the experience <Arrow diagonal />
              </a>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
