# yf-techstack

Scan a repository and write a self-contained HTML report of its size, languages, technologies, packages, dependencies, tests, and unused code. The yf-techstack command writes that page into a yf-techstack folder. Run it again and those files are replaced. A summary can print to the console only.

```text
yf-techstack --path <dir>
yf-techstack --path <dir> --no-overwrite
yf-techstack --path <dir> --summary
yf-techstack --yes
```

`--path` scans that directory and does not ask. Without `--path`, the command asks before scanning the current directory. `--yes` skips that question. `--summary` prints counts and writes no files. `--no-overwrite` writes into `yf-techstack/ddmmyyyyhhmmss/` instead of replacing the files already in `yf-techstack`.

Open `yf-techstack/index.html`.
