import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { listRepoPackageTokenViolations } from './lib/no-repo-package-tokens'

const repoRoot = resolve(import.meta.dirname, '../../../..')

const forbiddenRepoFiles = ['consumer-scopes.json', 'consumer.npmrc.template'] as const

describe('foothold consumer policy', () => {
  it('does not commit desk-level consumer manifests or npmrc templates', () => {
    for (const name of forbiddenRepoFiles) {
      expect(existsSync(resolve(repoRoot, name))).toBe(false)
    }
  })

  it('uses stock foothold install and consumer-install postinstall', () => {
    const pkg = JSON.parse(readFileSync(resolve(repoRoot, 'package.json'), 'utf8')) as {
      scripts?: Record<string, string>
      consumerInstall?: unknown
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }
    expect(pkg.scripts?.['install:deps']).toBeUndefined()
    expect(pkg.scripts?.postinstall).toMatch(/consumer-install/)
    expect(pkg.scripts?.postinstall).toMatch(/fix-geokit-symlinks/)
    expect(pkg.dependencies?.foothold ?? pkg.devDependencies?.foothold).toBeDefined()
    expect(pkg.consumerInstall).toBeUndefined()
  })

  it('does not commit GitHub Packages tokens in workflows (desk/gh auth + github.token only)', () => {
    expect(listRepoPackageTokenViolations(repoRoot)).toEqual([])
  })
})