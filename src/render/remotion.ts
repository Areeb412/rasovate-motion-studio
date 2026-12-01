// Remotion implementation of the render layer (CLIENT-INSTALLED tool, used as a package; never copied).
// Local only: @remotion/renderer on the VPS, pinned Chrome Headless Shell, no Lambda/cloud.
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, renderStill, selectComposition, type ChromiumOptions } from "@remotion/renderer";
import type { Renderer, StillRequest, VideoRequest, VideoResult } from "./renderer";

type Browser = Awaited<ReturnType<typeof openBrowser>>;

export type RemotionRendererOptions = {
  entryPoint?: string;
  publicDir?: string;
  /** "swangle" = SwiftShader through ANGLE (CPU WebGL; works on a VPS without a GPU) */
  gl?: ChromiumOptions["gl"];
  logLevel?: "error" | "warn" | "info" | "verbose";
  /** per-page setup and per-frame timeout; raise on contended machines */
  timeoutMs?: number;
  /** "chrome-for-testing" (new headless) works under WSL where the old headless shell deadlocks; both are Remotion-pinned 158.0.8127.2 */
  chromeMode?: "headless-shell" | "chrome-for-testing";
};

export class RemotionRenderer implements Renderer {
  readonly name = "remotion";
  private serveUrl: string | null = null;
  private browser: Browser | null = null;
  constructor(private readonly opts: RemotionRendererOptions = {}) {}

  private get timeout(): number {
    return this.opts.timeoutMs ?? Number(process.env.MS_RENDER_TIMEOUT_MS ?? 60000);
  }

  private get mode(): "headless-shell" | "chrome-for-testing" {
    return this.opts.chromeMode ?? ((process.env.MS_CHROME_MODE as "headless-shell" | "chrome-for-testing") || "chrome-for-testing");
  }

  private get chromium(): ChromiumOptions {
    return { gl: this.opts.gl ?? "swangle", headless: true };
  }

  async prepare(): Promise<void> {
    if (!this.serveUrl) {
      const root = process.cwd();
      this.serveUrl = await bundle({
        entryPoint: this.opts.entryPoint ?? path.join(root, "src/remotion/index.ts"),
        publicDir: this.opts.publicDir ?? path.join(root, "public"),
      });
    }
    if (!this.browser) {
      // Browser launch has a fixed 25 s connect timeout; on a busy server retry instead of failing the job.
      let lastErr: unknown;
      for (let attempt = 1; attempt <= 3 && !this.browser; attempt++) {
        try {
          this.browser = await openBrowser("chrome", { chromeMode: this.mode, chromiumOptions: this.chromium, logLevel: this.opts.logLevel ?? "error" });
        } catch (err) {
          lastErr = err;
        }
      }
      if (!this.browser) throw lastErr;
    }
  }

  private async comp(id: string, inputProps: Record<string, unknown>) {
    await this.prepare();
    return selectComposition({ serveUrl: this.serveUrl!, id, inputProps, puppeteerInstance: this.browser!, chromeMode: this.mode, chromiumOptions: this.chromium, logLevel: this.opts.logLevel ?? "error", timeoutInMilliseconds: this.timeout });
  }

  async renderVideo(req: VideoRequest): Promise<VideoResult> {
    const inputProps = req.inputProps ?? {};
    const composition = await this.comp(req.compositionId, inputProps);
    const t0 = performance.now();
    await renderMedia({
      serveUrl: this.serveUrl!,
      composition,
      inputProps,
      codec: "h264",
      crf: req.crf ?? 18,
      pixelFormat: "yuv420p",
      muted: true, // Motion Studio output is always silent; the engine owns the mix
      scale: req.scale ?? 1,
      concurrency: req.concurrency ?? 2,
      frameRange: req.frameRange ?? null,
      outputLocation: req.outFile,
      puppeteerInstance: this.browser!,
      chromeMode: this.mode,
      chromiumOptions: this.chromium,
      logLevel: this.opts.logLevel ?? "error",
      timeoutInMilliseconds: this.timeout,
      onProgress: ({ progress }) => req.onProgress?.(progress),
    });
    const frames = req.frameRange ? req.frameRange[1] - req.frameRange[0] + 1 : composition.durationInFrames;
    return { outFile: req.outFile, frames, ms: Math.round(performance.now() - t0) };
  }

  async renderStill(req: StillRequest): Promise<{ outFile: string; ms: number }> {
    const inputProps = req.inputProps ?? {};
    const composition = await this.comp(req.compositionId, inputProps);
    const t0 = performance.now();
    await renderStill({
      serveUrl: this.serveUrl!,
      composition,
      inputProps,
      frame: req.frame,
      output: req.outFile,
      imageFormat: "png",
      timeoutInMilliseconds: this.timeout,
      scale: req.scale ?? 1,
      puppeteerInstance: this.browser!,
      chromeMode: this.mode,
      chromiumOptions: this.chromium,
      logLevel: this.opts.logLevel ?? "error",
    });
    return { outFile: req.outFile, ms: Math.round(performance.now() - t0) };
  }

  async close(): Promise<void> {
    await this.browser?.close({ silent: true });
    this.browser = null;
  }
}
