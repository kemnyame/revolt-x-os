import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { active, unique } from '../hotel/model.js'

// Offline only. The command always creates a fresh database and never opens an
// existing hotel for writes. File objects must be restored separately.
export function restore(backup, destination) {
  if (
    !backup ||
    backup.version !== 1 ||
    !backup.d?.hotel?.length ||
    backup.commits?.at(-1)?.revision !== backup.revision
  )
    throw Error('Unsupported or incomplete backup')
  if (destination !== ':memory:') {
    let f = fs.openSync(destination, 'wx', 0o600)
    fs.closeSync(f)
  }
  const db = new DatabaseSync(destination)
  db.exec('PRAGMA foreign_keys=ON; BEGIN')
  try {
    for (let file of fs
      .readdirSync('drizzle')
      .filter((x) => x.endsWith('.sql'))
      .sort())
      db.exec(fs.readFileSync('drizzle/' + file, 'utf8'))
    for (let c of backup.commits)
      db.prepare(
        'INSERT INTO commits(revision,request,actor,action,at,target,details) VALUES (?,?,?,?,?,?,?)',
      ).run(c.revision, c.request, c.actor, c.action, c.at, c.target, c.details)
    for (let a of backup.access || [])
      db.prepare('INSERT INTO access_logs(actor,at,action) VALUES (?,?,?)').run(a.actor, a.at, a.action)
    const record = db.prepare('INSERT INTO records(id,kind,data,revision,natural_key) VALUES (?,?,?,?,?)'),
      slot = db.prepare('INSERT INTO allocations(slot,record) VALUES (?,?)')
    for (let [k, rows] of Object.entries(backup.d))
      for (let r of rows) {
        if (k !== r.kind || !r.id) throw Error('Invalid record')
        record.run(
          r.id,
          k,
          JSON.stringify(r),
          backup.revision,
          r[unique[k]] ? String(r[unique[k]]).toLowerCase().trim() : null,
        )
        if (k === 'booking' && active(r)) for (let n of r.nights) slot.run(r.room + '@' + n.date, r.id)
      }
    if (
      db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok' ||
      db.prepare('PRAGMA foreign_key_check').all().length
    )
      throw Error('Integrity check failed')
    db.exec('COMMIT')
    const summary = {
      revision: backup.revision,
      records: db.prepare('SELECT COUNT(*) AS n FROM records').get().n,
      allocations: db.prepare('SELECT COUNT(*) AS n FROM allocations').get().n,
    }
    db.close()
    return summary
  } catch (e) {
    db.exec('ROLLBACK')
    db.close()
    if (destination !== ':memory:') fs.unlinkSync(destination)
    throw e
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  let [source, dest] = process.argv.slice(2)
  if (!source || !dest) throw Error('Provide backup.json and a new SQLite filename.')
  console.log(restore(JSON.parse(fs.readFileSync(source, 'utf8')), dest))
}
