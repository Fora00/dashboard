import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'

// Weekly check of the dependencies (crawl.yml, job audit): one warning in the Actions run when npm knows a high or
// critical vulnerability. It always exits 0. Runs from the lockfile alone, nothing is installed. By hand:
// node scripts/ci-audit.mjs

function audit() {
  try {
    return execFileSync('npm', ['audit', '--package-lock-only', '--json'], { encoding: 'utf8', maxBuffer: 1 << 26 })
  } catch (err) {
    return err.stdout ?? '' // npm exits 1 when it finds something: the report is still there
  }
}

const say = (title, text, warn) => {
  console.log(warn ? `::warning title=${title}::${text}` : `${title}: ${text}`)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${title}\n${text}\n`)
}

let report
try {
  report = JSON.parse(audit())
} catch {
  report = {}
}
const found = report.metadata?.vulnerabilities
if (!found) say('Dependencies not checked', 'npm audit gave no answer; the next run tries again', true)
else {
  const names = Object.values(report.vulnerabilities)
    .filter((v) => v.severity === 'high' || v.severity === 'critical')
    .map((v) => `${v.name} (${v.severity})`)
  if (names.length > 0) say('Dependencies to update', `${names.join(', ')}. On the Mac: npm audit fix`, true)
  else say('Dependencies', `no high or critical vulnerability (${found.total} lesser ones)`, false)
}
