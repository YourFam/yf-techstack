import assert from "node:assert/strict";
import { Readable, Writable } from "node:stream";
import test from "node:test";
import { acceptedAnswer, confirmText, readLine, stopText } from "../src/confirm.js";

test("only y or yes continues", () => {
  assert.equal(acceptedAnswer("y"), true);
  assert.equal(acceptedAnswer("YES"), true);
  assert.equal(acceptedAnswer("  yes  "), true);
  assert.equal(acceptedAnswer(""), false);
  assert.equal(acceptedAnswer("n"), false);
  assert.equal(acceptedAnswer("yep"), false);
});

test("confirmation and stop text follow the two runs", () => {
  const root = "D:\\Build\\monorepo";
  assert.equal(
    confirmText({ summary: false, scanRoot: root }),
    "No --path was given.\nScan this directory and write yf-techstack here?\n  D:\\Build\\monorepo\n[y/N] ",
  );
  assert.equal(
    confirmText({ summary: true, scanRoot: root }),
    "No --path was given.\nScan this directory and print a summary? No files will be written.\n  D:\\Build\\monorepo\n[y/N] ",
  );
  assert.equal(stopText(false), "Stopped. Nothing was written.\nPass the directory to scan:\n  yf-techstack --path <dir>\n");
  assert.equal(stopText(true), "Stopped.\nPass the directory to scan:\n  yf-techstack --path <dir>\n");
});

test("reads one line from stdin", async () => {
  const stdin = Readable.from(["yes\n"]);
  const stdout = new Writable({ write(_chunk, _enc, cb) { cb(); } });
  assert.equal(await readLine(stdin, stdout), "yes");
});
