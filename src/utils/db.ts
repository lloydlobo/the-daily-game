import { get, set, update } from "idb-keyval"
import { getTodayString } from "@/utils/date.ts"

export type GamesTableRow = {
  id: number
  code: string
  name: string
  description: string
}

export type GameResultsTableRow = {
  gameId: number
  date: string // YYYY-MM-DD
  completed: boolean
  win: boolean
  score: number
  createdAt: string // ISO 8601
}

export type GameStatsTableRow = {
  gameId: number
  played: number
  wins: number
  currentStreak: number
  maxStreak: number
  updatedAt?: string // ISO 8601
}

// games table
export type GamesTable = {
  [id: number]: GamesTableRow
}

// game_results table (composite key: "gameId|YYYY-MM-DD")
export type GameResultsTable = {
  [key: string]: GameResultsTableRow
}

// game_stats table
export type GameStatsTable = {
  [gameId: number]: GameStatsTableRow
}

export const idbGamesKey = "games"

export const idbGameResultsKey = "game_results"

export const idbGameStatsKey = "game_stats"

export async function getGames(): Promise<GamesTable | undefined> {
  return await get(idbGamesKey)
}

export async function getGameResults(): Promise<GameResultsTable | undefined> {
  return await get(idbGameResultsKey)
}

export async function getGameStats(): Promise<GameStatsTable | undefined> {
  return await get(idbGameStatsKey)
}

export function getTodayGameResultKey(gameId: number) {
  return `${gameId}|${getTodayString()}`
}

export async function getGameMetadata<T>(gameCode: string, gameId: number): Promise<T | null> {
  const metadataKey = `game_metadata_${gameCode}`
  const rows: Record<string, T> = (await get(metadataKey)) || {}
  const key = getTodayGameResultKey(gameId)
  return rows[key] ?? null
}

export async function saveGameMetadata<T>(gameCode: string, gameId: number, data: T): Promise<void> {
  const metadataKey = `game_metadata_${gameCode}`
  const key = getTodayGameResultKey(gameId)
  await update(metadataKey, (rows: Record<string, T> = {}) => {
    rows[key] = data
    return rows
  })
}

export const GAMES_DB: GamesTable = {
  1: { id: 1, code: "wordle", name: "Wordle", description: "Guess the hidden 5-letter word in 6 tries" },
  2: { id: 2, code: "connections", name: "Connections", description: "Group words that share a common thread." },
  3: {
    id: 3,
    code: "spelling-bee",
    name: "Spelling Bee",
    description: "How many words can you make with 7 letters?",
  },
}

export const GAMES_DB_BY_CODE: {
  [p: string]: GamesTableRow
} = Object.fromEntries(
  Object.values(GAMES_DB).map(function (g: GamesTableRow) {
    return [g.code, g]
  })
)

export async function initDB(): Promise<void> {
  if (!(await getGames())) {
    await set(idbGamesKey, GAMES_DB)
  }
  if (!(await getGameResults())) {
    await set(idbGameResultsKey, {})
  }
  if (!(await getGameStats())) {
    await set(idbGameStatsKey, {})
  }
  console.info("Initialized DB")
}

export async function insertGameResult(gameId: number, { win, score }: { win: boolean; score: number }): Promise<void> {
  const rowKey = getTodayGameResultKey(gameId)
  const date = getTodayString()

  await update(idbGameResultsKey, (rows: GameResultsTable = {}) => {
    if (rows[rowKey]) return rows

    rows[rowKey] = {
      gameId,
      date,
      completed: true,
      win,
      score,
      createdAt: new Date().toISOString(),
    }

    return rows
  })
}

export async function updateGameStats(gameId: number, win: boolean): Promise<void> {
  await update(idbGameStatsKey, (stats: GameStatsTable = {}) => {
    const s = stats[gameId] ?? {
      gameId,
      played: 0,
      wins: 0,
      currentStreak: 0,
      maxStreak: 0,
    }

    s.played += 1

    if (win) {
      s.wins += 1
      s.currentStreak += 1
      s.maxStreak = Math.max(s.maxStreak, s.currentStreak)
    } else {
      s.currentStreak = 0
    }

    s.updatedAt = new Date().toISOString()
    stats[gameId] = s
    return stats
  })
}

export async function getTodayResult(gameId: number): Promise<GameResultsTableRow | null> {
  const rows = await getGameResults()
  const rowKey = getTodayGameResultKey(gameId)
  return rows?.[rowKey] ?? null
}

export async function getGameLoaderData(code: string): Promise<{
  game: GamesTableRow
  todayResult: GameResultsTableRow | null
}> {
  const game = GAMES_DB_BY_CODE[code]
  if (!game) throw new Error(`Game not found: ${code}`)

  const todayResult = await getTodayResult(game.id)
  return { game, todayResult }
}
