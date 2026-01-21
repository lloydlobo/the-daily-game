export const games = [
  game({
    id: "hangman",
    name: "Hangman",
    description: "Solve the hidden word by guessing letters one by one.",
    path: "/games/hangman",
    isDaily: true,
  }),
  game({
    id: "scramble",
    name: "Scramble",
    description: "Rearrange the shuffled tiles to reveal the hidden word.",
    path: "/games/scramble",
    isDaily: true,
  }),
  game({
    id: "wordle",
    name: "Wordle",
    description: "Guess the secret 5-letter word in 6 tries, with color clues to help you.",
    path: "/games/wordle",
    isDaily: true,
  }),
  game({
    id: "punchline",
    name: "Punchline",
    description: "Match dad joke setups with their punchlines.",
    path: "/games/punchline",
    isDaily: true,
  }),
] as const satisfies readonly {
  id: string
  name: string
  description: string
  path: `/games/${string}`
  isDaily?: boolean
}[]

export type Game = (typeof games)[number]

export type GameId = Game["id"]

// Locks path to id at the value level.
function game<const T extends { id: string; path: `/games/${T["id"]}` }>(g: T): T {
  return g
}
