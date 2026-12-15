import fs from "node:fs/promises";
import path from "node:path";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function stampFrom(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(date.getDate())}${pad(date.getMonth() + 1)}${date.getFullYear()}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

export function formatScanDate(date) {
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export async function isReadableDirectory(dir) {
  try {
    const stat = await fs.stat(dir);
    if (!stat.isDirectory()) return false;
    await fs.access(dir, fs.constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

export async function prepareOutputDir({ scanRoot, noOverwrite, now }) {
  const root = path.join(scanRoot, "yf-techstack");
  if (!noOverwrite) {
    await fs.mkdir(root, { recursive: true });
    return { ok: true, dir: root };
  }

  const dir = path.join(root, stampFrom(now));
  try {
    await fs.access(dir);
    return { ok: false, message: `${dir} already exists. Nothing was written.\n` };
  } catch {
    // The stamped directory is not there yet.
  }

  await fs.mkdir(root, { recursive: true });
  try {
    await fs.mkdir(dir);
  } catch (error) {
    if (error && error.code === "EEXIST") {
      return { ok: false, message: `${dir} already exists. Nothing was written.\n` };
    }
    throw error;
  }
  return { ok: true, dir };
}
