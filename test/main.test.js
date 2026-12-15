import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable, Writable } from "node:stream";
import test from "node:test";
import { main } from "../src/main.js";

function capture() {
  let text = "";
  const stdout = new Writable({
    write(chunk, _enc, cb) {
      text += chunk.toString();
      cb();
    },
  });
  return { stdout, text: () => text };
}

function okResult() {
  return {
    scc: { ok: true, languages: [{ Name: "JavaScript", Code: 10, Count: 1 }], costRaw: "$10", reportHtml: "<section><h2>Overview</h2></section>" },
    stack: { ok: true, techs: [], childs: [], dependencies: [], languages: {} },
    vitest: { ok: true, summary: { testCount: 0 }, configs: [], files: [], tests: [] },
    playwright: { ok: true, summary: { testCount: 0 }, configs: [], files: [], tests: [] },
    knip: { ok: true, configured: false },
  };
}

test("--version prints the package version and does not scan", async () => {
  const out = capture();
  let called = false;
  const code = await main(["--version"], {
    stdout: out.stdout,
    runScan: async () => { called = true; return okResult(); },
  });
  assert.equal(code, 0);
  assert.equal(called, false);
  assert.equal(out.text(), "0.1.1\n");
});

test("a missing directory writes nothing", async () => {
  const out = capture();
  let called = false;
  const code = await main(["--path", path.join(os.tmpdir(), "yf-techstack-missing-dir")], {
    stdout: out.stdout,
    stderr: new Writable({ write(_c, _e, cb) { cb(); } }),
    runScan: async () => { called = true; return okResult(); },
  });
  assert.equal(code, 1);
  assert.equal(called, false);
  assert.match(out.text(), /Not a readable directory/);
});

test("piped input is not a yes", async () => {
  const out = capture();
  const code = await main([], {
    stdout: out.stdout,
    stdin: Readable.from(["y\n"]),
    isTTY: false,
    runScan: async () => okResult(),
  });
  assert.equal(code, 1);
  assert.match(out.text(), /Stopped\. Nothing was written\./);
});

test("summary prints counts, skips the folder, and notes --no-overwrite", async () => {
  const scanRoot = await fs.mkdtemp(path.join(os.tmpdir(), "yf-main-"));
  const out = capture();
  const code = await main(["--path", scanRoot, "--summary", "--no-overwrite"], {
    stdout: out.stdout,
    runScan: async ({ log }) => {
      log("scc: started\n");
      log("scc: finished\n");
      return okResult();
    },
  });
  assert.equal(code, 0);
  const text = out.text();
  assert.match(text, /scc: started\nscc: finished\n/);
  assert.match(text, new RegExp(`yf-techstack  ${scanRoot.replace(/\\/g, "\\\\")}`));
  assert.match(text, /--no-overwrite does not apply to a summary\.\nNo files written\.\n$/);
  assert.equal(await fs.access(path.join(scanRoot, "yf-techstack")).then(() => true, () => false), false);
});

test("--yes scans the current directory and writes index.html", async () => {
  const scanRoot = await fs.mkdtemp(path.join(os.tmpdir(), "yf-main-"));
  const out = capture();
  const code = await main(["--yes"], {
    cwd: scanRoot,
    stdout: out.stdout,
    isTTY: false,
    now: () => new Date(2026, 11, 15, 14, 30, 22),
    renderPage: async () => "<!doctype html><title>sample</title>",
    runScan: async () => okResult(),
  });
  assert.equal(code, 0);
  const page = path.join(scanRoot, "yf-techstack", "index.html");
  assert.equal(await fs.readFile(page, "utf8"), "<!doctype html><title>sample</title>");
  assert.match(out.text(), /Wrote /);
  assert.doesNotMatch(out.text(), /No --path was given/);
});

test("a stamped directory that already exists writes nothing", async () => {
  const scanRoot = await fs.mkdtemp(path.join(os.tmpdir(), "yf-main-"));
  const stamp = path.join(scanRoot, "yf-techstack", "15122026143022");
  await fs.mkdir(stamp, { recursive: true });
  const out = capture();
  let called = false;
  const code = await main(["--path", scanRoot, "--no-overwrite"], {
    stdout: out.stdout,
    now: () => new Date(2026, 11, 15, 14, 30, 22),
    runScan: async () => { called = true; return okResult(); },
  });
  assert.equal(code, 1);
  assert.equal(called, false);
  assert.match(out.text(), /already exists/);
  assert.equal(await fs.access(path.join(stamp, "index.html")).then(() => true, () => false), false);
});

test("a declined summary tells the user how to pass --path", async () => {
  const out = capture();
  const code = await main(["--summary"], {
    stdout: out.stdout,
    stdin: Readable.from(["\n"]),
    isTTY: true,
    cwd: "D:\\Build\\monorepo",
    runScan: async () => okResult(),
  });
  assert.equal(code, 1);
  assert.match(out.text(), /Scan this directory and print a summary\? No files will be written\.\n {2}D:\\Build\\monorepo\n/);
  assert.match(out.text(), /Stopped\.\nPass the directory to scan:\n {2}yf-techstack --path <dir>\n/);
});
