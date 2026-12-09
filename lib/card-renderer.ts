import { markBox, markSvg } from "./brand";
import { event } from "./event";
import assets from "./asset-paths.json" with { type: "json" };

export const cardFormats = {
  post: {
    label: "Social post",
    width: 1080,
    height: 1440,
    organizerY: 127,
    organizerWidth: 216,
    wordmarkY: 199,
    wordmarkWidth: 770,
    editionY: 391,
    portraitY: 651,
    radius: 216,
    contributorY: 945,
    nameTop: 984,
    nameBottom: 1198,
    footerY: 1297,
    borderInset: 35,
  },
  story: {
    label: "Story",
    width: 1080,
    height: 1920,
    organizerY: 166,
    organizerWidth: 236,
    wordmarkY: 250,
    wordmarkWidth: 800,
    editionY: 469,
    portraitY: 836,
    radius: 269,
    contributorY: 1208,
    nameTop: 1260,
    nameBottom: 1529,
    footerY: 1734,
    borderInset: 40,
  },
} as const;

export type CardFormat = keyof typeof cardFormats;
export type Crop = { x: number; y: number; zoom: number };
export type CardData = {
  format: CardFormat;
  name: string;
  photo: CanvasImageSource | null;
  crop: Crop;
};

const identityFont =
  "Space Grotesk Variable, Inter Variable, system-ui, sans-serif";
const metaFont = "IBM Plex Mono, monospace";

export function loadImage(url: string) {
  const image = new Image();
  image.src = url;
  return image.decode().then(() => image);
}

type CardAssets = {
  mark: HTMLImageElement;
  logo: HTMLImageElement;
  silk: HTMLImageElement;
};
let assetPromise: Promise<CardAssets> | undefined;

