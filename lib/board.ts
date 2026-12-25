/**
 * What a group board loads: today's check-ins, plus every excuse from the open week
 * still waiting for a ruling. An unruled excuse counts as approved when the week
 * closes, so the group has to be able to see it until then.
 */
export function boardFilter(today: string, openWeekStart: string): string {
  return `day.eq.${today},and(type.eq.excuse,excuse_status.eq.pending,day.gte.${openWeekStart})`;
}
