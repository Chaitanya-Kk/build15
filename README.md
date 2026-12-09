# BUILD/15

Standalone Next.js website for AIDN’s inaugural Agentic AI edition. The site is statically prerendered. The loader, scroll-linked identity, interactive sections, reward showcases and Contributor Card run in the browser.

## Local development

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
```

The site runs at `http://localhost:3000`. The signature introduction plays on each visit and reload, with an immediate view for reduced-motion users. Copy `.env.example` to `.env.local` to configure a registration URL override.

```sh
npm run lint
npm run typecheck
npm run build
npm run start
```

Run `npm run test:browser` against the running site. The test suite uses system Chromium when available or Playwright’s bundled browser. Set `BUILD15_CHROMIUM` to use another Chromium executable, `BUILD15_TEST_URL` for a different base URL and `BUILD15_SCREENSHOTS` for a different screenshot directory. If Chromium is missing, run `npx playwright install chromium`. Run the browser tests with the same registration override, if any, that was used to build the site.

## Downloadable website and GitHub Pages

The release ZIP contains a ready-to-open `index.html` at its root and the editable Next.js project in `source/`. Extract the ZIP and open `index.html` in a browser. The downloaded page includes the site, fonts, artwork, and the Contributor Card renderer. Photo upload, cropping, and PNG export work offline. Camera access and native sharing depend on browser permissions and support.

To rebuild the portable page from the source folder, run `npm ci` and `npm run build:download`. The result is `dist/download/index.html`. The build uses the configured BUILD/15 registration URL and accepts a `NEXT_PUBLIC_COMMUDLE_REGISTRATION_URL` environment override. To publish that copy on GitHub Pages, place `index.html` at the root of the new repository and select its publishing branch under **Settings → Pages**. The same file works under a repository subpath.

Run `npm run test:download` to test the built HTML directly from disk. To test a copy you extracted elsewhere, append the path to `index.html` after `--`.

## Configuration

- Edit event details, official links, rewards, upcoming editions, milestones and Featured 15 entries in [lib/event.ts](lib/event.ts). Set `winner` and replace individual `featuredBuilders` entries once the results are confirmed.
- Edit checkpoints and expandable FAQ content in [lib/content.ts](lib/content.ts).
- Every registration CTA opens the official BUILD/15 hackathon on Commudle. To use a different Commudle event or hackathon URL, set `NEXT_PUBLIC_COMMUDLE_REGISTRATION_URL` and rebuild. An explicitly empty or invalid override displays the unavailable state.
- [lib/brand.ts](lib/brand.ts) defines the shared metallic wordmark. [lib/card-renderer.ts](lib/card-renderer.ts) draws the live preview and both PNG layouts using the same renderer.
- [app/globals.css](app/globals.css) contains the design tokens, responsive typography and section styles. [components/opening.tsx](components/opening.tsx) controls the intro and the wordmark’s scroll position.

## Assets and outstanding inputs

| Asset or input | Status and source |
| --- | --- |
| BUILD/15 event registration | [Official Commudle hackathon page](https://www.commudle.com/communities/aidn-pune/hackathons/build-15-agentic-ai-edition). |
| AIDN logo | Supplied in `White logo.zip` and converted to transparent WebP for the site, Contributor Card and social preview. |
| Arduino UNO Q 4 GB | Uses the [manufacturer’s ABX00173 isometric image](https://store.arduino.cc/cdn/shop/files/ABX00173_01.iso_1000x750.jpg). The outer backdrop was removed for the depth and scanning effects. The [product listing](https://store.arduino.cc/products/uno-q-4gb) confirms the 4 GB RAM and 32 GB storage variant. |
| Principles of Building AI Agents | Uses the official third-edition front cover from [Mastra’s book page](https://mastra.ai/book). Interior pages in the animation are unprinted. |
| Announcement film files | Source files were unavailable. The introductory motion, network, reward sequences and blue-silk artwork were created for the site. |
| Open Graph image | `public/assets/social-preview.jpg` uses the website’s original BUILD/15 artwork and the official AIDN mark. Replace it with an approved campaign image if one is supplied. Update the preview after changing edition dates or theme. |
| YouTube channel | Unverified. Its footer slot is configurable. Published AIDN links and contact details come from [the official AIDN website](https://aidn.co.in/). |
| Submissions and results | The submission manifest is informational. A confirmed submission destination, winner and featured builders can be supplied later. |

The Arduino showcase uses instanced Three.js geometry sampled from the official image silhouette, then reveals the manufacturer’s image with a progressive scan. It falls back to the static product image for reduced motion, data-saving devices, selected lower-powered mobile devices or unavailable WebGL. The geometry is an image-derived reconstruction and uses the official image’s camera angle. There is no manufacturer CAD model in the project.

Contributor photos stay in the browser. Camera capture needs a secure context, browser permission and a camera. Download is available in PNG at 1080 × 1440 or 1080 × 1920. File sharing is available when the browser and device support the Web Share API for PNG files.

## Vercel deployment

1. Put this project in the dedicated BUILD/15 GitHub repository. If the project is a subdirectory, select it as the Vercel Root Directory.
2. Import the repository into Vercel. Use the detected Next.js preset, Node.js 22+, `npm ci` and `npm run build`. No server or data service is needed.
3. Configure `NEXT_PUBLIC_COMMUDLE_REGISTRATION_URL` if the environment needs to override the default Commudle URL. Deploy a new build after changing it.
4. Check the Vercel preview. Configure `build15.aidn.co.in` on the dedicated BUILD/15 project when authorised, using the DNS records Vercel provides. The canonical URL, social metadata, sitemap and event structured data already use the production hostname.

## Implementation references

The SVG motion-path documentation from [Anime.js](https://animejs.com/documentation/svg/), staggered animation patterns from [Motion Primitives](https://github.com/ibelick/motion-primitives), and visual treatments from [React Bits](https://reactbits.dev/), [21st.dev](https://21st.dev/) and [3dicons](https://3dicons.co/) informed the design. The project uses original components with CSS, SVG, Canvas and a lazy-loaded Three.js scene. No external component code or 3D icon assets are included. Space Grotesk, Inter and IBM Plex Mono are served locally from their Fontsource packages under the SIL Open Font License.
