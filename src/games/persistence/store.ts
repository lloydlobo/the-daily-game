import { get, update } from "idb-keyval"

export async function readPersisted<T>(key: string): Promise<T | null> {
  const tableKey = "game:persistence"
  const rows: Record<string, T> = (await get(tableKey)) || {}
  return rows[key] ?? null
}

export async function writePersisted<T>(key: string, state: T): Promise<void> {
  const tableKey = "game:persistence"
  await update(tableKey, (rows: Record<string, T> = {}) => {
    rows[key] = state
    return rows
  })
}
