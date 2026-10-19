import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { once } from "node:events";
import { chromium } from "playwright";
import { startServer } from "./serve.mjs";
const server = startServer(4173);
await once(server, "listening");
const browser = await chromium.launch({ headless: true });
const results = [];
const failures = [];
await mkdir("qa", { recursive: true });
try {
  for (const [device, viewport] of [
    ["desktop", { width: 1440, height: 1000 }],
    ["mobile", { width: 390, height: 844 }],
    ["tablet", { width: 768, height: 1024 }],
  ]) {
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      isMobile: device === "mobile",
      hasTouch: device === "mobile",
    });
    const page = await context.newPage();
    page.on("pageerror", (error) =>
      failures.push(`${device}: ${error.message}`),
    );
    page.on("response", (response) => {
      if (response.status() >= 400)
        failures.push(`${device}: ${response.status()} ${response.url()}`);
    });
    for (const route of ["/", "/concept-one/", "/concept-two/"]) {
      const response = await page.goto(`http://127.0.0.1:4173${route}`, {
        waitUntil: "networkidle",
      });
      assert.equal(response.status(), 200);
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert.equal(
        overflow,
        false,
        `${device} ${route} overflows horizontally`,
      );
      for (const image of await page.locator("img").all()) {
        await image.scrollIntoViewIfNeeded();
        await image.evaluate((element) => element.decode());
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      const images = await page
        .locator("img")
        .evaluateAll((images) =>
          images.every((image) => image.complete && image.naturalWidth > 0),
        );
      assert.equal(
        images,
        true,
        `${device} ${route} contains an unloaded image`,
      );
      assert.equal(await page.locator("h1").count(), 1);
      const externalRequests = await page.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .filter((entry) => !entry.name.startsWith(location.origin))
          .map((entry) => entry.name),
      );
      assert.equal(
        externalRequests.length,
        0,
        "All visual assets must load locally",
      );
      const slug = route === "/" ? "selection" : route.split("/")[1];
      await page.screenshot({
        path: `qa/${slug}-${device}.png`,
        fullPage: true,
      });
      await page.screenshot({ path: `qa/${slug}-${device}-hero.png` });
      if (route !== "/") {
        const filters = page.getByRole("group", { name: "Filter collection" });
        await filters.getByRole("button", { name: /^Fragrance/ }).click();
        assert.equal(await page.locator(".product-card").count(), 2);
        await filters.getByRole("button", { name: /^Tea & ritual/ }).click();
        assert.equal(await page.locator(".product-card").count(), 1);
        await filters.getByRole("button", { name: /^All/ }).click();
        const trigger = page.getByRole("button", { name: "Explore Gyokuro" });
        await trigger.click();
        assert.equal(await page.getByRole("dialog").isVisible(), true);
        await page.keyboard.press("Escape");
        assert.equal(await page.getByRole("dialog").isVisible(), false);
        assert.equal(
          await trigger.evaluate(
            (element) => document.activeElement === element,
          ),
          true,
          "Dialog restores keyboard focus",
        );
        await page
          .getByRole("button", { name: "Explore Roasted Green Tea" })
          .click();
        await page
          .getByRole("button", { name: "Close product details" })
          .click();
        if (device === "mobile") {
          await page.evaluate(() => window.scrollTo(0, 0));
          const menu = page.locator(".menu-toggle");
          await menu.click();
          assert.equal(await menu.getAttribute("aria-expanded"), "true");
          await page
            .locator("#site-nav")
            .getByRole("link", { name: "Our philosophy" })
            .click();
          assert.equal(
            await page.locator(".menu-toggle").getAttribute("aria-expanded"),
            "false",
          );
        }
        const target = route.includes("one")
          ? "/concept-two/"
          : "/concept-one/";
        await page
          .locator(".concept-bar")
          .getByRole("link", { name: route.includes("one") ? /02/ : /01/ })
          .click();
        await page.waitForURL(
          (url) =>
            url.pathname.replace(/\/$/, "") === target.replace(/\/$/, ""),
        );
        await page.locator(".compare-link").click();
        await page.waitForURL("http://127.0.0.1:4173/");
      }
      results.push({
        device,
        route,
        images: "loaded",
        overflow: false,
        interactions:
          route === "/" ? "navigation" : "filters, dialog, concept switching",
      });
    }
    await context.close();
  }
  assert.deepEqual(failures, []);
  await writeFile(
    "qa/results.json",
    JSON.stringify(
      { passed: true, checkedAt: new Date().toISOString(), results },
      null,
      2,
    ),
  );
  console.log(
    `PASS: ${results.length} responsive page checks; filters, dialogs, mobile navigation, local assets, and concept switching verified.`,
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
