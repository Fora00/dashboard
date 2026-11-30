// Reports quiz bias per Learning course: share of questions whose right option is the
// strictly longest (and tied-longest, which is what courses.test.ts measures), and the
// number of explanations under 6 words.
//   npm run learning:bias            technical courses
//   npm run learning:bias -- all     every course
import { createServer } from 'vite'

const ids = process.argv[2] === 'all' ? null : ['backend-interview-lab', 'python-path', 'databases-path', 'api-path']
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { courses } = await server.ssrLoadModule('/src/projects/learning/courses/index.ts')
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '-')
  for (const c of courses) {
    if (ids && !ids.includes(c.id)) continue
    let n = 0
    let strict = 0
    let tied = 0
    let shortest = 0
    let short = 0
    for (const m of c.modules)
      for (const q of m.quiz) {
        n++
        const len = q.options.map((o) => o.length)
        const max = Math.max(...len)
        if (len[q.answer] === max) {
          tied++
          if (len.filter((l) => l === max).length === 1) strict++
        }
        const min = Math.min(...len)
        if (len[q.answer] === min && len.filter((l) => l === min).length === 1) shortest++
        if (q.explanation.trim().split(/\s+/).length < 6) short++
      }
    console.log(
      `${c.id.padEnd(24)} questions ${String(n).padStart(4)}  longest(strict) ${pct(strict, n).padStart(4)}  longest(tie-incl) ${pct(tied, n).padStart(4)}  shortest(strict) ${pct(shortest, n).padStart(4)}  explanations<6w ${short}`,
    )
  }
} finally {
  await server.close()
}
