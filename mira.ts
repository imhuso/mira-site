import { resolve } from "node:path";

/** Absolute path inside the mira checkout named by `MIRA_DIR`. */
export function miraPath(path: string): string {
  const root = process.env.MIRA_DIR;
  if (!root) throw new Error("Set MIRA_DIR to a mira checkout");
  return resolve(root, path);
}
