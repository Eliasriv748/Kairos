# Kairos identity and assets

The homepage centers a brass case on lacquer red. The hero and header links go directly to the Matcha and Fragrance landing pages. Visitors can still scroll down to the Fragrance, Matcha & Tea, and About sections. The hero and Matcha & Tea use lacquer red (`#892627`). Fragrance uses warm white (`#FAF8F3`), and About uses charcoal grey (`#292724`). Each homepage section carries its color through to its landing page.

The hero uses a single WebP image in `public/assets/brass-case.webp`, with a clipped silhouette and shared image crops for the lid effect. Hovering either half lights its label and lifts the corresponding lid. Keyboard focus triggers the same cue, and reduced-motion users keep the glow and a stationary lid. No WebGL or loading handoff is needed.

`public/assets/kairos-mark.svg` is the small static silhouette for favicon/social use. `public/assets/kairos-mark-monochrome.svg` is the one-ink version for embossing, packaging, cups, bags and stationery. Supply vector originals to the fabricator; determine minimum stroke/gap sizes and embossing depth with physical proofs. Do not simulate metallic gradients on one-color production files. The mark is an original design, not an assertion of trademark clearance; commission clearance before manufacturing.

Typography uses self-hosted Cormorant Garamond (display, regular and italic) and Manrope (legible body text), both under the SIL Open Font License. Font assets were already present locally and are retained solely as openly licensed type resources, not as the earlier project’s visual direction. Upstream sources: [Cormorant](https://github.com/CatharsisFonts/Cormorant), [Manrope](https://github.com/sharanda/manrope). Include their license notices when distributing the font files; local copies are in `public/licenses/`.

No new product photos have been generated. All new site product and editorial slots are intentional placeholders. Shopify product images populate from the Storefront API; local and Stripe images can be assigned in administration. Earlier project imagery remains unused in the workspace and must not be assumed cleared for this project. Replace placeholders only with imagery approved by the owner and update descriptive alt text where appropriate.

