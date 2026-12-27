const WORKFLOW_PATH = '.github/workflows/pages.yml'
const browserJobs = require('./browser-matrix.cjs')
const MAX_CANDIDATES = 5

const succeeded = ({ status, conclusion }) => status === 'completed' && conclusion === 'success'

module.exports = async function verifiedBuild({ github, context, core, artifactName }) {
  if (context.eventName !== 'push' || context.ref !== 'refs/heads/main') return false
  const tree = /^pages-([0-9a-f]{40})-[0-9a-f]{64}$/.exec(artifactName)?.[1]
  if (!tree) return false

  const { actions, git } = github.rest
  const { owner, repo } = context.repo

  const isVerified = async run => {
    if (!succeeded(run) || run.event !== 'pull_request' || run.path !== WORKFLOW_PATH) return false
    if (run.head_repository?.full_name !== `${owner}/${repo}`) return false
    if (!run.pull_requests?.some(pr => pr.base.ref === 'main' && pr.base.sha === context.payload.before &&
      pr.head.sha === run.head_sha)) return false

    const { data: head } = await git.getCommit({ owner, repo, commit_sha: run.head_sha })
    if (head.tree.sha !== tree) return false

    const { data: { jobs } } = await actions.listJobsForWorkflowRun({ owner, repo, run_id: run.id, per_page: 100 })
    const e2e = jobs.filter(job => job.name.startsWith('E2E ('))
    const passed = new Set(e2e.filter(succeeded).map(job => job.name))
    return e2e.length === browserJobs.length && browserJobs.every(job => passed.has(job.name))
  }

  try {
    const { data: { artifacts } } = await actions.listArtifactsForRepo({
      owner, repo, name: artifactName, per_page: MAX_CANDIDATES,
    })
    for (const artifact of artifacts.slice(0, MAX_CANDIDATES)) {
      if (artifact.name !== artifactName || artifact.expired !== false) continue
      const { data: run } = await actions.getWorkflowRun({ owner, repo, run_id: artifact.workflow_run.id })
      if (await isVerified(run)) {
        core.info(`Reusing browser results from ${run.html_url}`)
        return true
      }
    }
    core.info('No matching pull request run. Running the full browser suite.')
  } catch (error) {
    core.warning(`Could not check for a verified build, running the full browser suite: ${error.message}`)
  }
  return false
}
