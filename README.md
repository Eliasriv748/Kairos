# KAIROS — Digital Experience Exploration

Two responsive website concepts for a client presentation to Lee. Both give fragrance approximately 60% of the emphasis, with tea, ritual, and atmosphere providing the remaining 40%.

## Run locally

From PowerShell:

```powershell
cd D:\kairos
npm install
npm run dev
```

Open **http://127.0.0.1:3000**. The dependencies are already installed on this machine.

| Route          | Experience                               |
| -------------- | ---------------------------------------- |
| `/`            | Concept selection and creative rationale |
| `/concept-one` | The Art of Time                          |
| `/concept-two` | A New Ritual                             |

To preview the production export:

```powershell
npm run build
npm run preview
```

The preview also uses port 3000. Stop any existing development server first. The static build lives in `out/`.

## The creative directions

**The Art of Time** translates the tea-house references into a quiet, cinematic fragrance boutique. Charcoal and warm ivory, an editorial serif, stone, and restrained circular movement suggest a slower experience. The page unfolds from an immersive fragrance image to philosophy, a considered collection, ritual, and an imagined space.

**A New Ritual** puts the same collection into a brighter contemporary world. Bold sans-serif type, cream, fresh green, asymmetrical product staging, and a pink accent create a more expressive rhythm. The collection appears earlier, with graphic brand storytelling and a relaxed invitation to explore.

The temporary wordmarks, product edit, tea experience, and interior are presentation studies. There are no prices, invented store details, or transactional flows. The four Matcha 116 reference images are not displayed in either mockup.

## Editing and source map

| File or folder                           | Purpose                                                              |
| ---------------------------------------- | -------------------------------------------------------------------- |
| `app/page.tsx` and `presentation.css`    | Comparison page                                                      |
| `app/concept-one/page.tsx` and `one.css` | Luxury concept and its responsive design system                      |
| `app/concept-two/page.tsx` and `two.css` | Contemporary concept and its responsive design system                |
| `app/globals.css` and `fonts.css`        | Shared foundations and local fonts                                   |
| `components/navigation.tsx`              | Mobile navigation, concept switcher, footers                         |
| `components/collection.tsx`              | Collection filters and accessible product details dialog             |
| `components/visuals.tsx`                 | Local photography, arrows, circular time motif                       |
| `lib/products.ts`                        | Replaceable product names, imagery, and copy                         |
| `public/assets/`                         | Every image and font served by the site                              |
| `ASSETS.md`                              | Image sources, generated image prompts, and reference notes          |
| `scripts/serve.mjs`                      | Small local server for the static export                             |
| `scripts/verify.mjs`                     | Browser verification at desktop, mobile, and tablet sizes            |
| `qa/`                                    | Local screenshots and verification report; excluded from publication |

The original imported files remain at the project root. The website uses optimized WebP copies in `public/assets/`. No remote image or font URLs are required at runtime.

## Verification

```powershell
npm run typecheck
npm run build
npm run qa
```

The browser check uses Chromium. If it is not installed on another machine, run `npx playwright install chromium` once. It checks all three routes at 1440 × 1000, 390 × 844, and 768 × 1024; loaded images; horizontal overflow; product filters; dialog opening, dismissal, and focus restoration; mobile navigation; and switching between concepts. Screenshots and the result report are saved in `qa/`.

Built with Next.js, React, TypeScript, and Tailwind CSS. Only navigation and collection interactions require client components; the three routes export as static pages.
