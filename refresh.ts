#!/usr/bin/env bun
/** Refreshes the data the site takes from a mira checkout (`MIRA_DIR`): theme colors, theme names and the app icon. */
import { copyFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { miraPath } from "./mira.ts";
import { THEMES } from "./themes.ts";

type Labels = { settings: { general: { themes: Record<string, { label: string }> } } };
type Palette = Record<"sidebar" | "surface" | "fg" | "muted" | "accent", string>;
type Preset = { id: string; light: Palette; dark: Palette };

// Not a static import: the module lives in the checkout that MIRA_DIR selects at run time.
const { DESKTOP_THEME_PRESETS } = (await import(miraPath("apps/desktop/src/lib/themes.ts"))) as {
  DESKTOP_THEME_PRESETS: readonly Preset[];
};
const locale = async (lang: string): Promise<Labels> =>
  Bun.file(miraPath(`apps/desktop/src/locales/${lang}/translation.json`)).json();
const [en, zh] = await Promise.all([locale("en"), locale("zh-CN")]);

const data = Object.fromEntries(
  THEMES.map(({ id, scheme }) => {
    const preset = DESKTOP_THEME_PRESETS.find((p) => p.id === id);
    const enLabel = en.settings.general.themes[id]?.label;
    const zhLabel = zh.settings.general.themes[id]?.label;
    if (!preset || !enLabel || !zhLabel) throw new Error(`mira has no complete theme "${id}"`);
    const { sidebar, surface, fg, muted, accent } = preset[scheme];
    return [id, { label: { en: enLabel, "zh-CN": zhLabel }, palette: { sidebar, surface, fg, muted, accent } }];
  }),
);

await writeFile(join(import.meta.dir, "data/themes.json"), `${JSON.stringify(data, null, 2)}\n`);
await copyFile(miraPath("apps/desktop/src-tauri/icons/icon.svg"), join(import.meta.dir, "public/icon.svg"));
console.log(`refreshed ${THEMES.length} themes and the icon`);
