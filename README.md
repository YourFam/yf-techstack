# yf-techstack

Scan a repository and write a self-contained HTML report of its size, languages, technologies, packages, dependencies, tests, and unused code. The yf-techstack command writes that page into a yf-techstack folder. Run it again and those files are replaced. A summary can print to the console only.

- **Source:** https://github.com/YourFam/yf-techstack
- **npm:** https://www.npmjs.com/package/@yourfam/yf-techstack
- **Unscoped alias:** https://www.npmjs.com/package/yf-techstack

`npx yf-techstack` is the unscoped alias of `@yourfam/yf-techstack` (same CLI, same version). After a global install, the command is `yf-techstack`.

If npm rejects unscoped `yf-techstack` as too similar to an existing package, the published alias is `yf-git-techstack` instead (`npx yf-git-techstack`). The bin stays `yf-techstack`.

```text
yf-techstack --path <dir>
yf-techstack --path <dir> --no-overwrite
yf-techstack --path <dir> --summary
yf-techstack --yes
```

`--path` scans that directory and does not ask. Without `--path`, the command asks before scanning the current directory. `--yes` skips that question. `--summary` prints counts and writes no files. `--no-overwrite` writes into `yf-techstack/ddmmyyyyhhmmss/` instead of replacing the files already in `yf-techstack`.

Open `yf-techstack/index.html`.

## Publish the unscoped alias (maintainers)

The version string in three places is always the same: root `package.json` `version`, `alias/package.json` `version`, and `alias/package.json` `dependencies["@yourfam/yf-techstack"]`. `npm test` fails if they differ.

The GitHub repo publishes two npm packages at the same version. Do the root first. The alias depends on that version already being on the registry.

1. From the repo root:

```bash
npm publish --access public
```

That publishes `@yourfam/yf-techstack`.

2. Then from `alias/`:

```bash
cd alias
npm publish --access public
```

That second package is named `yf-techstack` and only shims the scoped CLI so `npx yf-techstack` cannot be squatted. If npm returns 403 because the unscoped name is too similar to an existing package, rename only `alias/package.json` `name` to `yf-git-techstack` and publish that. The bin and the dependency pin stay.
