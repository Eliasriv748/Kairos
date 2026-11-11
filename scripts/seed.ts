import { db } from "../lib/db";
db();
console.log(
  "Migrations applied and demo content seeded. Existing content was preserved; no reservation dates or administrators were created.",
);
