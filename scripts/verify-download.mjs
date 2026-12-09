import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, firefox } from "playwright";

const file = resolve(process.argv[2] ?? "dist/download/index.html");
const url = process.env.BUILD15_DOWNLOAD_TEST_URL || pathToFileURL(file).href;
const browser =
  process.env.BUILD15_BROWSER === "firefox"
    ? await firefox.launch()
    : await chromium.launch({
        executablePath:
          process.env.BUILD15_CHROMIUM ??
          (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
        args: ["--no-sandbox"],
      });

try {
  const context = await browser.newContext({ acceptDownloads: true });
  const external = [];
  await context.route(/^https?:\/\//, (route) => {
    if (
      route.request().isNavigationRequest() &&
      route.request().url().split("#")[0] === url
    )
      return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.__traced = false;
    function watch() {
      const point = document.querySelector("#ignition-point");
      if (point && Number(point.getAttribute("opacity")) > 0.5) {
        window.__traced = true;
      } else {
        requestAnimationFrame(watch);
      }
    }
    requestAnimationFrame(watch);
  });
  const waitForIntro = () =>
    page.waitForFunction(
      () => window.__traced && !document.documentElement.dataset.intro,
    );
  await page.goto(url);
  await waitForIntro();
  await page.reload();
  await waitForIntro();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${url}#contributor-card`);
  await page.getByLabel("Your name").fill("Chaitanya Abhijeet Kamble");
  await page.locator("#contributor-photo").setInputFiles({
    name: "test-photo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800"><rect width="640" height="800" fill="#147fbd"/><circle cx="390" cy="280" r="165" fill="#f76989"/></svg>',
    ),
  });
  await page.getByRole("slider", { name: "Photo zoom" }).fill("1.5");
  await page
    .getByRole("slider", { name: "Horizontal photo position" })
    .fill("45");

  for (const [format, height] of [
    ["Social post", 1440],
    ["Story", 1920],
  ]) {
    await page.getByRole("radio", { name: new RegExp(format) }).check();
    await page.getByRole("button", { name: "Create My Card" }).click();
    const link = page.getByRole("link", { name: "Download PNG" });
    await link.waitFor();

    const match = await link.evaluate(async (download) => {
      const preview = document.querySelector(".card-frame canvas");
      const image = await createImageBitmap(
        await (await fetch(download.href)).blob(),
      );
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0);
      const actual = context.getImageData(0, 0, image.width, image.height).data;
      const expected = preview
        .getContext("2d")
        .getImageData(0, 0, preview.width, preview.height).data;
      image.close();
      return (
        actual.length === expected.length &&
        actual.every((pixel, i) => pixel === expected[i])
      );
    });
    assert.ok(match, `${format} PNG differs from the live preview`);

    const downloading = page.waitForEvent("download");
    await link.click();
    const download = await downloading;
    const png = await readFile(await download.path());
    assert.equal(png.readUInt32BE(16), 1080);
    assert.equal(png.readUInt32BE(20), height);
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log(
    "Verified the bundled page with external assets blocked. The intro replayed on reload and both PNG downloads matched the live preview.",
  );
} finally {
  await browser.close();
}
