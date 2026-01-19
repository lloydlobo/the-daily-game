import validWordleWords from "@/data/wordle/valid-wordle-words-frequencies-sorted.txt?raw" // See: https://gist.github.com/kelleyglenn/4a2337865a1504de4ae4aca2bde81f28

export const validWordleWordsSet = new Set(
  validWordleWords
    .split("\n")
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean)
)
