export function usage() {
  return [
    "yf-techstack — scan a repository and write yf-techstack/index.html",
    "",
    "Usage:",
    "  yf-techstack --path <dir>",
    "  yf-techstack --path <dir> --no-overwrite",
    "  yf-techstack --path <dir> --summary",
    "  yf-techstack --yes",
    "",
    "--path <dir>     Directory to scan. No confirmation.",
    "--no-overwrite   Write into yf-techstack/ddmmyyyyhhmmss/ instead of replacing files.",
    "--summary        Print the short console view. Do not write files.",
    "--yes, -y        When --path is omitted, scan the current directory without asking.",
    "--help, -h       Show this help.",
    "--version, -V    Print the version.",
    "",
  ].join("\n");
}

export function parseArgs(argv) {
  const out = {
    help: false,
    version: false,
    path: undefined,
    summary: false,
    yes: false,
    noOverwrite: false,
    error: undefined,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      out.help = true;
      continue;
    }
    if (arg === "--version" || arg === "-V") {
      out.version = true;
      continue;
    }
    if (arg === "--summary") {
      out.summary = true;
      continue;
    }
    if (arg === "--no-overwrite") {
      out.noOverwrite = true;
      continue;
    }
    if (arg === "--yes" || arg === "-y") {
      out.yes = true;
      continue;
    }
    if (arg === "--path" || arg.startsWith("--path=")) {
      if (out.path !== undefined) {
        out.error = "--path was given more than once.\n";
        return out;
      }
      let value;
      if (arg === "--path") {
        value = argv[i + 1];
        if (value === undefined || value.startsWith("-")) {
          out.error = "--path needs a directory.\n";
          return out;
        }
        i += 1;
      } else {
        value = arg.slice("--path=".length);
        if (!value) {
          out.error = "--path needs a directory.\n";
          return out;
        }
      }
      out.path = value;
      continue;
    }
    out.error = `Unknown argument: ${arg}\n`;
    return out;
  }

  return out;
}
