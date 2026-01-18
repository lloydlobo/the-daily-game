import { get, update } from "idb-keyval"

export async function readStats<T>(key: string): Promise<T | null> {
  const tableKey = "game:stats"
  const rows: Record<string, T> = (await get(tableKey)) || {}
  return rows[key] ?? null
}

export async function writeStats<T>(key: string, state: T): Promise<void> {
  const tableKey = "game:stats"
  await update(tableKey, (rows: Record<string, T> = {}) => {
    rows[key] = state
    return rows
  })
}
