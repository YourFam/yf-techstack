import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { SCC_VERSION } from "./versions.js";

const ASSETS = {
  "win32:x64": ["scc_Windows_x86_64.zip", "4a433984f45ff29c94eeb3af6db5b511c58f5bf74063dccedafcbf473cb8ff31", "scc.exe"],
  "win32:arm64": ["scc_Windows_arm64.zip", "fdc1188bec07ab46fd391686c404abcd0bed92fffb5f1bb03aa9050dd7bc7f15", "scc.exe"],
  "win32:ia32": ["scc_Windows_i386.zip", "7b5b924e85b6fe7f1ba56f15e7e27220a2c0c7089f815368e61f24c6ef317688", "scc.exe"],
  "linux:x64": ["scc_Linux_x86_64.tar.gz", "c7328436d3027f4357d3d7853f7dc3ac2bbcb4ca08f1adad91a27c593884079b", "scc"],
  "linux:arm64": ["scc_Linux_arm64.tar.gz", "6e0d2a1f8d3540ba7df185477dec40bb7340f1b214bfd303147de5cad2bd7b8b", "scc"],
  "linux:ia32": ["scc_Linux_i386.tar.gz", "cddeda90ec848c614c6c390eae8b638f94d88e9450e00bf2ba5f420f83b66de1", "scc"],
  "darwin:arm64": ["scc_Darwin_arm64.tar.gz", "7201c7aa4aace058d43308462cba72adb18f6094c08c0741727455976d0a0747", "scc"],
  "darwin:x64": ["scc_Darwin_x86_64.tar.gz", "7f705031228add7e55edded409179a60de6b538d41f153ba2922dee95adda50d", "scc"],
};

export function sccAsset(platform = process.platform, arch = process.arch) {
  const asset = ASSETS[`${platform}:${arch}`];
  if (!asset) {
    throw new Error(`scc ${SCC_VERSION} has no binary for ${platform} ${arch}`);
  }
  const [name, sha256, bin] = asset;
  return {
    name,
    sha256,
    bin,
    url: `https://github.com/boyter/scc/releases/download/v${SCC_VERSION}/${name}`,
  };
}

export async function ensureScc(options = {}) {
  if (options.sccPath) return options.sccPath;
  if (process.env.YF_TECHSTACK_SCC) return process.env.YF_TECHSTACK_SCC;
  const asset = sccAsset(options.platform, options.arch);
  const root = options.cacheDir ?? path.join(os.homedir(), ".cache", "yf-techstack");
  const dir = path.join(root, `scc-${SCC_VERSION}`);
  const cached = await findBinary(dir, asset.bin).catch(() => null);
  if (cached) return cached;
  await fs.mkdir(dir, { recursive: true });
  const response = await fetch(asset.url);
  if (!response.ok) throw new Error(`scc download failed: ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (digest !== asset.sha256) throw new Error(`scc download checksum did not match ${SCC_VERSION}`);
  const archive = path.join(dir, asset.name);
  await fs.writeFile(archive, bytes);
  await extractArchive(archive, dir);
  const extracted = await findBinary(dir, asset.bin);
  if (!extracted) throw new Error(`scc archive did not contain ${asset.bin}`);
  await fs.chmod(extracted, 0o755).catch(() => {});
  return extracted;
}

async function findBinary(dir, name) {
  const direct = path.join(dir, name);
  try {
    await fs.access(direct);
    return direct;
  } catch {
    // Some archives put the binary in a nested folder.
  }
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const nested = path.join(dir, entry.name, name);
    try {
      await fs.access(nested);
      return nested;
    } catch {
      // Keep looking.
    }
  }
  return null;
}

async function extractArchive(archive, dir) {
  if (archive.endsWith(".zip")) {
    const quote = (value) => `'${value.replace(/'/g, "''")}'`;
    const unpacked = path.join(dir, "unpacked");
    await fs.rm(unpacked, { recursive: true, force: true });
    await fs.mkdir(unpacked);
    const script = path.join(dir, "extract-scc.ps1");
    await fs.writeFile(script, [
      "$ErrorActionPreference = 'Stop'",
      "Add-Type -AssemblyName System.IO.Compression.FileSystem",
      `[System.IO.Compression.ZipFile]::ExtractToDirectory(${quote(archive)}, ${quote(unpacked)})`,
      "",
    ].join("\n"));
    return run("powershell.exe", ["-NoProfile", "-File", script]);
  }
  return run("tar", ["-xzf", path.basename(archive)], { cwd: dir });
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true, ...options });
    let stderr = "";
    child.stderr?.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.trim() || `${command} exited ${code}`));
    });
  });
}
