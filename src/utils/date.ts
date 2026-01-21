declare const ISO_DATE: unique symbol

export type ISODate = `${string}-${string}-${string}` & {
  readonly [ISO_DATE]: true // readonly __brand: unique symbol
}

function brandISODate(value: string): ISODate {
  return value as ISODate
}

export function getTodayISOString(): ISODate {
  return brandISODate(new Date().toISOString().split("T")[0])
}

export function parseISODate(value: string): ISODate | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  return brandISODate(value)
}

export function getDailySeed(date: ISODate): number {
  return date
    .split("-")
    .map(Number)
    .reduce((a, b) => a * 100 + b, 0)
}
