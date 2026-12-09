import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { event } from "../lib/event.ts";

const url = process.env.BUILD15_TEST_URL || "http://localhost:3000";
const screenshots =
  process.env.BUILD15_SCREENSHOTS || join(tmpdir(), "build15-browser");
await mkdir(screenshots, { recursive: true });
const executablePath =
  process.env.BUILD15_CHROMIUM ||
  (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
const browser = await chromium.launch({
  executablePath,
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-fake-device-for-media-stream",
  ],
});
const errors = [];
function monitor(page) {
  page.on("pageerror", (error) => errors.push(error.message));
}

async function verifyMark(page, place) {
  await page.waitForFunction(
    (target) => {
      const mark = document
        .querySelector(".shared-mark")
        .getBoundingClientRect();
      const slot = document.querySelector(target).getBoundingClientRect();
      return ["x", "y", "width", "height"].every(
        (key) => Math.abs(mark[key] - slot[key]) < 1.4,
      );
    },
    place,
    { timeout: 5000 },
  );
}

async function scrollTo(page, position) {
  await page.evaluate(
    (top) => window.scrollTo({ top, behavior: "instant" }),
    position,
  );
}

async function verifyAnchor(page, section) {
  await page.waitForFunction((id) => {
    const target = document.getElementById(id);
    const heading = target.querySelector("h2");
    const label = target.querySelector(".section-label");
    const headerBottom = document
      .querySelector(".site-header")
      .getBoundingClientRect().bottom;
    const labelTop = label.getBoundingClientRect().top;
    const headingTop = heading.getBoundingClientRect().top;
    return (
      labelTop >= headerBottom + 15 &&
      labelTop <= headerBottom + 46 &&
      headingTop >= headerBottom + 15 &&
      headingTop < innerHeight * 0.82
    );
  }, section);
}

async function journalAt(page, progress, index) {
  const top = await page.locator(".journal-track").evaluate((region, step) => {
    const panel = region.querySelector(".journal");
    const start =
      scrollY +
      region.getBoundingClientRect().top -
      parseFloat(getComputedStyle(panel).top);
    return start + (step * (region.clientHeight - panel.offsetHeight)) / 3.45;
  }, progress);
  await scrollTo(page, top);
  await page.waitForFunction(
    (target) =>
      document.querySelector(".journal-entry[data-current='true']").id ===
      `journal-entry-${target}`,
    index,
  );
  assert.equal(
    await page.getByRole("tab", { selected: true }).innerText(),
    `0${index + 1}`,
  );
  assert.equal(
    await page
      .getByRole("tabpanel")
      .locator(".journal-meta span")
      .last()
      .innerText(),
    index < 2 ? "WEEK 01" : "WEEK 02",
  );
}

