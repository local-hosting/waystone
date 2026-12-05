import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Repository workflows must not embed package credentials. */
const BANNED_IN_WORKFLOWS: RegExp[] = [
  /secrets\.TF_PACKAGES/i,
  /TF_PACKAGES_TOKEN/i,
  /secrets\.GH_PAT/i,
  /secrets\.NPM_TOKEN/i,
  /YARN_NPM_AUTH_TOKEN:\s*\$\{\{\s*secrets\./,
  /NODE_AUTH_TOKEN:\s*\$\{\{\s*secrets\./,
  /token:\s*\$\{\{\s*secrets\./,
  /(NODE_AUTH_TOKEN|YARN_NPM_AUTH_TOKEN|NPM_TOKEN):\s*\$\{\{\s*secrets\.GITHUB_TOKEN/i,
]

export function listRepoPackageTokenViolations(repoRoot: string): string[] {
  const workflowsDir = join(repoRoot, '.github/workflows')
  if (!existsSync(workflowsDir)) {
    return []
  }
  const violations: string[] = []
  for (const name of readdirSync(workflowsDir)) {
    if (!name.endsWith('.yml') && !name.endsWith('.yaml')) continue
    const text = readFileSync(join(workflowsDir, name), 'utf8')
    for (const pattern of BANNED_IN_WORKFLOWS) {
      if (pattern.test(text)) {
        violations.push(`${name}: matches ${pattern}`)
      }
    }
  }
  return violations
}