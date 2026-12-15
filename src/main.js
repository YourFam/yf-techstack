import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseArgs, usage } from "./args.js";
import { acceptedAnswer, confirmText, readLine, stopText } from "./confirm.js";
import { isReadableDirectory, prepareOutputDir } from "./output.js";
import { renderPage } from "./page.js";
import { runScan } from "./run-scan.js";
import { scanExitCode, summaryText } from "./summary.js";
import { PACKAGE_VERSION } from "./versions.js";

export async function main(argv, io = {}) {
  const stdout = io.stdout ?? process.stdout;
  const stderr = io.stderr ?? process.stderr;
  const stdin = io.stdin ?? process.stdin;
  const cwd = io.cwd ?? process.cwd();
  const isTTY = io.isTTY ?? Boolean(stdin.isTTY);
  const write = (text) => stdout.write(text);

  const args = parseArgs(argv);
  if (args.error) {
    write(args.error);
    return 1;
  }
  if (args.version) {
    write(`${PACKAGE_VERSION}\n`);
    return 0;
  }
  if (args.help) {
    write(usage());
    return 0;
  }

  let scanRoot;
  if (args.path !== undefined) {
    scanRoot = path.resolve(cwd, args.path);
    if (!(await isReadableDirectory(scanRoot))) {
      write(`Not a readable directory:\n  ${scanRoot}\n`);
      return 1;
    }
  } else {
    scanRoot = path.resolve(cwd);
    if (!args.yes) {
      if (!isTTY) {
        write(stopText(args.summary));
        return 1;
      }
      write(confirmText({ summary: args.summary, scanRoot }));
      const line = await readLine(stdin, stdout);
      if (!acceptedAnswer(line)) {
        write(stopText(args.summary));
        return 1;
      }
    }
  }

  const scannedAt = (io.now ?? (() => new Date()))();
  let outputDir;
  let cleanup = null;
  if (args.summary) {
    outputDir = await fs.mkdtemp(path.join(os.tmpdir(), "yf-techstack-"));
    cleanup = () => fs.rm(outputDir, { recursive: true, force: true }).catch(() => {});
  } else {
    const prepared = await prepareOutputDir({
      scanRoot,
      noOverwrite: args.noOverwrite,
      now: scannedAt,
    });
    if (!prepared.ok) {
      write(prepared.message);
      return 1;
    }
    outputDir = prepared.dir;
  }

  try {
    const scan = io.runScan ?? runScan;
    const result = await scan({
      scanRoot,
      outputDir,
      log: write,
      stderr,
      ...io.scan,
    });
    if (args.summary) {
      write(summaryText({ scanRoot, noOverwrite: args.noOverwrite, result }));
      return scanExitCode(result);
    }
    const render = io.renderPage ?? renderPage;
    const html = await render({
      basename: path.basename(scanRoot) || scanRoot,
      scanRoot,
      scannedAt,
      ...result,
    });
    const page = path.join(outputDir, "index.html");
    await fs.writeFile(page, html);
    write(`Wrote ${page}\n`);
    return scanExitCode(result);
  } catch (error) {
    stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  } finally {
    if (cleanup) await cleanup();
  }
}
