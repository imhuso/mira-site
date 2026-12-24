#!/usr/bin/env bun
/** Regenerates `public/shots` from the desktop UI of a mira checkout (`MIRA_DIR`) with its built-in sample data (no Core, no user data). */
import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Page } from "@playwright/test";
import { miraPath } from "./mira.ts";
import { THEMES } from "./themes.ts";

// Not a static import: the module lives in the checkout that MIRA_DIR selects at run time.
const { SETTINGS_STORAGE_KEY } = await import(miraPath("apps/desktop/src/lib/settings-storage-key.ts"));

const PORT = 4188;
const OUT = join(import.meta.dir, "public/shots");

const COPY = {
  en: { review: "Review" },
  "zh-CN": { review: "审阅" },
} as const;

const vite = spawn("bunx", ["vite", "--port", String(PORT), "--strictPort", "--host", "127.0.0.1"], {
  cwd: miraPath("apps/desktop"),
  stdio: "ignore",
  detached: true,
});

async function waitForVite(): Promise<void> {
  for (let i = 0; i < 80; i++) {
    if (await fetch(`http://127.0.0.1:${PORT}/`).then((r) => r.ok, () => false)) return;
    await Bun.sleep(250);
  }
  throw new Error("Vite did not start");
}

try {
  await waitForVite();
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const encoder = await browser.newPage();
  const save = async (name: string, png: Buffer) => {
    const webp = await encoder.evaluate(async (data) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext("2d")!.drawImage(img, 0, 0);
      return { data: canvas.toDataURL("image/webp", 0.88).split(",")[1]!, size: `${img.width}x${img.height}` };
    }, png.toString("base64"));
    await writeFile(join(OUT, `${name}.webp`), Buffer.from(webp.data, "base64"));
    console.log(`${name} ${webp.size}`);
  };

  for (const language of ["en", "zh-CN"] as const) {
    const suffix = language === "en" ? "en" : "zh";
    const copy = COPY[language];
    const open = async (width: number, height: number, theme: string, colorScheme: "dark" | "light", scale = 2, extra: Record<string, unknown> = {}) => {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme });
      await context.addInitScript(
        ([key, value]) => localStorage.setItem(key!, value!),
        [SETTINGS_STORAGE_KEY, JSON.stringify({ language, theme: "system", colorTheme: theme, ...extra })],
      );
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${PORT}/?fixture=demo`, { waitUntil: "domcontentloaded" });
      await page.locator("table").first().waitFor();
      await page.waitForTimeout(1800);
      return page;
    };
    const openReview = async (page: Page) => {
      await page.getByRole("button", { name: copy.review, exact: true }).first().click();
      await page.waitForTimeout(1500);
    };

    // The default panel width clips the tab bar at 1440px.
    const main = await open(1440, 900, "graphite", "dark", 2, { inspectorWidth: 540 });
    await openReview(main);
    await save(`window-${suffix}`, await main.screenshot());
    await main.context().close();

    const og = await open(1440, 900, "graphite", "dark");
    await openReview(og);
    await og.setViewportSize({ width: 1200, height: 630 });
    await og.waitForTimeout(600);
    await og.screenshot({ path: join(OUT, `og-${suffix}.jpg`), type: "jpeg", quality: 85, scale: "css" });
    await og.context().close();

    // The phone layout needs its own narrow window; a shrunk desktop one is unreadable.
    const narrow = await open(460, 560, "graphite", "dark");
    await save(`window-narrow-${suffix}`, await narrow.screenshot());
    await narrow.context().close();

    for (const { id, scheme } of THEMES) {
      const page = await open(1280, 760, id, scheme, 1.5);
      await save(`theme-${id}-${suffix}`, await page.screenshot());
      await page.context().close();
    }
  }
  await browser.close();
} finally {
  process.kill(-vite.pid!, "SIGTERM");
}
