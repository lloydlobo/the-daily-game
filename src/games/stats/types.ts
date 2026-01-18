// Stats are written exactly once per day, when the game ends.  Not:[On every
// guess, On hydrate, On render] Only when:[game.isOver === true; And only if:
// stats.lastPlayedDate !== today] This prevents double-counting on refresh.
export type Stats = {
  gamesPlayed: number
  gamesWon: number
  currentStreak: number
  maxStreak: number
  lastPlayedDate?: string
}
