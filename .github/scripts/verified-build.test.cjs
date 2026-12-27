const { test } = require('node:test')
const assert = require('node:assert/strict')
const verifiedBuild = require('./verified-build.cjs')
const browserJobs = require('./browser-matrix.cjs')

const TREE = 'a'.repeat(40)
const OTHER_TREE = 'b'.repeat(40)
const HEAD_SHA = 'c'.repeat(40)
const BASE_SHA = 'e'.repeat(40)
const MERGE_SHA = 'f'.repeat(40)
const NAME = `pages-${TREE}-${'d'.repeat(64)}`
const RUN_URL = 'https://github.com/octo/site/actions/runs/7'

const artifact = over => ({ name: NAME, expired: false, workflow_run: { id: 7 }, ...over })
const mergedPR = {
  merged_at: '2026-12-27T04:39:27Z',
  merge_commit_sha: MERGE_SHA,
  base: { ref: 'main', sha: BASE_SHA },
  head: { sha: HEAD_SHA, repo: { full_name: 'octo/site' } },
}
const goodRun = {
  id: 7,
  status: 'completed',
  conclusion: 'success',
  event: 'pull_request',
  path: '.github/workflows/pages.yml',
  head_sha: HEAD_SHA,
  head_repository: { full_name: 'octo/site' },
  pull_requests: [],
  html_url: RUN_URL,
}
const job = (name, conclusion = 'success', status = 'completed') => ({ name, conclusion, status })
const [firstShard, ...remainingShards] = browserJobs.map(({ name }) => job(name))
const goodJobs = [
  job('CI'),
  firstShard,
  ...remainingShards,
  job('Deploy to GitHub Pages', 'skipped'),
]

async function check({
  artifacts = [artifact()], runs = { 7: goodRun }, tree = TREE, jobs = goodJobs,
  context = {}, artifactName = NAME, pulls = [mergedPR], failing,
} = {}) {
  const requests = []
  const logs = []
  const endpoint = (name, respond) => async params => {
    requests.push(name)
    assert.equal(`${params.owner}/${params.repo}`, 'octo/site')
    if (name === failing) throw new Error('HTTP 500')
    return { data: respond(params) }
  }
  const reuse = await verifiedBuild({
    github: {
      rest: {
        repos: {
          listPullRequestsAssociatedWithCommit: endpoint('listPullRequestsAssociatedWithCommit', ({ commit_sha }) => {
            assert.equal(commit_sha, MERGE_SHA)
            return pulls
          }),
        },
        actions: {
          listArtifactsForRepo: endpoint('listArtifactsForRepo', ({ name }) => {
            assert.equal(name, artifactName)
            return { artifacts }
          }),
          getWorkflowRun: endpoint('getWorkflowRun', ({ run_id }) => runs[run_id]),
          listJobsForWorkflowRun: endpoint('listJobsForWorkflowRun', () => ({ jobs })),
        },
        git: {
          getCommit: endpoint('getCommit', ({ commit_sha }) => {
            assert.equal(commit_sha, HEAD_SHA)
            return { tree: { sha: tree } }
          }),
        },
      },
    },
    context: {
      eventName: 'push', ref: 'refs/heads/main', repo: { owner: 'octo', repo: 'site' },
      sha: MERGE_SHA, payload: { before: BASE_SHA }, ...context,
    },
    core: { info: line => logs.push(line), warning: line => logs.push(line) },
    artifactName,
  })
  return { reuse, requests, logs }
}

const run = over => ({ runs: { 7: { ...goodRun, ...over } } })

test('each browser covers all three suites with a complete set of shards', () => {
  for (const project of ['mobile-chromium', 'desktop-chromium', 'mobile-webkit']) {
    for (const suite of ['learning', 'journeys', 'street']) {
      const jobs = browserJobs.filter(job => job.project === project && job.suite === suite)
      assert.ok(jobs.length)
      const weights = jobs[0].weights.split(':').map(Number)
      assert.equal(weights.length, jobs.length)
      assert.ok(weights.every(weight => Number.isInteger(weight) && weight > 0))
      assert.deepEqual(jobs.map(job => job.shard), weights.map((_, i) => `${i + 1}/${weights.length}`))
    }
  }
})

test('finds a merged PR from the pushed commit even when the run no longer lists it', async () => {
  const { reuse, logs } = await check()
  assert.equal(reuse, true)
  assert.ok(logs.some(line => line.includes(RUN_URL)))
})