export function loadCardAssets() {
  if (assetPromise) return assetPromise;
  assetPromise = Promise.all([
    loadImage(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markSvg())}`,
    ),
    loadImage(event.organizer.logo),
    loadImage(assets.cardBackground),
    document.fonts.load("700 75px Space Grotesk Variable"),
    document.fonts.load("500 28px IBM Plex Mono"),
  ])
    .then(([mark, logo, silk]) => ({ mark, logo, silk }))
    .catch((error: unknown) => {
      assetPromise = undefined;
      throw error;
    });
  return assetPromise;
}

function sizeOf(source: CanvasImageSource): { width: number; height: number } {
  if (source instanceof HTMLImageElement)
    return { width: source.naturalWidth, height: source.naturalHeight };
  if (source instanceof HTMLVideoElement)
    return { width: source.videoWidth, height: source.videoHeight };
  if (source instanceof HTMLCanvasElement || source instanceof ImageBitmap)
    return { width: source.width, height: source.height };
  throw new Error("Unsupported image source");
}

export function drawCover(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  x: number,
  y: number,
  width: number,
  height: number,
  crop: Crop,
) {
  const original = sizeOf(source);
  const scale =
    Math.max(width / original.width, height / original.height) * crop.zoom;
  const sw = original.width * scale;
  const sh = original.height * scale;
  const left = x - ((sw - width) * (1 - crop.x / 100)) / 2;
  const top = y - ((sh - height) * (1 - crop.y / 100)) / 2;
  ctx.drawImage(source, left, top, sw, sh);
}

function centerText(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  font: string,
  color: string,
) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.fillText(text, 540, y);
}

type NameLine = { text: string; baseline: number };

function drawName(
  ctx: CanvasRenderingContext2D,
  rawName: string,
  top: number,
  bottom: number,
) {
  const name = rawName.trim().replace(/\s+/gu, " ") || "Your name";
  const maxWidth = 896;
  const preferredSize = 88;
  ctx.textAlign = "center";

  function measure(lines: string[], size: number) {
    ctx.font = `700 ${size}px ${identityFont}`;
    const metrics = lines.map((line) => ctx.measureText(line));
    const width = Math.max(
      ...metrics.map((metric) =>
        Math.max(
          metric.width,
          2 * metric.actualBoundingBoxLeft,
          2 * metric.actualBoundingBoxRight,
        ),
      ),
    );
    const gap = Math.max(11, size * 0.17);
    const height =
      metrics.reduce(
        (sum, metric) =>
          sum +
          metric.actualBoundingBoxAscent +
          metric.actualBoundingBoxDescent,
        0,
      ) +
      gap * (lines.length - 1);
    return { metrics, width, height, gap };
  }

  function fit(lines: string[]) {
    let low = 20;
    let high = preferredSize;
    while (low < high) {
      const size = Math.ceil((low + high) / 2);
      const { width, height } = measure(lines, size);
      if (width <= maxWidth && height <= bottom - top) low = size;
      else high = size - 1;
    }
    return { lines, size: low };
  }

  function balancedSplit(parts: string[], delimiter: string) {
    if (parts.length < 2) return [name];
    let best = [name];
    let bestWidth = Infinity;
    for (let i = 1; i < parts.length; i++) {
      const lines = [
        parts.slice(0, i).join(delimiter),
        parts.slice(i).join(delimiter),
      ];
      const { width } = measure(lines, preferredSize);
      if (width < bestWidth) {
        best = lines;
        bestWidth = width;
      }
    }
    return best;
  }

  let fitting = fit([name]);
  if (fitting.size < 72) {
    const wrapped = fit(balancedSplit(name.split(" "), " "));
    if (wrapped.size > fitting.size) fitting = wrapped;
  }
  if (fitting.size < 40) {
    const clusters =
      typeof Intl.Segmenter === "function"
        ? Array.from(
            new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
              name,
            ),
            ({ segment }) => segment,
          )
        : Array.from(name);
    const wrapped = fit(balancedSplit(clusters, ""));
    if (wrapped.size > fitting.size) fitting = wrapped;
  }

  const { metrics, height, gap } = measure(fitting.lines, fitting.size);
  let cursor = top + (bottom - top - height) / 2;
  const lines: NameLine[] = fitting.lines.map((text, index) => {
    const metric = metrics[index];
    const baseline = cursor + metric.actualBoundingBoxAscent;
    cursor = baseline + metric.actualBoundingBoxDescent + gap;
    return { text, baseline };
  });
  ctx.fillStyle = "#f0f6ff";
  lines.forEach(({ text, baseline }) =>
    ctx.fillText(text, 540, baseline, maxWidth),
  );
}

export function renderCard(
  canvas: HTMLCanvasElement,
  assets: CardAssets,
  data: CardData,
  reveal = 1,
) {
  const {
    width,
    height,
    organizerY,
    organizerWidth,
    wordmarkY,
    wordmarkWidth,
    editionY,
    portraitY,
    radius,
    contributorY,
    nameTop,
    nameBottom,
    footerY,
    borderInset,
  } = cardFormats[data.format];
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Card canvas unavailable");
  ctx.resetTransform();
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#050910";
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 0.87;
  drawCover(ctx, assets.silk, 0, 0, width, height, { x: -28, y: 0, zoom: 1 });
  ctx.globalAlpha = 1;
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, "#060912b8");
  shade.addColorStop(0.38, "#060a1214");
  shade.addColorStop(1, "#060a12cd");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);

  const border = ctx.createLinearGradient(0, 0, width, height);
  border.addColorStop(0, "#a5ceff");
  border.addColorStop(0.23, "#39587d");
  border.addColorStop(0.53, "#19314f");
  border.addColorStop(0.82, "#6c9ce0");
  border.addColorStop(1, "#243e5f");
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.strokeRect(
    borderInset,
    borderInset,
    width - borderInset * 2,
    height - borderInset * 2,
  );
  ctx.strokeStyle = "#294464";
  ctx.lineWidth = 1;
  const inner = borderInset + 15;
  ctx.strokeRect(inner, inner, width - inner * 2, height - inner * 2);

  const logoHeight =
    (organizerWidth * assets.logo.naturalHeight) / assets.logo.naturalWidth;
  ctx.drawImage(
    assets.logo,
    (width - organizerWidth) / 2,
    organizerY - logoHeight / 2,
    organizerWidth,
    logoHeight,
  );
  ctx.drawImage(
    assets.mark,
    (width - wordmarkWidth) / 2,
    wordmarkY,
    wordmarkWidth,
    (wordmarkWidth * markBox.height) / markBox.width,
  );
  centerText(
    ctx,
    event.edition.toUpperCase(),
    editionY,
    `500 32px ${metaFont}`,
    "#b2cdf6",
  );

  ctx.beginPath();
  ctx.arc(540, portraitY, radius + 22, 0, Math.PI * 2);
  ctx.strokeStyle = "#5e91d57a";
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 9]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(540, portraitY, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#101d31";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = Math.min(1, Math.max(0, (reveal - 0.18) / 0.36));
  if (data.photo) {
    drawCover(
      ctx,
      data.photo,
      540 - radius,
      portraitY - radius,
      radius * 2,
      radius * 2,
      data.crop,
    );
  } else {
    ctx.strokeStyle = "#72a0d777";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(540, portraitY - 63, 55, 0, Math.PI * 2);
    ctx.moveTo(425, portraitY + 115);
    ctx.quadraticCurveTo(425, portraitY + 37, 540, portraitY + 37);
    ctx.quadraticCurveTo(655, portraitY + 37, 655, portraitY + 115);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(540, portraitY, radius, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.globalAlpha = Math.min(1, Math.max(0, (reveal - 0.49) / 0.35));
  centerText(
    ctx,
    "I AM A CONTRIBUTOR.",
    contributorY,
    `500 33px ${metaFont}`,
    "#a8c9f4",
  );
  drawName(ctx, data.name, nameTop, nameBottom);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = "#6899d76b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, footerY - 52);
  ctx.lineTo(860, footerY - 52);
  ctx.stroke();
  centerText(
    ctx,
    event.dates.toUpperCase(),
    footerY,
    `500 31px ${metaFont}`,
    "#d2e4ff",
  );
  centerText(
    ctx,
    event.domain,
    footerY + 53,
    `500 26px ${metaFont}`,
    "#91b8f2",
  );
}

export function cardAsPng(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG export unavailable"));
    }, "image/png");
  });
}
