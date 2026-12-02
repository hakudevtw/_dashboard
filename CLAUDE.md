# _dashboard

Code for **Home**, the owner's private dashboard (a Claude artifact, published in place at the owner's existing artifact URL; never publish a duplicate). Data lives elsewhere: the vault `hakudevtw/_second-brain` (notes, trackers), the owner's Google Sheet (finance), Gmail and Calendar (read only, live).

## Rules
- **No personal data in this repo's `main`**: no amounts, account or card numbers, verification codes, salary or visa details, tokens. Generated `data.json` is gitignored.
- Finance numbers come from the Sheet at run time; never copy them into files here.
- Mobile and desktop layouts are designed separately (bottom tabs on phone, sidebar on desktop); check at 400px and 1280px before publishing.
- Edits to other repos' notes are not done from here.

## Layout (grows as tabs are built)
- `src/` page source, one file per tab; `tools/` build scripts (vault index -> `data.json`, page bundler); `tests/` Playwright smoke tests.
- Vault index tool lives in the vault: `python3 tools/build-index.py` there.

## Branches
- `main`: code only.
- `digest`: orphan branch for the daily digest (`daily/YYYY-MM-DD.md`, `flagged.md`, `README.md`). A scheduled cloud task writes there; code work never touches it. See that branch's README.
