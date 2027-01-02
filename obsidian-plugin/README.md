# Mathua Companion for Obsidian

Mathua Companion is an Obsidian community plugin. It writes a Mathua study vault into an Obsidian folder and sends Markdown notes from an Obsidian folder to Mathua for preview and import.

It is a file exchange, not live sync. It never deletes notes and it never writes scheduling state back to Mathua. Mathua's FSRS review state stays the source of truth.

## Install

The canonical plugin repository is `https://github.com/chuma-beep/obsidian-mathua-companion`.

Install **Mathua Companion** from Obsidian community plugins under Settings -> Community plugins -> Browse after the directory review completes. For a manual install, download `manifest.json`, `main.js` and `styles.css` from the [latest release](https://github.com/chuma-beep/obsidian-mathua-companion/releases/latest) and place them in `.obsidian/plugins/mathua-companion` inside an Obsidian vault, then enable **Mathua Companion**.

## Create a scoped token

Open Mathua settings and create a personal access token with only the scopes you need:

- `vault:export` to export the Mathua study vault into Obsidian.
- `vault:import` to send Obsidian Markdown notes to Mathua.

`read:study` is the MCP read-only scope and does not allow vault export or import. A token with only `vault:export` cannot import and a token with only `vault:import` cannot export. Mathua Plus capabilities still apply, and both actions count against plan limits. The plugin needs a Mathua deployment that includes the vault endpoints.

## Settings

- **Mathua URL** defaults to `https://mathua.com`.
- **Personal access token** stores the scoped token.
- **Export folder** defaults to `Mathua`.
- **Import folder** defaults to `Mathua Import`.

## Commands

- **Export Mathua vault** writes the aggregate progress snapshot under the export folder. Existing files inside that folder are overwritten with the fresh snapshot, and notes outside the folder are never touched.
- **Import Markdown notes to Mathua** builds an archive from the import folder, previews it, shows new, changed and unchanged counts, and commits only after you confirm.

Imported notes enter the Mathua document library as untrusted reference text. Importing does not change mastery, review dates or study plans. Exports do not include lesson prose, expected answers, attempt history or private model history.

## Development

The plugin source is `obsidian-plugin/src/main.js` in this repository and `src/main.js` in the canonical plugin repository. Build the release artifact with:

```bash
cd obsidian-plugin
npm run build
npm run check
git diff --exit-code -- main.js
python3 -m json.tool manifest.json >/dev/null
```

`npm run build` copies `src/main.js` to `main.js` deterministically. Reload Obsidian after rebuilding.

## Publishing

The canonical plugin repository is `chuma-beep/obsidian-mathua-companion`. Release `0.1.2` is attached there with `manifest.json`, `main.js` and `styles.css`, plus GitHub artifact attestations for `main.js` and `styles.css`. That repository contains its own `.github/workflows/release.yml`: it runs on a tag equal to `version` in `manifest.json` or by manual dispatch after typing `PUBLISH`, rebuilds `main.js` from `src/main.js`, validates the plugin, refuses to replace an existing release and attaches the release assets.

The Obsidian Community directory accepts submissions through `https://community.obsidian.md` after signing in with an Obsidian account and linking GitHub, not through a pull request to `obsidianmd/obsidian-releases`. Bump `version` in `manifest.json` and add the matching entry to `versions.json` in the plugin repository before every release. This monorepo folder is a tracked copy of the plugin source and release metadata.
