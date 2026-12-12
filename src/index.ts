import { tool, z, type PluginContext, type PluginExports } from '@hivekeep/sdk'
import { getOctokit } from './services/github.ts'
import { GitWorktreeManager } from './services/worktree.ts'
import { join } from 'node:path'

export default function githubPlugin(ctx: PluginContext): PluginExports {
  const repoRoot = process.cwd();
  const workspacesDir = join(repoRoot, '.git', 'workspaces');
  const worktreeManager = new GitWorktreeManager(repoRoot, workspacesDir);

  return {
    tools: {
      github_repos: {
        availability: ['main', 'sub-agent'],
        label: 'GitHub Repositories',
        create: () =>
          tool({
            description: 'List or inspect GitHub repositories',
            inputSchema: z.object({
              action: z.enum(['list', 'get']).describe('Action to perform'),
              owner: z.string().optional().describe('Repository owner'),
              repo: z.string().optional().describe('Repository name'),
            }),
            execute: async ({ action, owner, repo }) => {
              const octokit = getOctokit(ctx);
              if (action === 'list') {
                const { data } = await octokit.repos.listForAuthenticatedUser({ sort: 'updated' });
                return { success: true, count: data.length, items: data.map(r => ({ name: r.name, full_name: r.full_name, private: r.private, url: r.html_url, stars: r.stargazers_count })) };
              } else if (action === 'get' && owner && repo) {
                const { data } = await octokit.repos.get({ owner, repo });
                return { success: true, repo: { name: data.name, description: data.description, stars: data.stargazers_count, forks: data.forks_count, url: data.html_url } };
              }
              return { success: false, error: 'Invalid action or missing parameters' };
            },
          }),
      },
      github_issues: {
        availability: ['main', 'sub-agent'],
        label: 'GitHub Issues',
        create: () =>
          tool({
            description: 'List or create GitHub issues',
            inputSchema: z.object({
              action: z.enum(['list', 'create']).describe('Action to perform'),
              owner: z.string().describe('Repository owner'),
              repo: z.string().describe('Repository name'),
              title: z.string().optional().describe('Issue title'),
              body: z.string().optional().describe('Issue body'),
              state: z.string().optional().describe('Issue state'),
            }),
            execute: async ({ action, owner, repo, title, body, state }) => {
              const octokit = getOctokit(ctx);
              if (action === 'list') {
                const { data } = await octokit.issues.listForRepo({ owner, repo, state: (state as any) || 'open' });
                return { success: true, count: data.length, items: data.map(i => ({ number: i.number, title: i.title, state: i.state, user: i.user?.login, url: i.html_url })) };
              } else if (action === 'create' && title) {
                const { data } = await octokit.issues.create({ owner, repo, title, body });
                return { success: true, issue: { number: data.number, title: data.title, url: data.html_url } };
              }
              return { success: false, error: 'Invalid action or missing parameters' };
            },
          }),
      },
      github_pulls: {
        availability: ['main', 'sub-agent'],
        label: 'GitHub Pull Requests',
        create: () =>
          tool({
            description: 'List or get GitHub pull requests',
            inputSchema: z.object({
              action: z.enum(['list', 'get']).describe('Action to perform'),
              owner: z.string().describe('Repository owner'),
              repo: z.string().describe('Repository name'),
              pull_number: z.number().optional().describe('Pull request number'),
              state: z.string().optional().describe('Pull request state'),
            }),
            execute: async ({ action, owner, repo, pull_number, state }) => {
              const octokit = getOctokit(ctx);
              if (action === 'list') {
                const { data } = await octokit.pulls.list({ owner, repo, state: (state as any) || 'open' });
                return { success: true, count: data.length, items: data.map(p => ({ number: p.number, title: p.title, state: p.state, user: p.user?.login, url: p.html_url })) };
              } else if (action === 'get' && pull_number) {
                const { data } = await octokit.pulls.get({ owner, repo, pull_number });
                return { success: true, pull: { number: data.number, title: data.title, state: data.state, merged: data.merged, additions: data.additions, deletions: data.deletions, url: data.html_url } };
              }
              return { success: false, error: 'Invalid action or missing parameters' };
            },
          }),
      },
      github_actions: {
        availability: ['main', 'sub-agent'],
        label: 'GitHub Actions',
        create: () =>
          tool({
            description: 'List GitHub workflows and runs',
            inputSchema: z.object({
              action: z.enum(['list_workflows', 'list_runs']).describe('Action to perform'),
              owner: z.string().describe('Repository owner'),
              repo: z.string().describe('Repository name'),
              workflow_id: z.union([z.string(), z.number()]).optional().describe('Workflow ID or filename'),
            }),
            execute: async ({ action, owner, repo, workflow_id }) => {
              const octokit = getOctokit(ctx);
              if (action === 'list_workflows') {
                const { data } = await octokit.actions.listRepoWorkflows({ owner, repo });
                return { success: true, count: data.total_count, items: data.workflows.map(w => ({ id: w.id, name: w.name, state: w.state, path: w.path })) };
              } else if (action === 'list_runs' && workflow_id) {
                const { data } = await octokit.actions.listWorkflowRuns({ owner, repo, workflow_id });
                return { success: true, count: data.total_count, items: data.workflow_runs.map(r => ({ id: r.id, status: r.status, conclusion: r.conclusion, head_branch: r.head_branch, url: r.html_url })) };
              }
              return { success: false, error: 'Invalid action or missing parameters' };
            },
          }),
      },
      github_commits: {
        availability: ['main', 'sub-agent'],
        label: 'GitHub Commits',
        create: () =>
          tool({
            description: 'List repository commits',
            inputSchema: z.object({
              action: z.literal('list').describe('Action to perform'),
              owner: z.string().describe('Repository owner'),
              repo: z.string().describe('Repository name'),
              ref: z.string().optional().describe('Branch or commit ref'),
            }),
            execute: async ({ action, owner, repo, ref }) => {
              const octokit = getOctokit(ctx);
              if (action === 'list') {
                const { data } = await octokit.repos.listCommits({ owner, repo, sha: ref });
                return { success: true, count: data.length, items: data.map(c => ({ sha: c.sha, message: c.commit.message, author: c.commit.author?.name, url: c.html_url })) };
              }
              return { success: false, error: 'Invalid action' };
            },
          }),
      },
      github_gists: {
        availability: ['main', 'sub-agent'],
        label: 'GitHub Gists',
        create: () =>
          tool({
            description: 'List user gists',
            inputSchema: z.object({
              action: z.literal('list').describe('Action to perform'),
              gist_id: z.string().optional().describe('Gist ID'),
            }),
            execute: async ({ action }) => {
              const octokit = getOctokit(ctx);
              if (action === 'list') {
                const { data } = await octokit.gists.list();
                return { success: true, count: data.length, items: data.map(g => ({ id: g.id, description: g.description, public: g.public, url: g.html_url })) };
              }
              return { success: false, error: 'Invalid action' };
            },
          }),
      },
      github_worktree: {
        availability: ['main', 'sub-agent'],
        label: 'Agent Git Worktree',
        create: () =>
          tool({
            description: 'Provision or remove an isolated Git worktree for an agent workspace',
            inputSchema: z.object({
              action: z.enum(['create', 'remove']).describe('Worktree action'),
              agentId: z.string().describe('Unique agent ID'),
              baseBranch: z.string().optional().describe('Base branch for worktree'),
            }),
            execute: async ({ action, agentId, baseBranch }) => {
              if (action === 'create') {
                const path = worktreeManager.createAgentWorktree(agentId, baseBranch || 'master');
                return { success: true, worktreePath: path };
              } else {
                worktreeManager.removeAgentWorktree(agentId);
                return { success: true, message: `Worktree for agent ${agentId} removed.` };
              }
            },
          }),
      },
    },
    async activate() {
      ctx.log.info('hivekeep-github plugin activated with native worktree support');
    },
    async deactivate() {
      ctx.log.info('hivekeep-github plugin deactivated');
    },
  };
}
