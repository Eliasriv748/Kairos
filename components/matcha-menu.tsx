import Link from "next/link";
import { menuCategory, type MenuEntry } from "@/lib/content";
import styles from "./matcha-menu.module.css";

export function MatchaMenu({ entries }: { entries: MenuEntry[] }) {
  const categories = new Map<string, MenuEntry[]>();
  for (const entry of entries) {
    const category = menuCategory(entry);
    const items = categories.get(category) ?? [];
    items.push(entry);
    categories.set(category, items);
  }

  return (
    <main id="main" className={`k-page ${styles.page}`}>
      <div className={styles.heading}>
        <span className="k-label">At the tea counter</span>
        <h1>Matcha &amp; tea</h1>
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
        {entries.length ? (
          <p>
            Sample menu. Final offerings and prices will be confirmed before
            opening. Ask our team about ingredients and allergens before
            ordering.
          </p>
        ) : (
          <p>The tea menu is coming soon.</p>
        )}
        <div className={styles.links}>
          <Link className="k-button primary" href="/matcha/products">
            Shop tea to take home ↗
          </Link>
          <Link className="k-link" href="/fragrance">
            Discover fragrance ↗
          </Link>
        </div>
      </div>
    </main>
  );
}
