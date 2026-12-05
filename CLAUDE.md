# Notes for Claude

- Follow `CONTRIBUTING.md` for commit messages, branch names, PR titles and PR descriptions. All of them are in English. PR titles use the commit format `<type>(<scope>): <summary>`, and the PR body uses `.github/pull_request_template.md`.
- Split commits by role (content → app → ui strings → en → ja → pwa → docs). Never one big commit.
- Run `npm run check` (ESLint + tests, same as CI) before committing.
- Only commit or push when the user asks. Branch from `main`; never commit to `main` directly.
- **README:** `README.md` is English and `README.vi.md` is Vietnamese; keep them in sync.
- **App code** is in `js/`: plain scripts that share one global scope, loaded in order by `index.html` (`core.js` first, `main.js` last). Each top-level name must be unique across files (`tests/app-structure.test.js` checks this).
- **Content** is in `content/` (questions and the mock-exam pool split by domain).
- **Content:** when question, lesson, glossary, service or quick summary text changes, update `i18n/en` and `i18n/ja` for the same ids, then run `npm run i18n:stamp` (it records the synced source in `tests/i18n-stamps.json`; `npm test` fails on stale translations). Never run the stamp script without updating or re-checking the translations.
- **Facts:** `tests/facts.json` entries point to content through `where` and to AWS pages through `sources` + `quote`/`watch`; when content with a registered fact is moved, removed or its value changes, update the entry (and add a `deny` rule for an outdated value).
- **Service worker:** app files are served only from the versioned cache, so bump `VERSION` in `sw.js` whenever any file in `FILES` changes (code, styles, content, `i18n/vi/ui.js`, icons…); a new or renamed file also goes into `FILES`. en/ja translation files are fetched network-first and need no bump.
