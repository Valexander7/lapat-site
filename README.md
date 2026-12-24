# Lapat Works

Source for the Lapat Works portfolio, free tools and samples.

- `python3 build.py` builds `dist/`. Add `--refresh` to pull the latest merged fixes from GitHub (needs `gh`).
- `npm test` checks the build at five screen widths, plus accessibility, links, quote totals and the tools.
- Edit pages in `src/`. The 100 fixes board is generated, so don't edit it by hand.
- A push to `main` publishes only after the tests pass. The site also rebuilds daily to pick up new merges.

See `BRAND.md` for the name, voice, colours and type. Font licences are in `src/assets/`.
