import { Octokit } from '@octokit/rest';

export function getOctokit(context: any): Octokit {
  const token = context.secrets?.GITHUB_TOKEN || process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error('GitHub token not provided in vault secrets or environment.');
  }
  return new Octokit({ auth: token });
}
