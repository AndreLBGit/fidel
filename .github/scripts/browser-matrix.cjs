const groups = [
  ['mobile-webkit', 'journeys', [3, 1, 5, 2, 9]],
  ['mobile-webkit', 'learning', [1, 1]],
  ['mobile-webkit', 'street', [3, 4]],
  ['mobile-chromium', 'street', [2, 2, 3]],
  ['desktop-chromium', 'street', [3, 4]],
  ['mobile-chromium', 'journeys', [4, 16]],
  ['desktop-chromium', 'journeys', [4, 16]],
  ['mobile-chromium', 'learning', [1]],
  ['desktop-chromium', 'learning', [1]],
]

const jobs = groups.flatMap(([project, suite, weights]) =>
  weights.map((_, index) => {
    const shard = `${index + 1}/${weights.length}`
    return { project, suite, shard, weights: weights.join(':'), name: `E2E (${project}, ${suite}) ${shard}` }
  })
)

module.exports = jobs
if (require.main === module) console.log(JSON.stringify({ include: jobs }))
