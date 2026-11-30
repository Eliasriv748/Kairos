import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { env } from "./env";
import { sampleBrands, sampleProducts, quizQuestions } from "./catalog";
import {
  defaultSettings,
  defaultFaq,
  defaultFragranceFeatures,
  matcha116Menu,
} from "./content";

const previousSampleMenu = [
  {
    name: "Whisked matcha",
    category: "Matcha",
    detail: "Prepared with water · sample menu",
    price: "$7 demo",
  },
  {
    name: "Matcha latte",
    category: "Matcha",
    detail: "Milk selection to be confirmed · sample menu",
    price: "$8 demo",
  },
  {
    name: "Roasted tea",
    category: "Tea",
    detail: "An unhurried cup · sample menu",
    price: "$6 demo",
  },
];

let connection: DatabaseSync | undefined;
export function db() {
  if (!connection) {
    const path = resolve(env().DATABASE_PATH);
    mkdirSync(dirname(path), { recursive: true });
    connection = new DatabaseSync(path);
    connection.exec(
      "PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;",
    );
    connection.exec(
      readFileSync(resolve("db/migrations/001_initial.sql"), "utf8"),
    );
    // First-run copy and feature settings. Existing content records are edited in Admin.
    const defaults: Record<string, unknown> = {
      settings: defaultSettings,
      faq: defaultFaq,
      home: {
        eyebrow: "Tea. Fragrance. The moment between.",
        title: "A moment,",
        italic: "made meaningful.",
        description:
          "Japanese-inspired tea and a considered world of fragrance. Two rituals. One place to pause.",
        teaImage: "/assets/placeholder.svg",
        scentImage: "/assets/placeholder.svg",
        seoTitle: "Kairos — Tea, Fragrance & Meaningful Moments",
        seoDescription:
          "Discover the connection between tea and fragrance. A Japanese-inspired boutique taking shape in New York City.",
      },
      about: {
        title: "Time, thoughtfully spent.",
        body: "Kairos is the meaningful moment. The first sip. A scent that stays with you. A small pause that changes the shape of a day.\n\nFrom the people behind Matcha 116 and Matcha 108, Kairos brings Japanese-inspired tea and niche fragrance into a shared world in New York City.\n\nOur first chapter brings matcha and tea-inspired fragrances together. In time, there may be new ways to gather. For now, we begin with the moment in front of us.",
        image: "/assets/placeholder.svg",
      },
      homeEditorial: {
        meetingTitle: "Some moments are tasted.\nOthers,",
        meetingItalic: "remembered.",
        meetingBody:
          "A bowl of matcha asks you to pause. A fragrance brings you back to a place you thought you had forgotten. Both begin with attention.",
        meetingSecondBody:
          "Kairos brings them together. Japanese-inspired tea and a curated world of scent, connected by the simple pleasure of being here.",
        teaTitle: "Whisk.\nPause.",
        teaItalic: "Be here.",
        scentTitle: "A feeling.\nA trace.",
        scentItalic: "A memory.",
        discoveryTitle: "What does your",
        discoveryItalic: "moment smell like?",
        discoveryBody:
          "Follow your instincts. Discover the notes and feelings that speak to you.",
        visitTitle: "A place to",
        visitItalic: "meet the moment.",
        visitBody:
          "From the people behind Matcha 116 and Matcha 108. A new space for tea, fragrance, and the discoveries in between.",
        visitImage: "/assets/placeholder.svg",
        visitCaption: "Editorial image slot · selected photography to come",
      },
      flags: {
        reservations: false,
        ceremonies: false,
        dining: false,
        expandedCollections: false,
        approvedPolicies: false,
      },
      brands: sampleBrands,
      fragranceFeatures: defaultFragranceFeatures,
      quiz: quizQuestions,
      sections: [
        {
          slug: "gatherings",
          title: "Time together",
          body: "Add an approved future experience here before enabling this section.",
          image: "/assets/placeholder.svg",
          enabled: false,
          seoDescription: "Future gatherings at Kairos.",
        },
      ],
      menu: matcha116Menu,
      policies: {
        shipping:
          "Shipping destinations, rates, dispatch times, and fragrance transport restrictions are awaiting business approval. No live orders are accepted in demo mode.",
        returns:
          "Return windows, eligibility, hygiene exclusions, and damaged-item procedures are awaiting business approval. Please contact Kairos before returning any item.",
        privacy:
          "This application stores cart contents, administration sessions, contact inquiries, and reservation details. Hosted checkout providers process payment details. No advertising trackers are installed. Controller details, retention periods, processors, and rights-request contact must be approved before launch.",
        terms:
          "This is the prelaunch Kairos website. Demo products, sample prices, fictional houses, and concept imagery are illustrative. Final trading entity, customer terms, and dispute policies must be approved before paid orders are enabled.",
      },
    };
    for (const [key, value] of Object.entries(defaults))
      connection
        .prepare("INSERT OR IGNORE INTO content(key,value) VALUES(?,?)")
        .run(key, JSON.stringify(value));
    // Fill the announced address only where the original placeholder is still in use.
    connection
      .prepare(
        "UPDATE content SET value=json_set(value,'$.address',?),version=version+1 WHERE key='settings' AND json_extract(value,'$.address')=?",
      )
      .run(defaultSettings.address, "Address to be announced.");
    const previousOpeningAnswer =
      "An opening date, address, and hours have not yet been announced.";
    connection
      .prepare(
        "UPDATE content SET value=replace(value,?,'An opening date and hours have not yet been announced.'),version=version+1 WHERE key='faq' AND instr(value,?)>0",
      )
      .run(previousOpeningAnswer, previousOpeningAnswer);

    // Refresh the old starter menu in existing databases while preserving admin edits.
    connection
      .prepare(
        "UPDATE content SET value=? WHERE key='menu' AND value IN (?, ?)",
      )
      .run(
        JSON.stringify(matcha116Menu),
        JSON.stringify(previousSampleMenu),
        JSON.stringify(
          previousSampleMenu.map(({ name, detail, price }) => ({
            name,
            detail,
            price,
          })),
        ),
      );
    // Seed demo products and inventory without overwriting existing records.
    for (const product of sampleProducts) {
      connection
        .prepare("INSERT OR IGNORE INTO products(id,slug,data) VALUES(?,?,?)")
        .run(product.id, product.slug, JSON.stringify(product));
      for (const variant of product.variants)
        connection
          .prepare(
            "INSERT OR IGNORE INTO inventory(variant_id,stock) VALUES(?,?)",
          )
          .run(variant.id, variant.available ? 12 : 0);
    }
  }
  return connection;
}
// Keep related database writes atomic.
export function transaction<T>(work: () => T): T {
  const sql = db();
  sql.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    sql.exec("COMMIT");
    return result;
  } catch (error) {
    sql.exec("ROLLBACK");
    throw error;
  }
}
// Read the current saved content rather than the seed defaults.
export function content<T>(key: string): T {
  const row = db().prepare("SELECT value FROM content WHERE key=?").get(key) as
    { value: string } | undefined;
  if (!row) throw new Error("Content not found");
  return JSON.parse(row.value) as T;
}
export function audit(actor: string, action: string, subject: string) {
  db()
    .prepare("INSERT INTO audit VALUES(?,?,?,?,?)")
    .run(randomUUID(), actor, action, subject, Date.now());
}
export function queueMail(recipient: string, subject: string, body: string) {
  db()
    .prepare("INSERT INTO outbox(id,recipient,subject,body) VALUES(?,?,?,?)")
    .run(randomUUID(), recipient, subject, body);
}
