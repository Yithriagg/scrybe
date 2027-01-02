# Release process

Scrybe will be distributed through the **Microsoft Store** (decided with the user, December 2026). Most of this process is **planned** (phases 13 to 17 of [PLAN.md](../PLAN.md)). Each section says what exists today.

## Branches

**Today.** `develop` is where all work happens. `main` holds the releases; the first one is `v0.9.0`, for the restricted Store test.

`main` receives releases only. Store builds are made only from **tagged commits on `main`**. Work continues on `develop` and is merged into `main` for a release.

## Version number

**Today.** `0.9.1` on `develop` (`0.9.0` is in the Store), in two places:

- `package.json`, `"version"`. `src-tauri/tauri.conf.json` reads it from there (`"version": "../package.json"`), so the app and its bundle use it.
- `src-tauri/Cargo.toml`, `version` under `[package]`. The Rust side prints it in the journal (`env!("CARGO_PKG_VERSION")`).

Change both together. `package-lock.json` and `src-tauri/Cargo.lock` are committed and updated by `npm install` and `cargo build`.

## Builds

**In WSL.** `npm run tauri build` makes a Linux release binary for checks. Tauri's own bundling is off (`"bundle": { "active": false }` in `src-tauri/tauri.conf.json`). The Windows icons and Store logos are in `src-tauri/icons/` (`npm run icons` regenerates them from `scrybe.svg`).

**Checks on GitHub** ([ci.yml](../../.github/workflows/ci.yml)). On every push to `develop` or `main` and on pull requests, an Ubuntu runner runs what needs no compilation, in about a minute: lint, types, tests, docs links and `npm audit --audit-level=high`. On `main`, on pull requests and by hand, a second job compiles the app: interface build, `cargo fmt --check`, `cargo clippy -D warnings`, `cargo test`, `cargo audit`. On `develop` the Rust checks are run locally before each commit ([TESTING.md](TESTING.md)), to save GitHub minutes. Only GitHub's own actions are used, pinned to a commit; the workflows have read access only and use no secret.

**Windows package** ([windows.yml](../../.github/workflows/windows.yml)). Built on a GitHub Windows runner, never on the user's PC (Smart App Control stays on there; see [SETUP.md](SETUP.md)). It runs:

- on a tag `v*`, refused unless the tagged commit is on `main`: the release package;
- by hand from the Actions tab, once the workflow is on `main` (the default branch): a test package.

Never on a push: a build takes about 15 minutes, and Windows minutes count double.

Steps: `cargo test` on Windows (among others, the trust of the client's certificate with Windows' own TLS, SChannel), the release build, then [dev/msix/pack.ps1](../../dev/msix/pack.ps1): MakeAppx from the runner's Windows SDK packs `Scrybe.exe` (the interface is inside it), three logos and the manifest from [AppxManifest.xml](../../dev/msix/AppxManifest.xml). The version is `package.json`'s, with `.0` added. The **unsigned** package is the build's artifact (`scrybe-msix-<ref>`), for the Store, which signs it after review.

Smoke test ([dev/msix/smoke.ps1](../../dev/msix/smoke.ps1)): a copy signed with a throwaway certificate, trusted on the runner only, is installed, started from the Start menu entry, checked (still running after 40 s, a journal with its start line inside the package container), screenshotted and removed. Its screenshot and journal are the `smoke-<ref>` artifact. There is no League client on the runner.

**Package identity.** The manifest's `Identity Name`, `Publisher` (`CN=…`) and `PublisherDisplayName` come from the repository variables `MSIX_IDENTITY_NAME`, `MSIX_PUBLISHER` and `MSIX_PUBLISHER_DISPLAY_NAME` (GitHub, Settings → Secrets and variables → Actions → Variables). They are copied from the app's identity page in Partner Center (set in December 2026, after the user reserved the name); they are public values, not secrets. Without them, the development identity `Scrybe.Dev` is used: it installs on the runner, the Store refuses it.

## Accounts (owned by the user)

- **Microsoft Partner Center** (developer account): created and owned by the user. The assistant never handles its credentials.
- **Riot Developer Portal**: the user registers the product with their own Riot account, as a League Client API app, **before anyone but the user installs the app**. The description says what the app reads (champion select, pre-game), what it writes (the "Grimoire" rune page, `Grimoire – ` item sets, summoner spells, always on a click), and what it does not do (no automation, no in-game feature, no hidden information, no MMR or ranking, no monetization; data stays on the PC). Phase 15 waits for the product status (Acknowledged or Approved).

## Release checklist (planned)

1. On `develop`: all checks pass; the user has tested the change with the real client.
2. If the change alters what the app reads or writes in the client: update the product on the **Riot Developer Portal** first, and [SECURITY.md](../SECURITY.md), [LCU.md](../LCU.md) and the user guides.
3. Update the version in `package.json` and `src-tauri/Cargo.toml`, and write its "Nouveautés" in `src/engine/news.ts` and `src/locales/*/settings.ts` (a test fails without an entry for the version).
4. Update the docs touched by the change (each phase updates them; [PLAN.md](../PLAN.md), phase 12).
5. Merge into `main` and wait for its checks, which compile the app. When the Rust code or the packaging changed, run the Windows workflow by hand on `main`.
6. Tag the commit (for example `v0.2.0`), push the tag.
7. CI builds the MSIX from the tag.
8. The user uploads the package in Partner Center and submits it; the Store reviews and signs it.

## Stages

| Phase | Audience | Status |
|---|---|---|
| 13 | Signed Windows build: a tag produces an MSIX in CI that installs and runs on a Windows test machine; Riot registration | Build done, Store name reserved, Riot status Approved |
| 14 | Audit before the first Store build: security, performance, robustness. | Planned |
| 15 | Restricted Store listing: the user first, then a few friends with the starter pack, once the Riot status allows it. Feedback through the exported journal. | Planned |
| 16 | Version 1.0: fixes from the test, changelog, licences, `v1.0.0` tag and GitHub release. | Planned |
| 17 | Public listing (optional, the user decides): after Riot's audit approves a public release; French and English listings and screenshots, age rating, privacy statement. Updates through the Store. | Planned |

The app must show the Riot disclaimer (in French and English) and a short privacy statement (no account, nothing sent, data stays on the PC) before it is shared.
