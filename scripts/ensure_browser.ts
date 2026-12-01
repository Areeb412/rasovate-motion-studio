// Ensure Remotion's pinned browser(s). Chrome for Testing (new headless) is the default mode; the headless shell is kept as an option.
import { ensureBrowser } from "@remotion/renderer";

const modes = (process.argv[2] ?? "chrome-for-testing").split(",") as ("headless-shell" | "chrome-for-testing")[];
for (const chromeMode of modes) {
  const status = await ensureBrowser({ chromeMode, logLevel: "info" });
  console.log(chromeMode, JSON.stringify(status));
}
