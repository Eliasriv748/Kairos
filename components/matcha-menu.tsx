import Link from "next/link";
import { matcha116Menu, menuCategory, type MenuEntry } from "@/lib/content";
import styles from "./matcha-menu.module.css";

export function MatchaMenu({ entries }: { entries: MenuEntry[] }) {
  const categories = new Map<string, MenuEntry[]>();
  for (const entry of entries) {
    const category = menuCategory(entry);
    const items = categories.get(category) ?? [];
    items.push(entry);
    categories.set(category, items);
  }

  const isMatcha116Preview =
    entries.length === matcha116Menu.length &&
    entries.every((entry) =>
      matcha116Menu.some(
        (sample) =>
          entry.name === sample.name &&
          entry.price === sample.price &&
          entry.category === sample.category,
      ),
    );

  return (
    <main id="main" className={styles.page}>
      <header className={styles.heading}>
        <h1>Matcha &amp; Tea</h1>
      </header>

      {isMatcha116Preview && (
        <p className={styles.previewNote}>
          Menu preview using Matcha 116’s delivery prices.
        </p>
      )}

      {categories.size ? (
        [...categories].map(([name, drinks], index) => {
          const id = `drinks-${index + 1}`;
          return (
            <section
              className={styles.menuSection}
              key={name}
              id={id}
              aria-labelledby={`${id}-title`}
            >
              <h2 id={`${id}-title`}>{name}</h2>
              <ul>
                {drinks.map((drink, index) => (
                  <li key={index} id={`${id}-${index + 1}`}>
                    <div>
                      <h3>{drink.name}</h3>
                      <p>{drink.detail}</p>
                    </div>
                    <span>{drink.price}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      ) : (
        <p>The tea menu is coming soon.</p>
      )}

      <div className={styles.shopLink}>
        <Link className="shop-text-link" href="/matcha/products">
          Shop tea to take home
        </Link>
      </div>
    </main>
  );
}
