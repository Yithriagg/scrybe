# Developer documentation

For people who build, test or change Scrybe. Start with the project [README](../../README.md).

| Document | What it covers |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Processes, Rust modules, Tauri commands and events, frontend layout, data flow of a champion select, where data lives, i18n. |
| [SETUP.md](SETUP.md) | The WSL2 environment as configured, prerequisites, environment variables, logs and data folders. |
| [TESTING.md](TESTING.md) | Commands, test suites, guard tests, fixtures, the fake client, headless runs, test profiles, the demo draft. |
| [CONVENTIONS.md](CONVENTIONS.md) | Languages, i18n how-to, formatting, Svelte style, LCU and client safety rules, commits, dependencies. |
| [EXTENDING.md](EXTENDING.md) | Step by step: add a rule condition, a rule kind, a screen, an LCU endpoint. |
| [STORE.md](STORE.md) | The Microsoft Store listing: fields, texts in both languages, notes for certification. |
| [RELEASE.md](RELEASE.md) | Branches, versioning, and the planned Store release process (phases 13 to 17). |

Related references, kept in sync with the code:

- [SPEC.md](../SPEC.md): functional spec (data model, rules engine, pick scoring, push, sources).
- [LCU.md](../LCU.md): the local League client API, endpoints and pitfalls.
- [SECURITY.md](../SECURITY.md): security model.
- [DECISIONS.md](../DECISIONS.md): decision log.
- [PLAN.md](../PLAN.md): phased plan with acceptance criteria.
- [import/](../import/README.en.md): public pack format and JSON Schema.
- [CLAUDE.md](../../CLAUDE.md): project brief for the coding assistant (decisions, environment, rules).
- [RIOT-REGISTRATION.md](RIOT-REGISTRATION.md): the text for the Riot Developer Portal registration, and what follows it.
- [AUDIT.md](AUDIT.md): findings and measures of the audit before the first Store build (phase 14).
