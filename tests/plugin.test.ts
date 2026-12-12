import { describe, expect, it } from 'bun:test'
import plugin from '../dist/index.js'

describe('hivekeep-github plugin', () => {
  it('registers all required GitHub tools', () => {
    const ctx = {
      config: {},
      log: { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} },
      storage: { get: async () => null, set: async () => {} },
      secrets: { GITHUB_TOKEN: 'fake-token' }
    }
    const exports = plugin(ctx as any)
    expect(exports.tools).toBeDefined()
    expect(Object.keys(exports.tools!).sort()).toEqual([
      'github_actions',
      'github_commits',
      'github_gists',
      'github_issues',
      'github_pulls',
      'github_repos'
    ])
  })
})
