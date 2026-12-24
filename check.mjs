// Stops anything private from being published with this project. Runs before every build.
import fs from 'node:fs'
import path from 'node:path'

const SKIP = new Set(['node_modules', 'dist', '.git']), bad = []
const FILES = /(^|\/)(\.env(\..*)?|.*\.(sqlite3?|db|pem|key|pfx|p12|log|bak|zip))$/i
const TEXT = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
  [/\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|sk_live_\w+|AKIA[0-9A-Z]{16})\b/, 'an access key'],
  [/\bAPP_KEY\s*=|\b(password|secret|token)\s*[:=]\s*['"][^'"]{8,}['"]/i, 'a password or secret'],
  [/[A-Z]:\\Users\\(?!Public)\w+/i, 'a personal folder name'],
]
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (SKIP.has(e.name) ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name).replaceAll('\\', '/')]))
for (const f of walk('.')) {
  if (FILES.test(f)) bad.push(`${f}: this kind of file doesn't belong here`)
  const t = fs.readFileSync(f)
  if (f !== 'check.mjs' && !t.includes(0)) for (const [re, what] of TEXT) if (re.test(t.toString())) bad.push(`${f}: looks like ${what}`)
}
const v = [JSON.parse(fs.readFileSync('app/package.json')).version, JSON.parse(fs.readFileSync('package.json')).version]
if (v[0] !== v[1]) bad.push(`The versions differ: app/package.json has ${v[0]}, package.json has ${v[1]}`)
if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
console.log('Nothing private found.')
