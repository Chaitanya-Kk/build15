import { createRequire } from "node:module";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const path = (...parts) => join(root, ...parts);
const assetPaths = JSON.parse(
  await readFile(path("lib/asset-paths.json"), "utf8"),
);
const embedded = Object.fromEntries(
  await Promise.all(
    Object.entries(assetPaths).map(async ([name, url]) => [
      name,
      `data:image/webp;base64,${(await readFile(path("public", url.slice(1)))).toString("base64")}`,
    ]),
  ),
);

const standaloneAssets = {
  name: "build15-standalone-assets",
  setup(builder) {
    builder.onLoad({ filter: /[\\/]lib[\\/]asset-paths\.json$/ }, () => ({
      contents: JSON.stringify(embedded),
      loader: "json",
    }));
    builder.onResolve({ filter: /^\/assets\// }, ({ path: url }) => ({
      path: path("public", url.slice(1)),
    }));
  },
};

const options = {
  absWorkingDir: path(),
  bundle: true,
  jsx: "automatic",
  alias: { "next/image": path("scripts/download/image.tsx") },
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_COMMUDLE_REGISTRATION_URL":
      JSON.stringify(process.env.NEXT_PUBLIC_COMMUDLE_REGISTRATION_URL) ??
      "undefined",
  },
  plugins: [standaloneAssets],
};

const escapeHtml = (text) =>
  text.replace(
    /[&<>"]/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
      })[char],
  );
const script = (source) => source.replace(/<\/script/gi, "<\\/script");

const temporary = await mkdtemp(path(".download-"));
const output = path("dist/download");
try {
  const renderer = join(temporary, "render.cjs");
  const [client] = await Promise.all([
    build({
      ...options,
      entryPoints: ["scripts/download/client.tsx"],
      platform: "browser",
      target: "es2020",
      format: "iife",
      outfile: join(temporary, "client.js"),
      loader: { ".woff2": "dataurl", ".woff": "dataurl", ".webp": "dataurl" },
      minify: true,
      legalComments: "inline",
      write: false,
    }),
    build({
      ...options,
      entryPoints: ["scripts/download/render.tsx"],
      platform: "node",
      packages: "external",
      format: "cjs",
      outfile: renderer,
    }),
  ]);
  const { event, introBootstrap, renderHome } = createRequire(import.meta.url)(
    renderer,
  );
  const javascript = client.outputFiles.find((file) =>
    file.path.endsWith(".js"),
  ).text;
  const css = client.outputFiles.find((file) =>
    file.path.endsWith(".css"),
  ).text;
  const icon = (await readFile(path("app/icon.svg"))).toString("base64");
  const licenses = await Promise.all(
    [
      "@fontsource-variable/inter",
      "@fontsource-variable/space-grotesk",
      "@fontsource/ibm-plex-mono",
    ].map((font) => readFile(path("node_modules", font, "LICENSE"), "utf8")),
  );
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#080b12" />
  <meta name="description" content="${escapeHtml(event.description)}" />
  <title>${escapeHtml(event.title)}</title>
  <link rel="icon" href="data:image/svg+xml;base64,${icon}" />
  <style>${css}</style>
  <script>${script(introBootstrap)}</script>
</head>
<body>
  <div id="build15">${renderHome()}</div>
  <script>${script(javascript)}</script>
  <!-- Bundled font licenses\n${licenses.join("\n\n").replaceAll("--", "—")}\n  -->
</body>
</html>\n`;
  await mkdir(output, { recursive: true });
  await writeFile(join(output, "index.html"), html);
  console.log(
    `Wrote ${join(output, "index.html")} (${Buffer.byteLength(html).toLocaleString()} bytes)`,
  );
} finally {
  await rm(temporary, { force: true, recursive: true });
}
