# Publish `@local-hosting/waystone` on npmjs.com

Prefer **[npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)** (OIDC from GitHub Actions). Do not add long-lived **`NPM_TOKEN`** write secrets unless you have no other option.

## Bootstrap (package not on npm yet)

npm **Trusted publishing** is configured under **existing** package settings. For a **new** name (`@local-hosting/waystone` still 404):

1. On your machine, after `yarn prepare:publish` and `git checkout package.json`:
   ```bash
   npm stage publish --access public \
     --registry=https://registry.npmjs.org \
     --@local-hosting:registry=https://registry.npmjs.org
   ```
   (`npm stage publish` does **not** prompt 2FA; it can **create** the package.)
2. Approve with 2FA (proof-of-presence):
   ```bash
   npm stage approve @local-hosting/waystone@0.4.8
   ```
3. On npmjs.com, open **`@local-hosting/waystone` → Settings → Trusted publishing** and add GitHub **`publish-npmjs.yml`** (see below).
4. Later releases use **Actions → Publish npmjs.com** (OIDC `npm publish`) — no long-lived token.

## One-time: Trusted Publisher on npmjs.com

Requires npm CLI **11.5.1+** (bundled with Node **26** in CI; see `TOOLCHAIN_NODE` in [ci.yml](../.github/workflows/ci.yml) and publish workflows).

1. Join or create the **`@local-hosting`** org on [npmjs.com](https://www.npmjs.com/org/create) with publish rights.
2. Open **Packages** → **`@local-hosting/waystone`** (or add the package once it exists) → **Settings** → **Trusted publishing** → **GitHub Actions**.
3. Register **one row per workflow file** that calls `npm publish` (filename only, case-sensitive):

   | Organization or user | Repository | Workflow filename |
   | --- | --- | --- |
   | `local-hosting` | `waystone` | `publish-npmjs.yml` |
   | `local-hosting` | `waystone` | `publish-packages.yml` (optional, dual-publish) |

4. Enable **Allow `npm publish`** (direct publish, not only staged).
5. Finish the **first successful publish within 2 days** or the config expires ([docs](https://docs.npmjs.com/trusted-publishers/#trusted-publisher-configuration-expiry)).

`package.json` **`repository.url`** must match `https://github.com/local-hosting/waystone` (OIDC validation).

After Trusted Publishing works, consider **Settings → Publishing access → Require 2FA and disallow tokens** on the package ([recommended](https://docs.npmjs.com/trusted-publishers/#recommended-restrict-token-access-when-using-trusted-publishers)).

## CI (OIDC — no publish token)

Workflows grant `id-token: write`. `npm publish` on GitHub-hosted runners exchanges an OIDC token automatically; provenance is generated for public repos.

| Workflow | When |
| --- | --- |
| [publish-npmjs.yml](../.github/workflows/publish-npmjs.yml) | `workflow_dispatch` or tag `v*` |
| [publish-packages.yml](../.github/workflows/publish-packages.yml) | tag `v*` or manual (GitHub Packages + npmjs) |

**First release:** merge publish workflow changes, configure Trusted Publisher, run **Actions → Publish npmjs.com → Run workflow** (or push tag `v0.4.8`).

## Local / laptop (optional)

Trusted Publishing does **not** apply on your machine. Options:

- **Preferred:** trigger the GitHub workflow above.
- **One-off:** `npm login` + **2FA at publish time**, or a **granular automation token** with publish + 2FA bypass (npm warns about token risk — use only for bootstrap, then revoke).

```bash
yarn prepare:publish
git checkout package.json   # restore after prepare strips portal/link deps and monorepo export conditions
bash scripts/publish-npmjs.sh
```

## Verify

```bash
npm view @local-hosting/waystone version --registry=https://registry.npmjs.org
```