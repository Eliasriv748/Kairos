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
    <main id="main" className={`k-page ${styles.page}`}>
      <div className={styles.heading}>
        <h1>Café menu</h1>
        {isMatcha116Preview && (
          <p className={styles.previewNote}>
            Preview using Matcha 116’s delivery menu and prices. Kairos will
            confirm its menu and prices before opening.
          </p>
        )}
        <Link className="shop-text-link" href="/matcha/products">
          Shop matcha &amp; tea to take home
        </Link>
      </div>
      <div className={styles.cards}>
        {[...categories].map(([category, items]) => (
          <section className={styles.card} key={category}>
            <h2>{category}</h2>
            <ul>
              {items.map((item, index) => (
                <li key={`${item.name}-${index}`}>
                  <div className={styles.itemTitle}>
                    <h3>{item.name}</h3>
                    <span>{item.price}</span>
                  </div>
                  <p>{item.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className={styles.afterMenu}>
        {!entries.length && <p>The tea menu is coming soon.</p>}
        <div className={styles.links}>
          <Link className="k-button primary" href="/matcha/products">
            Shop matcha &amp; tea
          </Link>
          <Link className="k-link" href="/fragrance">
            Shop fragrance
          </Link>
        </div>
      </div>
    </main>
  );
}
