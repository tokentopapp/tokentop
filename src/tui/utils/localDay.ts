/** Midnight, in the user's time zone, of the day that lies `daysBack` days before `timestamp`'s. */
export function localDayStart(timestamp: number, daysBack = 0): number {
  const date = new Date(timestamp);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysBack).getTime();
}
