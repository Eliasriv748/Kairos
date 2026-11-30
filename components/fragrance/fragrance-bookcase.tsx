import Link from "next/link";
import type { Brand } from "@/lib/catalog";
import styles from "./fragrance-bookcase.module.css";

type Book = { title: string; href: string; binding: number };

// Links on the first shelf. The other books come from the house list.
const navigationBooks: Book[] = [
  { title: "Home", href: "/", binding: 1 },
  { title: "Brands A–Z", href: "/fragrance/a-z", binding: 0 },
];
// Shelf capacity and spine arrangements.
const booksPerCabinet = 24;
const arrangements = [
  "leanLeft",
  "stackRight",
  "upright",
  "leanRight",
  "stackLeft",
  "upright",
] as const;
const alphabet = new Intl.Collator("en", {
  sensitivity: "base",
  numeric: true,
});

function houseLink(brand: Brand) {
  return `/fragrance/brands/${brand.slug}`;
}

function Spine({ book }: { book: Book }) {
  return (
    <Link
      className={`${styles.spine} ${styles[`binding${book.binding}`]}`}
      href={book.href}
    >
      <span className={styles.title}>{book.title}</span>
    </Link>
  );
}

// The cabinet links each book to its fragrance house.
export function FragranceBookcase({ brands }: { brands: Brand[] }) {
  const volumes = [
    ...navigationBooks,
    ...brands.map((brand, index) => ({
      title: brand.name,
      href: houseLink(brand),
      binding: (index * 3 + 2 + Math.floor(index / 4)) % 5,
    })),
  ];

  return (
    <nav className={styles.gallery} aria-label="Fragrance bookcase">
      {Array.from(
        { length: Math.ceil(volumes.length / booksPerCabinet) },
        (_, cabinetIndex) => {
          const offset = cabinetIndex * booksPerCabinet;
          const cabinet = volumes.slice(offset, offset + booksPerCabinet);
          const perShelf = Math.max(
            2,
            Math.floor(cabinet.length / arrangements.length),
          );
          const extra = Math.max(
            0,
            cabinet.length - perShelf * arrangements.length,
          );
          let cursor = 0;

          return (
            <div key={offset} className={styles.cabinet}>
              {arrangements.map((arrangement, shelfIndex) => {
                const count = perShelf + (shelfIndex < extra ? 1 : 0);
                const books = cabinet.slice(cursor, cursor + count);
                cursor += count;
                if (!books.length) return null;

                const navigationShelf = cabinetIndex === 0 && shelfIndex === 0;
                const layout =
                  navigationShelf || books.length < 2 ? "upright" : arrangement;
                const lean =
                  layout === "leanLeft" || layout === "leanRight"
                    ? styles[layout]
                    : "";
                const stackAtStart = layout === "stackLeft";
                const stackAtEnd = layout === "stackRight";
                const grouped = stackAtStart
                  ? [books.slice(0, 2), ...books.slice(2).map((book) => [book])]
                  : stackAtEnd
                    ? [
                        ...books.slice(0, -2).map((book) => [book]),
                        books.slice(-2),
                      ]
                    : books.map((book) => [book]);

                return (
                  <ul
                    key={shelfIndex}
                    className={`${styles.shelf} ${styles[`shelf${shelfIndex}`]} ${lean} ${navigationShelf ? styles.navigationShelf : ""}`}
                  >
                    {grouped.map((group) => (
                      <li
                        key={group[0].href}
                        className={`${styles.slot} ${group.length > 1 ? styles.stack : ""}`}
                      >
                        {group.map((book) => (
                          <Spine key={book.href} book={book} />
                        ))}
                      </li>
                    ))}
                  </ul>
                );
              })}
            </div>
          );
        },
      )}
    </nav>
  );
}

// Alphabetical house directory at /fragrance/a-z.
export function FragranceIndex({ brands }: { brands: Brand[] }) {
  const groups = new Map<string, Brand[]>();
  const sorted = [...brands].sort((a, b) => alphabet.compare(a.name, b.name));
  for (const brand of sorted) {
    const initial = brand.name.trim().normalize("NFKD").charAt(0).toUpperCase();
    const letter = /^[A-Z]$/.test(initial) ? initial : "#";
    const group = groups.get(letter) ?? [];
    group.push(brand);
    groups.set(letter, group);
  }

  return (
    <>
      <nav className={styles.indexLinks} aria-label="Fragrance navigation">
        <Link className="k-link" href="/fragrance#bookcase">
          Back to the bookcase
        </Link>
        <Link className="k-link" href="/">
          Home
        </Link>
      </nav>
      {groups.size ? (
        <div className={styles.index}>
          {[...groups.entries()].map(([letter, group]) => (
            <section key={letter}>
              <h2>{letter === "#" ? "Other names" : letter}</h2>
              <ul>
                {group.map((brand) => (
                  <li key={brand.slug}>
                    <Link href={houseLink(brand)}>{brand.name}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <p>No fragrance houses to browse yet.</p>
      )}
    </>
  );
}
