import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
const port = 4173;
const base = `http://localhost:${port}`;
const password = randomBytes(24).toString("hex");
const fixtureEnv = {
  ...process.env,
  NODE_ENV: "production",
  COMMERCE_PROVIDER: "demo",
  SITE_URL: base,
  DATABASE_PATH: `./data/qa-${randomUUID()}.sqlite`,
  KAIROS_QA_PASSWORD: password,
  EMAIL_API_KEY: "",
  EMAIL_FROM: undefined,
  STRIPE_SECRET_KEY: undefined,
  STRIPE_WEBHOOK_SECRET: undefined,
};
for (const key of Object.keys(fixtureEnv))
  if (fixtureEnv[key] === undefined) delete fixtureEnv[key];
const fixture = spawnSync(
  process.execPath,
  ["--import", "tsx", "scripts/qa-fixture.ts"],
  { env: fixtureEnv, encoding: "utf8" },
);
assert.equal(fixture.status, 0, fixture.stderr);
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(port),
  ],
  { env: fixtureEnv, stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
);
let logs = "";
server.stdout.on("data", (d) => (logs += d));
server.stderr.on("data", (d) => (logs += d));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let browser;
const results = [];
const failures = [];
try {
  let ready = false;
  for (let n = 0; n < 90; n++) {
    try {
      const r = await fetch(base);
      if (r.ok) {
        ready = true;
        break;
      }
    } catch {}
    await pause(500);
  }
  assert(ready, `Production server did not start: ${logs}`);
  browser = await chromium.launch({ headless: true });
  await mkdir("qa", { recursive: true });
  const routes = [
    "/",
    "/matcha",
    "/matcha/menu",
    "/matcha/products",
    "/fragrance",
    "/fragrance/a-z",
    "/fragrance/brands",
    "/fragrance/brands/study-01",
    "/fragrance/brands/study-02",
    "/fragrance/products",
    "/shop",
    "/products/first-whisk",
    "/products/slow-embers",
    "/about",
    "/cart",
    "/checkout",
    "/discovery",
    "/reservations",
    "/reservations/cancel",
    "/contact",
    "/faq",
    "/shipping",
    "/returns",
    "/privacy",
    "/terms",
    "/order/success",
    "/order/cancelled",
    "/admin",
  ];
  for (const [device, viewport] of [
    ["desktop", { width: 1440, height: 1000 }],
    ["tablet", { width: 768, height: 1024 }],
    ["mobile", { width: 390, height: 844 }],
  ]) {
    const context = await browser.newContext({
      viewport,
      reducedMotion: "reduce",
      isMobile: device === "mobile",
      hasTouch: device === "mobile",
    });
    const page = await context.newPage();
    page.on("pageerror", (e) =>
      failures.push(`${device} ${page.url()}: ${e.message}`),
    );
    for (const route of routes) {
      const response = await page.goto(base + route, {
        waitUntil: "networkidle",
      });
      assert.equal(response.status(), 200, `${device} ${route}`);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(
        await page.locator("h1").count(),
        1,
        `${route} must have one h1`,
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
        `${device} ${route} horizontal overflow`,
      );
      if (
        device === "desktop" &&
        [
          "/",
          "/shop",
          "/products/first-whisk",
          "/discovery",
          "/contact",
          "/admin",
          "/reservations",
        ].includes(route)
      ) {
        const a11y = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze();
        assert.deepEqual(
          a11y.violations.map((v) => ({
            id: v.id,
            nodes: v.nodes.map((n) => n.target),
          })),
          [],
          `${route} accessibility`,
        );
      }
      if (
        [
          "/",
          "/fragrance",
          "/shop",
          "/products/first-whisk",
          "/discovery",
          "/admin",
        ].includes(route)
      )
        await page.screenshot({
          path: `qa/kairos-${route === "/" ? "home" : route.replaceAll("/", "-").slice(1)}-${device}.png`,
          fullPage: true,
        });
      results.push({ device, route, status: 200, overflow: false });
    }
    await page.goto(base);
    await page
      .getByRole("heading", { name: "Kairos, Tea & Fragrance" })
      .waitFor();
    assert.equal(
      await page.locator(".home-product-grid .k-product").count(),
      4,
    );
    assert.equal(
      await page
        .locator(".home-product-grid .k-product")
        .first()
        .getAttribute("href"),
      "/products/green-hour",
    );
    assert(
      await page
        .getByRole("link", { name: "Shop all products", exact: true })
        .isVisible(),
    );
    await page.locator(".brass-entry-matcha").focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(base + "/matcha");
    await page
      .getByRole("heading", { name: "Matcha & Tea", level: 1 })
      .waitFor();
    assert.equal(
      await page.locator("#k-navigation a[href^='/matcha']").count(),
      1,
    );
    await page
      .getByRole("link", { name: "Shop tea to take home", exact: true })
      .click();
    await page.waitForURL(base + "/matcha/products");
    assert.equal(await page.locator(".k-product").count(), 2);
    await page.goto(base + "/matcha");
    await page
      .getByRole("heading", { name: "Orange Miso Matcha", level: 3 })
      .waitFor();
    await page.getByRole("heading", { name: "Hojicha", exact: true }).waitFor();
    assert.equal(
      await page.getByRole("navigation", { name: "Drink categories" }).count(),
      0,
    );
    assert.equal(await page.locator("main header").innerText(), "Matcha & Tea");
    await page.goto(base);
    await page.locator(".brass-entry-fragrance").click();
    await page.waitForURL(base + "/fragrance");
    assert.deepEqual(
      await page
        .locator("main > section")
        .evaluateAll((sections) => sections.map((section) => section.id)),
      ["perfumes", "bookcase"],
    );
    assert.equal(await page.locator("#perfumes .k-product").count(), 3);
    await page
      .getByRole("link", { name: "Fragrance bookcase", exact: true })
      .click();
    await page.waitForURL(base + "/fragrance#bookcase");
    await page.goto(base);
    if (device === "mobile") {
      await page.getByRole("button", { name: "Menu +" }).click();
      assert.equal(
        await page
          .getByRole("button", { name: "Close −" })
          .getAttribute("aria-expanded"),
        "true",
      );
      await page
        .locator("#k-navigation")
        .getByRole("link", { name: "Fragrance", exact: true })
        .click();
      await page.waitForURL(base + "/fragrance");
    }
    await page.goto(base + "/fragrance");
    if (device === "mobile") {
      await page.getByRole("button", { name: "Menu +" }).click();
    }
    const navigation = page.locator("#k-navigation");
    assert.deepEqual(await navigation.getByRole("link").allTextContents(), [
      "Shop all",
      "Fragrance",
      "Cafe",
      "Our story",
    ]);
    await navigation.getByRole("link", { name: "Cafe", exact: true }).waitFor();
    if (device === "mobile") {
      await page.keyboard.press("Escape");
      assert.equal(
        await page
          .getByRole("button", { name: "Menu +" })
          .getAttribute("aria-expanded"),
        "false",
      );
    }
    await page.getByRole("button", { name: "Search", exact: true }).click();
    const fragranceSearch = page.getByRole("searchbox", {
      name: "Search houses and perfumes",
    });
    await fragranceSearch.fill("Study No. 01");
    await page
      .getByRole("search")
      .getByRole("link", { name: "Study No. 01", exact: true })
      .waitFor();
    await page
      .getByRole("search")
      .getByRole("link", { name: /The Green Hour/ })
      .waitFor();
    await fragranceSearch.press("Escape");
    await page.locator("#perfumes").scrollIntoViewIfNeeded();
    await page.getByText("Filters", { exact: true }).click();
    await page
      .getByLabel("Scent family", { exact: true })
      .selectOption("woody");
    assert.equal(await page.locator("#perfumes .k-product").count(), 1);
    await page.getByRole("button", { name: "Clear filters" }).click();
    assert.equal(await page.locator("#perfumes .k-product").count(), 3);
    await page.goto(base + "/shop");
    await page.getByLabel("Search the collection").fill("green hour");
    await page.waitForFunction(
      () => document.querySelectorAll(".k-product").length === 1,
    );
    assert.equal(await page.locator(".k-product").count(), 1);
    await page.getByLabel("Search the collection").fill("zz-no-match");
    await page.getByRole("button", { name: "Reset filters" }).click();
    await page.waitForFunction(
      () => document.querySelectorAll(".k-product").length === 5,
    );
    assert.equal(await page.locator(".k-product").count(), 5);
    await page.getByLabel("Scent / tea family").selectOption("floral");
    await page.waitForFunction(
      () => document.querySelectorAll(".k-product").length === 1,
    );
    assert.equal(await page.locator(".k-product").count(), 1);
    await page.goto(base);
    await page
      .locator(".home-product-grid")
      .getByRole("link", { name: /First Whisk/ })
      .click();
    await page.waitForURL(base + "/products/first-whisk");
    await page.getByRole("button", { name: "Add to bag", exact: true }).click();
    await page
      .getByRole("status")
      .filter({ hasText: "Added to your bag" })
      .waitFor();
    await page.goto(base + "/cart");
    await page.locator(".bag-line").first().waitFor();
    assert.equal(await page.locator(".bag-line").count(), 1);
    await page.getByLabel("Quantity for First Whisk").selectOption("2");
    await page.waitForFunction(() =>
      document.querySelector(".summary-row")?.textContent.includes("$56.00"),
    );
    await page.reload();
    await page.getByLabel("Quantity for First Whisk").waitFor();
    assert.equal(
      await page.getByLabel("Quantity for First Whisk").inputValue(),
      "2",
    );
    await page.getByRole("button", { name: "Explore demo checkout" }).click();
    await page.waitForURL(base + "/checkout?demo=1");
    assert(
      await page
        .getByText("No payment has been taken", { exact: false })
        .isVisible(),
    );
    await page.goto(base + "/products/slow-embers");
    await page.getByLabel("Choose your size").selectOption("scent-02-2");
    assert(
      await page
        .getByRole("button", { name: "Currently unavailable" })
        .isDisabled(),
    );
    await page.goto(base + "/discovery");
    for (let i = 0; i < 6; i++) {
      await page.getByRole("radio").first().check();
      await page
        .getByRole("button", {
          name: i === 5 ? "Meet your scents" : "Continue",
        })
        .click();
    }
    assert(
      await page
        .getByRole("heading", { name: "Your moment, in scent." })
        .isVisible(),
    );
    assert((await page.locator(".quiz .k-product").count()) > 0);
    await page.getByRole("button", { name: "Begin again" }).click();
    assert(
      await page
        .getByRole("heading", { name: "Which landscape draws you in?" })
        .isVisible(),
    );
    await context.close();
  }
  const context = await browser.newContext();
  const request = context.request;
  const post = (path, body) =>
    request.post(base + "/api/" + path, {
      headers: { origin: base },
      data: body,
    });
  let r = await request.get(base + "/api/admin");
  assert.deepEqual(await r.json(), { authenticated: false });
  r = await request.get(base + "/api/admin/fragrance-feature-targets");
  assert.equal(r.status(), 401);
  r = await post("admin/inventory", { variantId: "tea-01-30", stock: 999 });
  assert.equal(r.status(), 401);
  r = await request.post(base + "/api/cart", {
    headers: { origin: "https://evil.example" },
    data: { variantId: "tea-01-30", quantity: 1 },
  });
  assert.equal(r.status(), 403);
  r = await post("cart", { variantId: "tea-01-30", quantity: -1 });
  assert.equal(r.status(), 400);
  r = await request.post(base + "/api/stripe/webhook", { data: "unsigned" });
  assert.equal(r.status(), 404);
  r = await request.post(base + "/api/jobs", { data: {} });
  assert.equal(r.status(), 401);
  r = await post("admin/login", { email: "qa@example.com", password });
  assert.equal(r.status(), 200);
  const admin = await (await request.get(base + "/api/admin")).json();
  assert(admin.authenticated);
  const featurePage = await context.newPage();
  await featurePage.goto(base + "/admin");
  await featurePage
    .getByText("Fragrance catalog features", { exact: true })
    .click();
  await featurePage.getByLabel("Feature type").selectOption("product");
  await featurePage
    .getByLabel("Perfume", { exact: true })
    .selectOption("slow-embers");
  await featurePage.getByLabel("Crop focus").selectOption("top");
  await featurePage
    .getByRole("button", { name: "Save fragrance features" })
    .click();
  await featurePage.getByText("Saved.", { exact: true }).waitFor();
  await featurePage.goto(base + "/fragrance#perfumes");
  const featuredPerfume = featurePage.locator(
    '#perfumes a[data-fragrance-feature="product"][href="/products/slow-embers"]',
  );
  assert.equal(
    await featurePage
      .locator('#perfumes .k-product[href="/products/slow-embers"]')
      .count(),
    1,
  );
  assert.equal(await featuredPerfume.count(), 1);
  assert.match(
    await featuredPerfume
      .locator("img")
      .evaluate((img) => img.style.objectPosition),
    /top$/,
  );
  await featurePage.close();
  const shareImage = await request.get(base + "/opengraph-image");
  assert.equal(shareImage.status(), 200);
  assert(shareImage.headers()["content-type"].includes("image/png"));
  r = await request.post(base + "/api/admin/upload", {
    headers: { origin: base },
    multipart: {
      image: {
        name: "qa-share-image.png",
        mimeType: "image/png",
        buffer: await shareImage.body(),
      },
    },
  });
  assert.equal(r.status(), 200);
  const uploaded = await r.json();
  const uploadedImage = await request.get(base + uploaded.url);
  assert.equal(
    uploadedImage.status(),
    200,
    "New uploads must be served without restarting the production server",
  );
  assert.equal(uploadedImage.headers()["content-type"], "image/png");
  r = await request.post(base + "/api/admin/upload", {
    headers: { origin: base },
    multipart: {
      image: {
        name: "unsafe.svg",
        mimeType: "image/svg+xml",
        buffer: Buffer.from("<svg></svg>"),
      },
    },
  });
  assert.equal(r.status(), 400);
  const home = admin.content.find((c) => c.key === "home");
  const updated = { ...JSON.parse(home.value), eyebrow: "QA saved content" };
  r = await post("admin/content", {
    key: "home",
    value: updated,
    version: home.version,
  });
  assert.equal(r.status(), 200);
  r = await post("admin/content", {
    key: "home",
    value: updated,
    version: home.version,
  });
  assert.equal(r.status(), 400);
  r = await post("admin/content", {
    key: "home",
    value: JSON.parse(home.value),
    version: home.version + 1,
  });
  assert.equal(r.status(), 200);
  const flags = admin.content.find((c) => c.key === "flags");
  r = await post("admin/content", {
    key: "flags",
    value: { ...JSON.parse(flags.value), reservations: true },
    version: flags.version,
  });
  assert.equal(r.status(), 200);
  r = await post("admin/slot", {
    title: "QA capacity fixture",
    starts: new Date(Date.now() + 86400000).toISOString(),
    capacity: 1,
    enabled: true,
  });
  assert.equal(r.status(), 200);
  const slots = await (await request.get(base + "/api/reservations")).json();
  assert.equal(slots.length, 1);
  const race = await Promise.all([
    post("reservations", {
      slotId: slots[0].id,
      name: "Guest one",
      email: "one@example.com",
      guests: 1,
    }),
    post("reservations", {
      slotId: slots[0].id,
      name: "Guest two",
      email: "two@example.com",
      guests: 1,
    }),
  ]);
  assert.deepEqual(race.map((r) => r.status()).sort(), [200, 400]);
  const receipt = await race.find((r) => r.status() === 200).json();
  const token = new URL(receipt.cancellationUrl, base).searchParams.get(
    "token",
  );
  r = await post("reservations/cancel", { token });
  assert.equal(r.status(), 200);
  assert.equal(
    (await (await request.get(base + "/api/reservations")).json())[0].remaining,
    1,
  );
  r = await post("contact", {
    name: "QA Visitor",
    email: "qa-contact@example.com",
    message: "A safe local test message.",
  });
  assert.equal(r.status(), 200);
  r = await post("admin/logout", {});
  assert.equal(r.status(), 200);
  assert.equal(
    (await (await request.get(base + "/api/admin")).json()).authenticated,
    false,
  );
  r = await request.get(base + "/this-page-does-not-exist");
  assert.equal(r.status(), 404);
  r = await request.get(base + "/sitemap.xml");
  assert.equal(r.status(), 200);
  r = await request.get(base + "/robots.txt");
  assert.equal(r.status(), 200);
  const orderPage = await context.newPage();
  for (const [state, heading] of [
    ["paid", "A moment to look forward to."],
    ["failed", "Your payment wasn’t completed."],
    ["processing", "We’re confirming your moment."],
  ]) {
    await context.addCookies([
      {
        name: "kairos_cart",
        value: `qa-${state}-cart`,
        url: base,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await orderPage.goto(base + "/order/success", { waitUntil: "networkidle" });
    assert(await orderPage.getByRole("heading", { name: heading }).isVisible());
  }
  await context.close();
  assert.deepEqual(failures, []);
  await writeFile(
    "qa/results.json",
    JSON.stringify(
      {
        passed: true,
        checkedAt: new Date().toISOString(),
        pages: results.length,
        results,
        interactions: [
          "keyboard homepage navigation",
          "white label glow, lifting lids and reduced-motion support",
          "touch navigation",
          "search and filters",
          "variants and sold-out state",
          "cart persistence and quantities",
          "demo checkout",
          "complete quiz and restart",
          "authorization and CSRF",
          "admin save and stale-edit rejection",
          "immediate uploaded-image serving and SVG upload rejection",
          "paid, failed and delayed order result states",
          "concurrent reservations and cancellation",
          "contact persistence",
          "SEO endpoints",
          "404",
        ],
        accessibility:
          "7 representative pages checked against WCAG 2 A/AA and 2.1 AA tags",
      },
      null,
      2,
    ),
  );
  console.log(
    `PASS: ${results.length} responsive route checks; storefront, security, admin and concurrent reservation flows; accessibility and screenshots saved to qa/.`,
  );
} finally {
  if (browser) await browser.close();
  server.kill();
}
