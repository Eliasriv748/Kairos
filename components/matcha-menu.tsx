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

  const menu = Array.from(categories, ([name, drinks], index) => ({
    name,
    drinks,
    id: `drinks-${index + 1}`,
  }));
  const orangeMiso = menu
    .flatMap(({ id, drinks }) =>
      drinks.map((drink, index) => ({ drink, id: `${id}-${index + 1}` })),
    )
    .find(({ drink }) => drink.name === "Orange Miso Matcha");

  return (
    <main id="main" className={styles.page}>
      <header className={styles.heading}>
        <div>
          <h1>Café menu</h1>
          {isMatcha116Preview && (
            <p>Menu preview using Matcha 116’s delivery prices.</p>
          )}
        </div>
        <Link className="shop-text-link" href="/matcha/products">
          Shop matcha &amp; tea to take home
        </Link>
      </header>

      {orangeMiso && (
        <a className={styles.spotlight} href={`#${orangeMiso.id}`}>
          <div>
            <h2>{orangeMiso.drink.name}</h2>
            <p>{orangeMiso.drink.detail}</p>
          </div>
          <span>{orangeMiso.drink.price}</span>
        </a>
      )}

      {menu.length ? (
        <div className={styles.menuLayout}>
          <nav className={styles.categories} aria-label="Drink categories">
            {menu.map(({ name, id }) => (
              <a key={id} href={`#${id}`}>
                {name}
              </a>
            ))}
          </nav>
          <div className={styles.menuSections}>
            {menu.map(({ name, drinks, id }) => (
              <section
                className={styles.menuSection}
                key={id}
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
            ))}
          </div>
        </div>
      ) : (
        <p>The tea menu is coming soon.</p>
      )}
    </main>
  );
}
