export function getTodayISOString(): string {
  return new Date().toISOString().split("T")[0]
}

export function getDailySeed(date: string): number {
  return date
    .split("-")
    .map(Number)
    .reduce((a, b) => a * 100 + b, 0)
}
