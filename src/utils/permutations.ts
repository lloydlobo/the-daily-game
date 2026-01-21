import { mulberry32 } from "@/utils/prng"

// ----------------------
// Shuffle + Rejection
// ----------------------

export function seededShuffle<T>(arr: readonly T[], seed: number): T[] {
  const a = [...arr]
  const random = mulberry32(seed)
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function seededDerangement<T>(arr: readonly T[], seed: number): T[] {
  if (arr.length < 2) {
    throw new Error("Derangement is not possible for arrays with less than 2 elements")
  }
  let a: T[] = []
  do {
    a = seededShuffle(arr, seed)
  } while (a.some((value, i) => value === arr[i]))
  return a
}

// ----------------------
// Sattolo
// ----------------------

/** Sattolo's algorithm: O(n) single-cycle derangement. Efficient but biased (single-cycle only). */
export function seededSattoloDerangement<T>(arr: readonly T[], seed: number): T[] {
  const n = arr.length
  if (n < 2) {
    throw new RangeError(`Derangment requires at least 2 elements, got ${n}`)
  }
  const a: T[] = [...arr]
  const random = mulberry32(seed)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * i) // NOTE: excludes i
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// __tests__/permutations.test.ts
//
// // ----------------------
// // Helper: Count cycles
// // ----------------------
// function countCycles<T>(arr: T[]): number {
//   const visited = new Array(arr.length).fill(false);
//   let cycles = 0;
//   for (let i = 0; i < arr.length; i++) {
//     if (!visited[i]) {
//       let j = i;
//       do {
//         visited[j] = true;
//         j = arr.indexOf(arr[j]); // find index of value in original array
//       } while (!visited[j]);
//       cycles++;
//     }
//   }
//   return cycles;
// }

// // ----------------------
// // Test
// // ----------------------
// const original = [1, 2, 3, 4, 5];
// const runs = 10;
// console.log("=== Seeded Derangement (Shuffle + Rejection) ===");
// for (let seed = 1; seed <= runs; seed++) {
//   const d = seededDerangement(original, seed);
//   console.log(d, "fixed points:", d.filter((v, i) => v === original[i]).length);
// }
// console.log("\n=== Seeded Sattolo Derangement ===");
// for (let seed = 1; seed <= runs; seed++) {
//   const s = seededSattoloDerangement(original, seed);
//   console.log(s, "fixed points:", s.filter((v, i) => v === original[i]).length);
// }
