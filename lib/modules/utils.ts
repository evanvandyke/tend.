import { differenceInCalendarDays, startOfDay } from 'date-fns';
import type { ModuleTaskTemplate } from './types';

export function isInWindow(
  today: Date,
  task: ModuleTaskTemplate,
  frostDates?: { lastSpringFrost: Date; firstFallFrost: Date }
): boolean {
  if (!task.windowStart || !task.windowEnd) return true; // always active

  const year = today.getFullYear();
  const start = new Date(year, task.windowStart.month - 1, task.windowStart.day);
  const end = new Date(year, task.windowEnd.month - 1, task.windowEnd.day);

  // Handle windows that span year boundary (e.g., Dec 1 - Feb 28)
  if (start > end) {
    return today >= start || today <= end;
  }

  return today >= start && today <= end;
}

export function getRecentlyClosedTasks(
  today: Date,
  tasks: ModuleTaskTemplate[],
  lookbackDays = 30
): { task: ModuleTaskTemplate; closedOn: Date }[] {
  const day = startOfDay(today);
  const results = [];

  for (const task of tasks) {
    if (!task.windowStart || !task.windowEnd || isInWindow(day, task)) continue;

    const { month, day: endDay } = task.windowEnd;
    const closedOn = new Date(day.getFullYear(), month - 1, endDay);
    if (closedOn >= day) closedOn.setFullYear(day.getFullYear() - 1);

    const daysAgo = differenceInCalendarDays(day, closedOn);
    if (daysAgo >= 1 && daysAgo <= lookbackDays) results.push({ task, closedOn });
  }

  return results.sort((a, b) => b.closedOn.getTime() - a.closedOn.getTime());
}
