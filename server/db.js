import { promises as fs } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data')
export const DB_PATH = path.join(DATA_DIR, 'db.json')
export const THUMB_DIR = path.join(DATA_DIR, 'thumbs')

const empty = () => ({ users: [], sessions: [], setups: [], oauthStates: [] })

let writeQueue = Promise.resolve()

export async function ensureStore() {
  await fs.mkdir(THUMB_DIR, { recursive: true })
  try {
    await fs.access(DB_PATH)
  } catch {
    await fs.writeFile(DB_PATH, JSON.stringify(empty(), null, 2))
  }
}

export async function readDb() {
  await ensureStore()
  const raw = await fs.readFile(DB_PATH, 'utf8')
  try {
    const parsed = JSON.parse(raw)
    return {
      users: parsed.users || [],
      sessions: parsed.sessions || [],
      setups: parsed.setups || [],
      oauthStates: parsed.oauthStates || [],
    }
  } catch {
    return empty()
  }
}

export function writeDb(db) {
  writeQueue = writeQueue.then(async () => {
    await ensureStore()
    const tmp = `${DB_PATH}.tmp`
    await fs.writeFile(tmp, JSON.stringify(db, null, 2))
    await fs.rename(tmp, DB_PATH)
  })
  return writeQueue
}

export async function updateDb(mutator) {
  const db = await readDb()
  const result = await mutator(db)
  await writeDb(db)
  return result
}