test('skips a rejected candidate and reuses a later valid one', async () => {
  const { reuse } = await check({
    artifacts: [artifact({ workflow_run: { id: 8 } }), artifact()],
    runs: { 7: goodRun, 8: { ...goodRun, id: 8, event: 'push' } },
  })
  assert.equal(reuse, true)
})

const rejected = {
  'expired artifact': { artifacts: [artifact({ expired: true })] },
  'artifact without expiry state': { artifacts: [artifact({ expired: undefined })] },
  'artifact with another name': { artifacts: [artifact({ name: `${NAME}0` })] },
  'artifact without a run': { artifacts: [artifact({ workflow_run: null })] },
  'failed run': run({ conclusion: 'failure' }),
  'cancelled run': run({ conclusion: 'cancelled' }),
  'run in progress': run({ status: 'in_progress', conclusion: null }),
  'push run': run({ event: 'push' }),
  'manual run': run({ event: 'workflow_dispatch' }),
  'pull_request_target run': run({ event: 'pull_request_target' }),
  'other workflow': run({ path: '.github/workflows/public.yml' }),
  'fork head': run({ head_repository: { full_name: 'fork/site' } }),
  'deleted head repository': run({ head_repository: null }),
  'missing pull request': { pulls: [] },
  'unmerged pull request': { pulls: [{ ...mergedPR, merged_at: null }] },
  'another merge commit': { pulls: [{ ...mergedPR, merge_commit_sha: OTHER_TREE }] },
  'fork pull request': { pulls: [{ ...mergedPR, head: { sha: HEAD_SHA, repo: { full_name: 'fork/site' } } }] },
  'outdated base': { context: { payload: { before: OTHER_TREE } } },
  'another target': { pulls: [{ ...mergedPR, base: { ref: 'dev', sha: BASE_SHA } }] },
  'different pull request head': run({ head_sha: OTHER_TREE }),
  'different head tree': { tree: OTHER_TREE },
  'only the CI smoke checks ran': { jobs: [job('CI'), job('e2e', 'skipped')] },
  'missing shard': { jobs: remainingShards },
  'duplicate shard': { jobs: [remainingShards[0], ...remainingShards] },
  'one skipped browser job': { jobs: [job(firstShard.name, 'skipped'), ...remainingShards] },
  'one failed browser job': { jobs: [job(firstShard.name, 'failure'), ...remainingShards] },
  'one unfinished browser job': { jobs: [job(firstShard.name, null, 'in_progress'), ...remainingShards] },
}
for (const [name, scenario] of Object.entries(rejected)) {
  test(`rejects: ${name}`, async () => {
    assert.equal((await check(scenario)).reuse, false)
  })
}

const ineligible = {
  'pull request': { context: { eventName: 'pull_request', ref: 'refs/pull/7/merge' } },
  'manual run on main': { context: { eventName: 'workflow_dispatch' } },
  'push to another branch': { context: { ref: 'refs/heads/feature' } },
  'push to a tag named main': { context: { ref: 'refs/tags/main' } },
  'empty key': { artifactName: '' },
  'default artifact name': { artifactName: 'github-pages' },
  'key without a build hash': { artifactName: `pages-${TREE}-` },
}
for (const [name, scenario] of Object.entries(ineligible)) {
  test(`makes no request for: ${name}`, async () => {
    const { reuse, requests } = await check(scenario)
    assert.equal(reuse, false)
    assert.deepEqual(requests, [])
  })
}

for (const failing of ['listArtifactsForRepo', 'listPullRequestsAssociatedWithCommit', 'getWorkflowRun', 'getCommit', 'listJobsForWorkflowRun']) {
  test(`rejects when ${failing} fails`, async () => {
    const { reuse, requests } = await check({ failing })
    assert.equal(reuse, false)
    assert.ok(requests.includes(failing))
  })
}

test('makes one request when nothing matches', async () => {
  const { reuse, requests } = await check({ artifacts: [] })
  assert.equal(reuse, false)
  assert.equal(requests.length, 1)
})

test('inspects at most five candidates', async () => {
  const { reuse, requests } = await check({
    artifacts: Array.from({ length: 50 }, () => artifact()), ...run({ conclusion: 'failure' }),
  })
  assert.equal(reuse, false)
  assert.equal(requests.filter(name => name === 'getWorkflowRun').length, 5)
})
