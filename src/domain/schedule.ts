import type { DayType } from './types';

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  weekday: 'short',
  day: 'numeric',
});

export function getDayType(date: Date, holidayOverride = false): DayType {
  if (holidayOverride) return 'HOLIDAY';
  const parts = formatter.formatToParts(date);
  const weekday = parts.find((part) => part.type === 'weekday')?.value;
  const day = Number(parts.find((part) => part.type === 'day')?.value);
  if (weekday === 'Sat') return Math.ceil(day / 7) === 3 ? 'THIRD_SATURDAY_HOLIDAY' : 'SATURDAY';
  if (weekday === 'Sun') return 'SUNDAY';
  return 'WEEKDAY';
}

export function isThirdSaturday(date: Date): boolean {
  return getDayType(date) === 'THIRD_SATURDAY_HOLIDAY';
}
