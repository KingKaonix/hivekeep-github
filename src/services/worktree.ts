import { execSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export interface WorktreeManager {
  createAgentWorktree(agentId: string, baseBranch?: string): string;
  removeAgentWorktree(agentId: string): void;
}

export class GitWorktreeManager implements WorktreeManager {
  constructor(private repoRoot: string, private workspacesDir: string) {
    if (!existsSync(workspacesDir)) {
      mkdirSync(workspacesDir, { recursive: true });
    }
  }

  createAgentWorktree(agentId: string, baseBranch = 'master'): string {
    const worktreePath = join(this.workspacesDir, `agent-${agentId}`);
    if (existsSync(worktreePath)) {
      return worktreePath;
    }
    const branchName = `agent-work-${agentId}-${Date.now()}`;
    try {
      execSync(`git worktree add -b ${branchName} ${worktreePath} ${baseBranch}`, {
        cwd: this.repoRoot,
        stdio: 'inherit',
      });
    } catch (e) {
      execSync(`git worktree add ${worktreePath} ${baseBranch}`, {
        cwd: this.repoRoot,
        stdio: 'inherit',
      });
    }
    return worktreePath;
  }

  removeAgentWorktree(agentId: string): void {
    const worktreePath = join(this.workspacesDir, `agent-${agentId}`);
    if (existsSync(worktreePath)) {
      try {
        execSync(`git worktree remove --force ${worktreePath}`, {
          cwd: this.repoRoot,
          stdio: 'inherit',
        });
      } catch (e) {
        // ignore
      }
    }
  }
}
