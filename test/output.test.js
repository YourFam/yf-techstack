import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { formatScanDate, isReadableDirectory, prepareOutputDir, stampFrom } from "../src/output.js";

test("stamps local time as ddmmyyyyhhmmss", () => {
  assert.equal(stampFrom(new Date(2026, 11, 15, 14, 30, 22)), "15122026143022");
  assert.equal(formatScanDate(new Date(2026, 11, 15, 14, 30, 22)), "15 Dec 2026");
});

test("a normal run creates yf-techstack and a stamped run refuses a collision", async () => {
  const scanRoot = await fs.mkdtemp(path.join(os.tmpdir(), "yf-techstack-"));
  const now = new Date(2026, 11, 15, 14, 30, 22);
  const first = await prepareOutputDir({ scanRoot, noOverwrite: false, now });
  assert.equal(first.ok, true);
  assert.equal(first.dir, path.join(scanRoot, "yf-techstack"));

  const stamped = await prepareOutputDir({ scanRoot, noOverwrite: true, now });
  assert.equal(stamped.ok, true);
  assert.equal(stamped.dir, path.join(scanRoot, "yf-techstack", "15122026143022"));

  const again = await prepareOutputDir({ scanRoot, noOverwrite: true, now });
  assert.equal(again.ok, false);
  assert.match(again.message, /already exists/);
  assert.equal(await isReadableDirectory(path.join(scanRoot, "missing")), false);
  assert.equal(await isReadableDirectory(scanRoot), true);
});
