import readline from "node:readline";

export function confirmText({ summary, scanRoot }) {
  const question = summary
    ? "Scan this directory and print a summary? No files will be written."
    : "Scan this directory and write yf-techstack here?";
  return `No --path was given.\n${question}\n  ${scanRoot}\n[y/N] `;
}

export function stopText(summary) {
  if (summary) {
    return "Stopped.\nPass the directory to scan:\n  yf-techstack --path <dir>\n";
  }
  return "Stopped. Nothing was written.\nPass the directory to scan:\n  yf-techstack --path <dir>\n";
}

export function acceptedAnswer(line) {
  return /^(y|yes)$/i.test(String(line ?? "").trim());
}

export function readLine(stdin, stdout) {
  return new Promise((resolve) => {
    let settled = false;
    const rl = readline.createInterface({
      input: stdin,
      output: stdout,
      terminal: Boolean(stdin.isTTY),
    });
    const finish = (line) => {
      if (settled) return;
      settled = true;
      rl.close();
      resolve(line);
    };
    rl.once("line", (line) => finish(line));
    rl.once("close", () => finish(""));
  });
}
