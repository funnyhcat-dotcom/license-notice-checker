# license-notice-checker

Check LICENSE, package metadata, and source notice consistency.

Use it before publishing a repo to make sure the visible license file and `package.json` metadata do not disagree.

## Quick start

```bash
npx license-notice-checker
```

```bash
# fail CI on license errors
npx license-notice-checker --fail-on error

# generate a Markdown report
npx license-notice-checker --format markdown > LICENSE_CHECK.md

# optionally require source headers
npx license-notice-checker --require-source-header
```

## Checks

- LICENSE / LICENSE.md / COPYING exists
- common license text is recognized
- `package.json` license exists
- `package.json` license matches the LICENSE file
- author metadata warning
- optional source header warnings

## License

MIT
