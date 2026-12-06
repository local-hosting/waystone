# GitHub Packages visibility (`@local-hosting/waystone`)

**Status (2026-11):** **`@local-hosting/waystone` `latest` on [npmjs](https://www.npmjs.com/package/@local-hosting/waystone)** is the primary consumer install; see [npm-publish.md](./npm-publish.md). GitHub Packages may still publish via `scripts/publish-packages.sh` — verify with `gh api /orgs/local-hosting/packages/npm/waystone --jq .visibility`.

Consumers still set `NODE_AUTH_TOKEN` (`read:packages`) for Yarn/npm against `npm.pkg.github.com` — same as other GitHub Packages scopes, even when the package is public.

---

## Why “Change visibility → Public” is disabled (historical)

For **organization** npm packages, GitHub gates per-package visibility on **org-wide Package creation** policy. If the org only allows **private** packages, the package UI shows something like **“Setting is disabled by organization administrators.”** — even for org admins and even after `npm publish --access public`.

That is separate from:

- **`publishConfig.access: public`** (npm scoped publish mode — already set in this repo)
- **Repository visibility** ([`local-hosting/waystone`](https://github.com/local-hosting/waystone) is a public repo)

## Fix (org setting, one time)

1. Open [local-hosting → Settings → Packages](https://github.com/organizations/local-hosting/settings/packages).
2. Under **Package creation**, allow **Public** packages (not private-only).
3. Open [waystone package → Package settings](https://github.com/orgs/local-hosting/packages/npm/package/waystone).
4. **Danger zone** → **Change visibility** → **Public** → confirm `waystone`.

If visibility is still blocked, on the same package settings page **remove inherited permissions** from the linked repository, then retry **Change visibility** ([GitHub docs](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility)).

Verify:

```bash
gh api /orgs/local-hosting/packages/npm/waystone --jq .visibility
# expect: public
```

## If the org must keep private-only packages

GitHub Packages under `@local-hosting` cannot be marked **public** in the registry UI. Options:

| Approach | Tradeoff |
| --- | --- |
| **Publish to [npmjs.com](https://www.npmjs.com)** (public `@local-hosting/waystone` or unscoped name) | Second registry; need npm org/token CI |
| **`@local-hosting/logger` on npmjs** | Public install; waystone resolves logger from registry.npmjs.org |
| **Keep GH Packages “private” badge** | Linked **public** repo still grants read to anyone with repo access + `read:packages` PAT; not discoverable as a public package |

Publish workflow and `scripts/publish-packages.sh` already use **`npm publish --access public`** so new versions are ready once org policy allows public packages.