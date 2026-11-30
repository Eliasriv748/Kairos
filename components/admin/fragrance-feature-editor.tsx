"use client";

import { useState } from "react";
import type { FragranceFeature } from "@/lib/content";
import { api } from "@/components/shared/store";

type Target = { name: string; slug: string };
type Targets = Record<FragranceFeature["kind"], Target[]>;

// Admin editor for fragrance catalog images, destinations, crop, and order.
export function FragranceFeatureEditor({
  value,
  save,
}: {
  value: FragranceFeature[];
  save: (value: FragranceFeature[]) => Promise<void>;
}) {
  const [draft, setDraft] = useState(value);
  const [targets, setTargets] = useState<Targets>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadTargets() {
    setLoading(true);
    setError("");
    try {
      setTargets(await api("admin/fragrance-feature-targets"));
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function update(index: number, patch: Partial<FragranceFeature>) {
    setDraft((current) =>
      current.map((feature, position) =>
        position === index ? { ...feature, ...patch } : feature,
      ),
    );
  }

  return (
    <details
      onToggle={(event) => {
        if (event.currentTarget.open && !targets && !loading)
          void loadTargets();
      }}
    >
      <summary>Fragrance catalog features</summary>
      <form
        className="admin-editor"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          try {
            await save(draft);
          } finally {
            setBusy(false);
          }
        }}
      >
        <p>
          Large images start after the first four product cards, or at the end
          of a shorter catalog. Leave the image blank to use the house or
          perfume’s existing image.
        </p>
        {loading && <p role="status">Loading houses and perfumes…</p>}
        {error && (
          <p role="alert">
            {error}{" "}
            <button
              type="button"
              className="text-button"
              onClick={() => void loadTargets()}
            >
              Try again
            </button>
          </p>
        )}
        {draft.map((feature, index) => {
          const choices = targets?.[feature.kind] ?? [];
          return (
            <fieldset key={index} className="admin-fieldset">
              <legend>Large image {index + 1}</legend>
              <div className="admin-fields">
                <label>
                  Feature type
                  <select
                    value={feature.kind}
                    disabled={!targets}
                    onChange={(event) => {
                      const kind =
                        event.target.value === "brand" ? "brand" : "product";
                      update(index, {
                        kind,
                        target: targets?.[kind][0]?.slug ?? "",
                        image: "",
                      });
                    }}
                  >
                    <option value="brand">Brand image</option>
                    <option value="product">Featured perfume</option>
                  </select>
                </label>
                <label>
                  {feature.kind === "brand" ? "Fragrance house" : "Perfume"}
                  <select
                    required
                    value={feature.target}
                    disabled={!targets}
                    onChange={(event) =>
                      update(index, { target: event.target.value, image: "" })
                    }
                  >
                    <option value="" disabled>
                      Choose a {feature.kind === "brand" ? "house" : "perfume"}
                    </option>
                    {feature.target &&
                      !choices.some((item) => item.slug === feature.target) && (
                        <option value={feature.target}>
                          {feature.target}
                          {targets ? " (no longer in catalog)" : ""}
                        </option>
                      )}
                    {choices.map((item) => (
                      <option key={item.slug} value={item.slug}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Image path
                  <input
                    value={feature.image}
                    onChange={(event) =>
                      update(index, { image: event.target.value.trim() })
                    }
                    placeholder="Use catalog image"
                  />
                </label>
                <label>
                  Crop focus
                  <select
                    value={feature.focus}
                    onChange={(event) =>
                      update(index, {
                        focus: event.target.value as FragranceFeature["focus"],
                      })
                    }
                  >
                    <option value="top">Top</option>
                    <option value="center">Center</option>
                    <option value="bottom">Bottom</option>
                  </select>
                </label>
                <label>
                  Place after this many perfumes
                  <input
                    type="number"
                    min="0"
                    max="10000"
                    required
                    value={feature.after}
                    onChange={(event) =>
                      update(index, { after: Number(event.target.value) })
                    }
                  />
                </label>
              </div>
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  setDraft(draft.filter((_, position) => position !== index))
                }
              >
                Remove large image {index + 1}
              </button>
            </fieldset>
          );
        })}
        <div className="admin-actions">
          <button
            type="button"
            className="k-button"
            disabled={!targets || draft.length === 8}
            onClick={() => {
              const kind = targets?.brand.length ? "brand" : "product";
              setDraft([
                ...draft,
                {
                  kind,
                  target: targets?.[kind][0]?.slug ?? "",
                  image: "",
                  focus: "center",
                  after: draft.length * 2,
                },
              ]);
            }}
          >
            Add a large image
          </button>
          <button className="k-button primary" disabled={busy || !targets}>
            {busy ? "Saving…" : "Save fragrance features"}
          </button>
        </div>
      </form>
    </details>
  );
}
