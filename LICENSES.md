# Third-party tools and licences

Checked at the pinned versions on 2026-12-01 (LICENSE file in the installed package or repo, or the `license` field where the npm tarball ships no file).

**Kinds**
- **bundle**: permissive (MIT, Apache-2.0, ISC, BSD, OFL); may ship inside Motion Studio with its notice kept (see NOTICE).
- **client-installed**: installed from its official source, unmodified, on the client's VPS under the client's own account and licence. Motion Studio uses it as a package/program and never copies its source.
- **never**: non-commercial, proprietary-app code/assets, RMBG-2.0, no licence. Nothing in this repo is in this class.

## Client conditions (onboarding checklist)

| Tool | What the client must accept / we must record |
|---|---|
| **Remotion** (remotion, @remotion/renderer, bundler, cli, transitions, lottie; plus the pinned Chrome builds Remotion downloads) | Remotion License (4.0.548). **Free** for individuals, for-profit organisations with **up to 3 employees**, non-profits, and evaluation. **Larger companies need a Remotion Company License** (automated server rendering = "Automators" plan, about $100/month minimum; check current terms at install). Recorded by `install_motion_studio.sh` in `state/licence_status.json` via `MS_REMOTION_LICENCE`. Do not copy or modify Remotion source to sell a derivative of Remotion (we don't; it is used as a package). |
| Remotion agent skills (`vendor/remotion-skills`) | Mirror of the Remotion monorepo's `packages/skills`; no separate LICENSE file, so treated as covered by the Remotion License. Read as reference by Codex/Hermes only; never copied into our code. |
| Chrome for Testing / Chrome Headless Shell 158.0.8127.2 | Chromium BSD-3 plus bundled third-party licences; downloaded by Remotion from Google's official storage. |
| Everything else below | Permissive; no client action. |

Remotion licence key: a client on a Remotion company/automators licence stores its key in the VPS secret store as `MS_REMOTION_LICENSE_KEY`; the renderer passes it to `renderMedia` (`licenseKey`) and never logs it. Individuals / companies of up to 3 employees leave it unset.

Note for Rasovate itself: building and testing on Rasovate's own machines is also Remotion use. Check Rasovate's own eligibility (≤ 3 employees) or licence.

## npm packages (exact pins from package.json / package-lock.json)

| Package | Version | Kind | Licence | Source |
|---|---|---|---|---|
| remotion | 4.0.548 | client-installed | Remotion License | https://github.com/remotion-dev/remotion |
| @remotion/renderer | 4.0.548 | client-installed | Remotion License | same |
| @remotion/bundler | 4.0.548 | client-installed | Remotion License | same |
| @remotion/cli | 4.0.548 | client-installed | Remotion License | same |
| @remotion/transitions | 4.0.548 | client-installed | Remotion License | same |
| @remotion/lottie | 4.0.548 | client-installed | Remotion License | same |
| @remotion/three | 4.0.548 | client-installed (with Remotion) | MIT (package.json) | same |
| @remotion/shapes | 4.0.548 | client-installed (with Remotion) | MIT | same |
| @remotion/paths | 4.0.548 | client-installed (with Remotion) | MIT | same |
| @remotion/noise | 4.0.548 | client-installed (with Remotion) | MIT (package.json) | same |
| @remotion/motion-blur | 4.0.548 | client-installed (with Remotion) | MIT (package.json) | same |
| @remotion/google-fonts | 4.0.548 | client-installed (with Remotion) | MIT. Not used at render time (it fetches from Google; we load local OFL files instead) | same |
| @remotion/media-utils | 4.0.548 | client-installed (with Remotion) | MIT | same |
| @remotion/captions | 4.0.548 | client-installed (with Remotion) | MIT (package.json) | same |
| @remotion/zod-types | 4.0.548 | client-installed (with Remotion) | MIT (package.json) | same |
| react, react-dom | 19.3.1 | bundle | MIT | https://github.com/facebook/react |
| three | 0.187.0 | bundle | MIT | https://github.com/mrdoob/three.js |
| @react-three/fiber | 9.8.2 | bundle | MIT (package.json) | https://github.com/pmndrs/react-three-fiber |
| @react-three/drei | 10.7.9 | bundle | MIT | https://github.com/pmndrs/drei |
| cannon-es | 0.20.0 | bundle | MIT | https://github.com/pmndrs/cannon-es |
| d3 | 7.9.2 | bundle | ISC | https://github.com/d3/d3 |
| @visx/visx | 4.0.0 | bundle | MIT | https://github.com/airbnb/visx |
| katex | 0.19.1 | bundle | MIT (fonts OFL) | https://github.com/KaTeX/KaTeX |
| lucide-react | 1.84.0 | bundle | ISC | https://github.com/lucide-icons/lucide |
| @tabler/icons-react | 3.54.0 | bundle | MIT | https://github.com/tabler/tabler-icons |
| lottie-web | 5.13.0 | bundle | MIT | https://github.com/airbnb/lottie-web |
| zod | 4.6.7 | bundle | MIT | https://github.com/colinhacks/zod |
| zod-to-json-schema | 3.25.2 | bundle | ISC | https://github.com/StefanTerdell/zod-to-json-schema |
| fastify | 5.12.8 | bundle | MIT | https://github.com/fastify/fastify |
| ioredis | 6.1.0 | bundle | MIT | https://github.com/redis/ioredis |
| bullmq | 6.7.10 | bundle | MIT | https://github.com/taskforcesh/bullmq |
| @modelcontextprotocol/sdk | 1.32.2 | bundle | MIT | https://github.com/modelcontextprotocol/typescript-sdk |
| vitest (dev) | 5.1.2 | bundle | MIT | https://github.com/vitest-dev/vitest |
| typescript (dev) | 7.0.2 | bundle | Apache-2.0 | https://github.com/microsoft/TypeScript |
| tsx (dev) | 4.23.15 | bundle | MIT | https://github.com/privatenumber/tsx |
| pixelmatch (dev) | 8.0.0 | bundle | ISC | https://github.com/mapbox/pixelmatch |
| pngjs (dev) | 7.0.0 | bundle | MIT | https://github.com/pngjs/pngjs |
| @types/* (dev: node 22.20.7, react 19.3.3, react-dom 19.3.0, three 0.187.0, d3 7.4.3, katex 0.16.8) | as listed | bundle | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |

### Used transitively (already pinned in package-lock.json, no extra install)

| Package | Version | Licence | Use |
|---|---|---|---|
| esbuild | as pinned by tsx / @remotion/bundler | MIT | syntax check + transform in the builder-pool lint (`src/build/lint.ts`) |

## Server-provided (not installed by Motion Studio)

| Tool | Licence | Use | Condition |
|---|---|---|---|
| Redis | BSD-3 (redis 7.2) / per the server's packaged version | BullMQ job queue for `serve` mode | provided by the client stack (prompt 4); `run`/`mcp` modes work without it |

## Pending approval

| Tool | Licence | Why |
|---|---|---|
| rapidocr-onnxruntime (pinned, into .venv-cutout) | Apache-2.0 | OCR read-back of generated images (rule 5: reject images with text) and doc 29 s7 OCR QA on stills. Until approved, the image sidecar records `ocr: "unavailable"` (same behaviour as the engine) and on-screen text QA relies on the DOM probe (text is live HTML) plus the engine's OCR read-back in the end-to-end test. |

## Runtimes, browsers, Python

| Tool | Version | Kind | Licence | Source | Condition |
|---|---|---|---|---|---|
| Node.js | 22.23.5 (SHA-256 cdeb8670…40f8) | bundle (runtime) | MIT | https://nodejs.org/dist/v22.23.5/ | private copy under MS_PREFIX |
| Chrome for Testing (default render browser) | 158.0.8127.2 | client-installed (via Remotion) | BSD-3 + third-party | Google chrome-for-testing-public storage | Old headless shell deadlocks under WSL; CfT works everywhere |
| Chrome Headless Shell (fallback) | 158.0.8127.2 | client-installed (via Remotion) | BSD-3 + third-party | same | `MS_CHROME_MODE=headless-shell` |
| rembg | 2.0.88 | bundle (separate venv) | MIT | https://github.com/danielgatis/rembg | |
| onnxruntime (CPU) | 1.32.0 | bundle (separate venv) | MIT | https://github.com/microsoft/onnxruntime | |
| BiRefNet-general-lite weights | rembg-pinned ONNX | bundle | MIT | https://github.com/ZhengPeng7/BiRefNet (via rembg release) | SHA-256 in models/rembg/SHA256SUMS |

## Vendor repos (fetched by the installer at pinned commits, unmodified, not committed)

| Repo | Commit | Kind | Licence | Use |
|---|---|---|---|---|
| showheyohtaki/motion-prompt | 258f5f35016d1e2104aac9201f24df7a521cbe52 | bundle | MIT | motion vocabulary for the scene-director/plan skills |
| Jakeschincariol/instagram-agent-skill | d03c56bb598be770c60b201f94237e5d1a4268a6 | bundle | MIT | hook patterns (Hermes scriptwriter) |
| danielwh2/sprite-stacking | 9cdad390731c235c1fab6f743f5e1c0d6647e23d | bundle | MIT | pseudo-3D sprite technique |
| remotion-dev/skills | 10b5cd071dbddba63e0cf14f651a0dea529eae53 | client-installed | Remotion License (see above) | reference for Remotion best practice |

## Fonts

All OFL-1.1, pinned to google/fonts commit `3be84ecb1cb6f259e6766badc72d86fcb28f5232`; SHA-256 per file in `fonts/SOURCES.md`, licence texts in `fonts/licences/`.

## Never used

ReelFactory, Ripping, Orion, VEOS code/packs/prompts/assets; RMBG-2.0 (non-commercial); Wav2Lip or other non-commercial weights; anything without a licence.
