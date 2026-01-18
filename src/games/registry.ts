export const games = [
  game({
    id: "hangman",
    name: "Hangman",
    description: "Guess the word before you run out of lives",
    path: "/games/hangman",
    isDaily: true,
  }),
  game({
    id: "scramble",
    name: "Scramble",
    description: "Unscramble the letters to form a word",
    path: "/games/scramble",
    isDaily: true,
  }),
  // game({ id: "wordle", name: "Wordle", description: "Guess the word", path: "/games/wordle", isDaily: true }),
  // game({
  //   id: "connections",
  //   name: "Connections",
  //   description: "Guess the word",
  //   path: "/games/connections",
  //   isDaily: true,
  // }),
  // game({
  //   id: "spelling-bee",
  //   name: "Spelling Bee",
  //   description: "Guess the word",
  //   path: "/games/spelling-bee",
  //   isDaily: true,
  // }),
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

// export type GameId = "hangman" | "scramble" // TODO: "wordle" | "connections" | "spelling-bee"

// export type GameDefinition = {
//   id: GameId
//   name: string
//   description: string
//   path: `/games/${GameId}`
//   isDaily?: boolean
// }

// export const games = [
//   {
//     id: "hangman",
//     name: "Hangman",
//     description: "Guess the word before you run out of lives",
//     path: "/games/hangman",
//     isDaily: true,
//   },
//   {
//     id: "scramble",
//     name: "Scramble",
//     description: "Unscramble the letters to form a word",
//     path: "/games/scramble",
//     isDaily: true,
//   },
// ] as const satisfies readonly GameDefinition[]

// export type Game = (typeof games)[number]
