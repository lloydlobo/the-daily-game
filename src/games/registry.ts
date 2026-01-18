export type GameId = "hangman" | "scramble" // TODO: "wordle" | "connections" | "spelling-bee"

export type GameDefinition = {
  id: GameId
  name: string
  description: string
  path: `/games/${GameId}`
  isDaily?: boolean
}

export const games = [
  {
    id: "hangman",
    name: "Hangman",
    description: "Guess the word before you run out of lives",
    path: "/games/hangman",
    isDaily: true,
  },
  {
    id: "scramble",
    name: "Scramble",
    description: "Unscramble the letters to form a word",
    path: "/games/scramble",
    isDaily: true,
  },
] as const satisfies readonly GameDefinition[]

export type Game = (typeof games)[number]