try {
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await desktop.newPage();
  monitor(page);
  await page.addInitScript(() => {
    window.__introFrames = [];
    const sample = () => {
      const point = document.querySelector("#ignition-point");
      const invitation = document.querySelector(".intro-veil p");
      if (document.documentElement?.dataset.intro && point && invitation) {
        window.__introFrames.push({
          point: point.getAttribute("transform"),
          light: Number(point.getAttribute("opacity")),
          slash: Number(
            getComputedStyle(document.querySelector(".mark-slash")).opacity,
          ),
          silver: Number(
            getComputedStyle(document.querySelector(".mark-silver")).opacity,
          ),
          blue: Number(
            getComputedStyle(document.querySelector(".mark-blue")).opacity,
          ),
          invitation: Number(getComputedStyle(invitation).opacity),
          hero: Number(
            getComputedStyle(document.querySelector(".hero-art")).opacity,
          ),
          navigation: Number(
            getComputedStyle(document.querySelector(".site-header")).opacity,
          ),
          width: document.querySelector(".shared-mark").getBoundingClientRect()
            .width,
          phase: document.documentElement.dataset.intro,
        });
      }
      if (performance.now() < 9500) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  const waitForIntro = () =>
    page.waitForFunction(
      () =>
        window.__introFrames.some((frame) => frame.phase === "running") &&
        !document.documentElement.dataset.intro,
    );
  await page.goto(url, { waitUntil: "commit" });
  await waitForIntro();
  const intro = await page.evaluate(() => window.__introFrames);
  const traced = intro.filter((frame) => frame.light > 0.5 && frame.point);
  assert.ok(
    traced.length > 10 && new Set(traced.map((frame) => frame.point)).size > 8,
  );
  assert.equal(traced[0].slash, 0);
  assert.equal(
    traced.at(-1).point,
    traced[0].point,
    "The luminous point should return to its starting position.",
  );
  assert.ok(intro.some((frame) => frame.silver > 0.3 && frame.blue === 0));
  assert.ok(intro.some((frame) => frame.silver === 1 && frame.blue > 0.3));
  assert.ok(traced.every((frame) => frame.slash === 0));
  assert.ok(
    intro.some(
      (frame) =>
        frame.invitation > 0.7 && frame.blue === 1 && frame.navigation === 0,
    ),
  );
  assert.ok(
    intro.some(
      (frame) => frame.hero > 0.15 && frame.width > 540 && frame.width < 765,
    ),
  );
  assert.ok(
    intro.some(
      (frame) => frame.navigation > 0.5 && frame.hero > frame.navigation,
    ),
  );
  await verifyMark(page, ".mark-slot");
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForIntro();
  assert.ok(
    await page.evaluate(() =>
      window.__introFrames.some((frame) => frame.light > 0.5),
    ),
  );
  await verifyMark(page, ".mark-slot");
  await page.screenshot({ path: join(screenshots, "hero-desktop.png") });
  await page.goto(url + "/?visit=anchor#about", {
    waitUntil: "domcontentloaded",
  });
  await waitForIntro();
  await verifyAnchor(page, "about");

  for (const position of [316, 195, 440]) {
    await scrollTo(page, position);
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    const mark = await page.locator(".shared-mark").boundingBox();
    assert.ok(mark.width > 125 && mark.width < 775);
  }
  await scrollTo(page, 1170);
  await verifyMark(page, ".nav-mark-slot");
  assert.equal(await page.locator(".shared-mark").count(), 1);
  assert.equal(
    await page
      .locator(".shared-mark")
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a),
    1,
  );
  assert.equal(
    await page
      .locator(".nav-organizer")
      .evaluate((el) => getComputedStyle(el).opacity),
    "0",
  );
  await page.setViewportSize({ width: 1024, height: 770 });
  await verifyMark(page, ".nav-mark-slot");
  await page.setViewportSize({ width: 1440, height: 900 });
  await verifyMark(page, ".nav-mark-slot");
  await scrollTo(page, 0);
  await verifyMark(page, ".mark-slot");
  await page
    .locator(".nav-desktop")
    .getByRole("link", { name: "Challenge" })
    .click();
  await page.waitForURL((location) => location.hash === "#challenge");
  await verifyAnchor(page, "challenge");
  await verifyMark(page, ".nav-mark-slot");
  console.log(
    "Passed first and repeat visits, ignition, staged lettering, anchor, reverse scrolling and resize alignment.",
  );

  await page
    .locator(".nav-desktop")
    .getByRole("link", { name: "About" })
    .click();
  await verifyAnchor(page, "about");
  await page.screenshot({ path: join(screenshots, "about-desktop.png") });
  for (const index of [0, 1, 2, 3, 2, 1, 0, 3, 0])
    await journalAt(page, index, index);
  // Cross into each successive entry at fractional scroll progress, then
  // verify button, tab, arrow-key and scroll state stay in agreement.
  await journalAt(page, 0.76, 1);
  await journalAt(page, 2, 2);
  await page.screenshot({ path: join(screenshots, "journal-desktop.png") });
  await journalAt(page, 0, 0);
  const next = page.getByRole("button", { name: "Next checkpoint" });
  await next.click();
  assert.equal(
    await page.getByRole("tab", { selected: true }).innerText(),
    "02",
  );
  await page.getByRole("tab", { name: "The Problem" }).focus();
  await page.keyboard.press("End");
  assert.equal(
    await page.getByRole("tabpanel").locator("h4").innerText(),
    "The Build",
  );
  assert.equal(await next.isDisabled(), true);
  await page.keyboard.press("Home");
  assert.equal(
    await page.getByRole("tabpanel").locator("h4").innerText(),
    "The Idea",
  );
  await page.getByRole("button", { name: "AI Models" }).click();
  assert.equal(
    await page
      .getByRole("button", { name: "AI Models" })
      .getAttribute("aria-pressed"),
    "true",
  );
  assert.ok(
    await page
      .getByText("Choose the models that fit your solution.")
      .isVisible(),
  );
  await page
    .locator(".nav-desktop")
    .getByRole("link", { name: "Timeline" })
    .click();
  await verifyAnchor(page, "timeline");
  const dates = ["13", "13–28", "28", "29–30"];
  const counter = page.locator(".timeline-counter");
  const counterHeight = (await counter.boundingBox()).height;
  for (const index of [0, 1, 2, 3, 2, 1, 0]) {
    const top = await page
      .locator(".timeline-list li")
      .nth(index)
      .evaluate((row) => {
        const pin = parseFloat(
          getComputedStyle(document.querySelector(".timeline-stick")).top,
        );
        return (
          scrollY +
          row.getBoundingClientRect().top -
          Math.min(innerHeight * 0.44, pin + 70) +
          8
        );
      });
    await scrollTo(page, top);
    await page.waitForFunction(
      (date) =>
        document.querySelector(".timeline-digits[data-position='current']")
          .textContent === date,
      dates[index],
    );
    assert.ok(
      await page
        .locator(".timeline-list li")
        .nth(index)
        .evaluate((el) => el.dataset.active === "true"),
    );
    assert.equal((await counter.boundingBox()).height, counterHeight);
    const fit = await counter.evaluate((element) => {
      const date = element.querySelector("[data-position='current']");
      return date.scrollWidth < element.clientWidth;
    });
    assert.ok(fit, `Date must fit its column: ${dates[index]}`);
    if (index === 3)
      await page.screenshot({
        path: join(screenshots, "timeline-desktop.png"),
        animations: "disabled",
      });
  }
  for (const [label, id] of [
    ["Rewards", "rewards"],
    ["Contributor Card", "contributor-card"],
  ]) {
    await page
      .locator(".nav-desktop")
      .getByRole("link", { name: label })
      .click();
    await verifyAnchor(page, id);
  }
  await page.locator(".faq-list summary").first().click();
  assert.equal(await page.locator(".faq-list details[open]").count(), 1);
  await page.locator(".faq-list summary").nth(1).click();
  assert.equal(await page.locator(".faq-list details[open]").count(), 1);
  assert.equal(await page.locator(".featured-slot").count(), 15);
  const rewardsPage = await desktop.newPage();
  monitor(rewardsPage);
  await rewardsPage.goto(url + "/#rewards");
  await rewardsPage.locator(".board-stage").scrollIntoViewIfNeeded();
  await rewardsPage.waitForFunction(
    () =>
      document.querySelector(".board-stage")?.dataset.phase === "constructing",
  );
  await rewardsPage.waitForFunction(
    () => document.querySelector(".board-stage")?.dataset.phase === "merging",
  );
  await rewardsPage.waitForFunction(() => {
    const value = parseFloat(
      getComputedStyle(
        document.querySelector(".board-object"),
      ).getPropertyValue("--scan"),
    );
    return value > 15 && value < 90;
  });
  await rewardsPage.screenshot({
    path: join(screenshots, "rewards-scanning.png"),
  });
  await rewardsPage.waitForFunction(
    () => document.querySelector(".board-stage")?.dataset.phase === "complete",
  );
  await rewardsPage.waitForFunction(
    () => document.querySelector(".book-stage")?.dataset.animate === "true",
  );
  await rewardsPage.waitForFunction(
    () =>
      document.querySelector(".board-image").complete &&
      document.querySelector(".book-front img").complete,
  );
  await rewardsPage.screenshot({
    path: join(screenshots, "rewards-desktop.png"),
  });
  await rewardsPage.close();
  console.log(
    "Passed journal controls, keyboard navigation, ecosystem, roadmap, FAQ, recognition slots and WebGL construction/scanning.",
  );

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    acceptDownloads: true,
  });
  await mobile.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: ({ files }) => files.length === 1 && files[0].type === "image/png",
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async ({ files }) => {
        window.__sharedCard = files[0].name;
      },
    });
  });
  const phone = await mobile.newPage();
  monitor(phone);
  await phone.goto(url, { waitUntil: "networkidle" });
  assert.equal(await phone.locator("html").getAttribute("data-intro"), null);
  await verifyMark(phone, ".mark-slot");
  await phone.screenshot({ path: join(screenshots, "hero-mobile.png") });
  for (const width of [360, 390, 430, 768, 1024, 1440, 1920]) {
    const layout = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    monitor(layout);
    await layout.goto(url, { waitUntil: "load" });
    await layout.evaluate(() => document.fonts.ready);
    const dimensions = await layout.evaluate(() => {
      const horizontalOverflow =
        document.documentElement.scrollWidth > window.innerWidth;
      const textClips = [
        ...document.querySelectorAll(
          "h1,h2,h3,h4,.hero-actions,.journal-controls,.attribute-band",
        ),
      ]
        .filter((el) => {
          const rect = el.getBoundingClientRect();
          return (
            rect.width > 0 &&
            (rect.right > window.innerWidth + 0.5 ||
              rect.left < -0.5 ||
              el.scrollWidth > el.clientWidth + 4)
          );
        })
        .map((el) => el.textContent);
      return { horizontalOverflow, textClips };
    });
    assert.equal(
      dimensions.horizontalOverflow,
      false,
      `Horizontal overflow at ${width}px`,
    );
    assert.deepEqual(dimensions.textClips, [], `Clipped text at ${width}px`);
    await layout.close();
  }
  await phone.getByRole("button", { name: "Open menu" }).click();
  assert.equal(
    await phone
      .getByRole("navigation", { name: "Mobile navigation" })
      .isVisible(),
    true,
  );
  await phone.keyboard.press("Escape");
  assert.equal(
    await phone
      .getByRole("navigation", { name: "Mobile navigation" })
      .isVisible(),
    false,
  );
  await phone.getByRole("button", { name: "Open menu" }).click();
  await phone
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Timeline" })
    .click();
  await phone.waitForURL("**/#timeline");
  await verifyAnchor(phone, "timeline");
  assert.equal(
    await phone
      .getByRole("navigation", { name: "Mobile navigation" })
      .isVisible(),
    false,
  );
  await verifyMark(phone, ".nav-mark-slot");
  for (const index of [0, 1, 2, 3, 2, 1, 0])
    await journalAt(phone, index, index);
  const deck = phone.locator(".journal-deck");
  const rect = await deck.boundingBox();
  const cdp = await mobile.newCDPSession(phone);
  const x = rect.x + rect.width * 0.79;
  const y = rect.y + rect.height * 0.55;
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  for (const offset of [18, 39, 64, 90, 120]) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x - offset, y }],
    });
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert.equal(
    await phone.getByRole("tab", { selected: true }).innerText(),
    "02",
  );
  await phone.locator(".board-stage").scrollIntoViewIfNeeded();
  assert.equal(
    await phone.locator(".board-stage").getAttribute("data-phase"),
    "idle",
  );
  assert.equal(
    await phone
      .locator(".book-front")
      .evaluate((el) => getComputedStyle(el).transform),
    "none",
  );
  console.log(
    "Passed seven viewport widths, mobile menu, swipe and reduced-motion alternatives.",
  );

  const fixture = (width, height) => ({
    name: "test-portrait.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#83defb"/><circle cx="${width * 0.3}" cy="${height * 0.4}" r="${Math.min(width, height) * 0.3}" fill="#eb4160"/></svg>`,
    ),
  });
  await phone.locator("#contributor-card").scrollIntoViewIfNeeded();
  await phone.waitForFunction(
    () => document.querySelector(".card-frame canvas").dataset.ready === "true",
  );
  await phone.evaluate(() => {
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (
      text,
      x,
      y,
      ...rest
    ) {
      if (this.canvas.matches(".card-frame canvas")) {
        const metrics = this.measureText(text);
        if (text === "I AM A CONTRIBUTOR.")
          window.__cardText = {
            labelBottom: y + metrics.actualBoundingBoxDescent,
            lines: [],
          };
        if (this.fillStyle === "#f0f6ff" && window.__cardText) {
          window.__cardText.lines.push({
            text,
            top: y - metrics.actualBoundingBoxAscent,
            bottom: y + metrics.actualBoundingBoxDescent,
            left: x - metrics.actualBoundingBoxLeft,
            right: x + metrics.actualBoundingBoxRight,
          });
        }
      }
      return fillText.call(this, text, x, y, ...rest);
    };
  });
  for (const name of [
    "Ada",
    "Alexandria Mira van der Merwe Hernández Srinivasan",
    "Chaitanya Abhijeet Kamble",
  ]) {
    await phone.getByLabel("Your name").fill(name);
    await phone.waitForFunction(
      (expected) =>
        window.__cardText?.lines.map((line) => line.text).join(" ") ===
        expected,
      name,
    );
    const ink = await phone.evaluate(() => window.__cardText);
    assert.ok(ink.lines.length <= 2 && ink.lines[0].top > ink.labelBottom + 24);
    assert.ok(ink.lines.every((line) => line.left >= 85 && line.right <= 995));
  }
  await phone.locator("#contributor-photo").setInputFiles(fixture(1000, 340));
  await phone.getByRole("slider", { name: "Photo zoom" }).waitFor();
  const portraitPixels = () => {
    const ctx = document.querySelector(".card-frame canvas").getContext("2d");
    return Array.from({ length: 9 }, (_, index) =>
      ctx.getImageData(340 + index * 50, 651, 1, 1).data.join(","),
    ).join("|");
  };
  await phone.waitForFunction(
    () =>
      document
        .querySelector(".card-frame canvas")
        .getContext("2d")
        .getImageData(540, 651, 1, 1).data[2] === 251,
  );
  const originalCrop = await phone.evaluate(portraitPixels);
  await phone.getByRole("slider", { name: "Photo zoom" }).fill("2");
  await phone
    .getByRole("slider", { name: "Horizontal photo position" })
    .fill("82");
  const shiftedCrop = await phone.evaluate(portraitPixels);
  assert.notEqual(shiftedCrop, originalCrop);

  for (const [label, key, height] of [
    ["Social post", "post", 1440],
    ["Story", "story", 1920],
  ]) {
    if (key === "story")
      await phone
        .locator("#contributor-photo")
        .setInputFiles(fixture(345, 1111));
    await phone.getByRole("radio", { name: new RegExp(label) }).check();
    await phone.getByRole("button", { name: "Create My Card" }).click();
    const downloadLink = phone.getByRole("link", { name: "Download PNG" });
    await downloadLink.waitFor();
    const checkPixels = await downloadLink.evaluate(async (link) => {
      const blob = await (await fetch(link.href)).blob();
      const image = await createImageBitmap(blob);
      const decoded = document.createElement("canvas");
      const live = document.querySelector(".card-frame canvas");
      decoded.width = image.width;
      decoded.height = image.height;
      const ctx = decoded.getContext("2d");
      ctx.drawImage(image, 0, 0);
      const data = ctx.getImageData(0, 0, decoded.width, decoded.height).data;
      const preview = live
        .getContext("2d")
        .getImageData(0, 0, live.width, live.height).data;
      return {
        width: decoded.width,
        height: decoded.height,
        matches:
          data.length === preview.length &&
          data.every((pixel, index) => pixel === preview[index]),
      };
    });
    assert.deepEqual(checkPixels, { width: 1080, height, matches: true });
    const downloadPending = phone.waitForEvent("download");
    await downloadLink.click();
    const download = await downloadPending;
    assert.equal(
      download.suggestedFilename(),
      `build15-contributor-${key}.png`,
    );
    const png = await readFile(await download.path());
    await download.saveAs(join(screenshots, `contributor-${key}.png`));
    const ink = await phone.evaluate(() => window.__cardText);
    assert.equal(
      ink.lines.map((line) => line.text).join(" "),
      "Chaitanya Abhijeet Kamble",
    );
    assert.ok(ink.lines[0].top > ink.labelBottom + 24);
    assert.ok(ink.lines.at(-1).bottom < (height === 1440 ? 1200 : 1530));
    assert.equal(png.readUInt32BE(16), 1080);
    assert.equal(png.readUInt32BE(20), height);
  }
  await phone.getByRole("button", { name: "Share card" }).click();
  assert.equal(
    await phone.evaluate(() => window.__sharedCard),
    "build15-contributor-story.png",
  );
  await phone
    .locator(".studio-panel")
    .screenshot({ path: join(screenshots, "studio-mobile.png") });
  console.log(
    "Passed long name, landscape and portrait sources, crop, zoom, native share and pixel-identical PNGs at both resolutions.",
  );

  await mobile.grantPermissions(["camera"]);
  await phone.evaluate(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      const stream = await original(constraints);
      window.__testCameraTrack = stream.getVideoTracks()[0];
      return stream;
    };
  });
  await phone.getByRole("button", { name: "Use camera" }).click();
  await phone.waitForFunction(
    () => document.querySelector(".camera-dialog video").videoWidth > 0,
  );
  await phone.getByRole("button", { name: "Capture photo" }).click();
  assert.equal(
    await phone.evaluate(() => window.__testCameraTrack.readyState),
    "ended",
  );
  await phone.getByRole("button", { name: "Use camera" }).click();
  await phone.waitForFunction(
    () => window.__testCameraTrack.readyState === "live",
  );
  await phone.getByRole("button", { name: "Cancel", exact: true }).click();
  assert.equal(
    await phone.evaluate(() => window.__testCameraTrack.readyState),
    "ended",
  );
  await phone.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Permission denied", "NotAllowedError");
    };
  });
  await phone.getByRole("button", { name: "Use camera" }).click();
  await phone
    .getByRole("status")
    .filter({ hasText: "The camera could not open." })
    .waitFor();
  assert.equal(await phone.getByRole("dialog").count(), 0);
  assert.equal(
    await phone.getByRole("button", { name: "Replace photo" }).isVisible(),
    true,
  );

  const access = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  assert.deepEqual(
    access.violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map((node) => node.target),
    })),
    [],
  );
  const noJs = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  await noJs.goto(url);
  assert.ok(
    await noJs.getByRole("heading", { name: /Agentic AI Edition/ }).isVisible(),
  );
  assert.ok(
    await noJs
      .locator(".journal-no-script li")
      .filter({ hasText: "What challenges did you encounter?" })
      .isVisible(),
  );
  assert.ok(await noJs.locator(".board-image").isVisible());
  await noJs.locator(".nav-no-script summary").click();
  assert.ok(
    await noJs
      .locator(".nav-no-script")
      .getByRole("link", { name: "Timeline" })
      .isVisible(),
  );
  await noJs.close();
  console.log(
    "Passed camera capture, camera cancellation, permission denial, accessibility scan and essential no-script content.",
  );

  for (const [section, name] of [
    [".nav-actions", "Register Now"],
    [".hero", "Register Now"],
    [".closing", "Begin your build"],
  ]) {
    const cta = page.locator(section).getByRole(
      event.registration ? "link" : "button",
      { name: new RegExp(name) },
    );
    if (event.registration) {
      assert.equal(await cta.getAttribute("href"), event.registration);
    } else {
      assert.ok(await cta.isDisabled());
    }
  }
  for (const [configured, expected] of [
    [
      "https://www.commudle.com/communities/test-fixture/events/test-fixture",
      "https://www.commudle.com/communities/test-fixture/events/test-fixture",
    ],
    [
      "https://www.commudle.com/communities/test-fixture/hackathons/test-fixture",
      "https://www.commudle.com/communities/test-fixture/hackathons/test-fixture",
    ],
    ["", ""],
    ["https://www.commudle.com/", ""],
    ["https://www.commudle.com.example/events/test-fixture", ""],
    ["http://www.commudle.com/events/test-fixture", ""],
  ]) {
    const result = spawnSync(
      process.execPath,
      [
        "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
        "--input-type=module",
        "-e",
        "import { event } from './lib/event.ts'; process.stdout.write(event.registration || '')",
      ],
      {
        env: {
          ...process.env,
          NEXT_PUBLIC_COMMUDLE_REGISTRATION_URL: configured,
        },
        encoding: "utf8",
      },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, expected);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Passed registration destinations and configuration. No browser runtime errors.",
  );
  console.log(`Screenshots saved to ${screenshots}`);
} finally {
  await browser.close();
}
