# Socket supply-chain scans in CI

Waystone uses the **Socket GitHub App** on the **localhosting** org. You already get check runs on pull requests (for example **Socket Security: Pull Request Alerts** and **Socket Security: Project Report**). Repository policy lives in [`socket.yml`](../socket.yml) at the repo root.

## What runs today

| Mechanism | Role |
| --- | --- |
| [Socket GitHub App](https://docs.socket.dev/docs/socket-for-github) | Default: manifest ingest, PR alerts, comments, check runs on `main` and PRs |
| [`socket.yml`](../socket.yml) | When to run PR scans (`triggerPaths`), dependency overview comments |
| [`ci.yml`](../.github/workflows/ci.yml) | Build/test; **does not** replace Socket — run in parallel |

Do **not** add the [Socket Python `socketcli` workflow](https://docs.socket.dev/docs/socket-for-github-actions) on repos that already use the GitHub App — you get duplicate comments and checks ([Scan from CI/CD](https://docs.socket.dev/docs/sca-ci)).

## Make Socket block merges (recommended)

### When scans run

The **Socket GitHub App** posts checks on **every pull request** against `main` (and a **Project Report** on `main` after merge). Repo [`socket.yml`](../socket.yml) `triggerPaths` narrow **manifest re-ingest** on PRs to dependency manifests — you still get PR check runs; widen `triggerPaths` only if you want more frequent full lockfile rescans on unrelated diffs.

### Required GitHub checks (`main`)

**localhosting** public packages on **`main`** should require, with **strict** up-to-date:

| Required context | Source |
| --- | --- |
| `check` | This repo’s [`ci.yml`](../.github/workflows/ci.yml) job |
| **Socket Security: Pull Request Alerts** | Socket GitHub App (`app_id` 156372) |

Configured on **waystone**, **logger**, and **did** via branch protection. **render** is private on a plan without branch protection — use **PR discipline** + [`guard-main.yml`](../.github/workflows/guard-main.yml) until the repo is public or on Team/Pro (then add the same two checks).

API (maintainers):

```bash
gh api --method PATCH "repos/local-hosting/REPO/branches/main/protection/required_status_checks" --input - <<'EOF'
{
  "strict": true,
  "checks": [
    {"context": "check", "app_id": null},
    {"context": "Socket Security: Pull Request Alerts", "app_id": 156372}
  ]
}
EOF
```

### Socket policy (org dashboard)

On [Socket → Policies](https://socket.dev/dashboard), set **Critical** / **High** to **Error** so failing alerts block the **Pull Request Alerts** check; use **Warn** while rolling out.

## Tuning this monorepo

- **`triggerPaths`** — PR scans only when root or slice `package.json` / `yarn.lock` change. Adjust if you add new workspace manifests.
- **`projectIgnorePaths`** — add only if Socket should skip ingesting certain subtrees (see Socket docs). Default ignores include `node_modules` and `.yarn`.

After dependency upgrades, re-open the PR or push an empty commit so Socket rescans; export org alerts from the dashboard when triaging (PDF/CSV).

## Optional: CLI scan (no GitHub App)

Use only on a repo **without** the app installed:

1. Org secret **`SOCKET_SECURITY_API_KEY`** — scopes: `full-scans:create`, `full-scans:list`, `diff-scans:create`, `diff-scans:list`, `repo:list`, `repo:create` ([API key doc](https://docs.socket.dev/docs/create-socket-api-key-for-cicd)).
2. Add [`.github/workflows/socket.yml`](https://docs.socket.dev/docs/socket-for-github-actions) from Socket docs (`socketcli --scm github`).

## Local / Composer

- **MCP:** `https://mcp.socket.dev/` (OAuth) — `depscore` for `npm/@local-hosting/waystone@<version>`.
- **CLI:** `socket login` then `socket package score npm @local-hosting/waystone@<version> --markdown`.

## Related

- npm publish: [npmjs-publish.md](./npmjs-publish.md)
- Package scores: [Socket Package Scores](https://docs.socket.dev/docs/package-scores)