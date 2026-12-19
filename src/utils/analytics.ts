import { DistractionCategory, SessionRecord, SessionType } from '../types/pomodoro';
import { formatLocalDate, splitSessionByLocalDate } from './time';

export interface AnalyticsFilter {
  startDate: string; // YYYY-MM-DD or ''
  endDate: string; // YYYY-MM-DD or ''
  taskTag: string; // '' for all
  sessionType: SessionType | 'all';
}

export interface KpiMetrics {
  totalFocusSec: number;
  sessionsCompleted: number;
  totalFocusSessions: number;
  completionRate: number; // 0–100
  currentStreak: number;
  longestStreak: number;
  avgSessionLengthSec: number;
  avgInterruptionsPerSession: number;
  overlapAdjustedSec: number;
}

export interface DailyPoint {
  date: string;
  minutes: number;
}

export interface TrendPoint {
  label: string;
  minutes: number;
}

export interface HeatmapCell {
  date: string;
  minutes: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface TagBreakdownItem {
  tag: string;
  color: string;
  minutes: number;
  count: number;
  percentage: number;
}

export interface EnergyPoint {
  date: string;
  avgBefore: number | null;
  avgAfter: number | null;
}

export interface AnalyticsSummary {
  kpis: KpiMetrics;
  dailyFocus: DailyPoint[];
  weeklyTrends: TrendPoint[];
  monthlyTrends: TrendPoint[];
  heatmap: HeatmapCell[];
  byHourOfDay: Array<{ hour: number; label: string; minutes: number }>;
  byDayOfWeek: Array<{ dayIndex: number; label: string; minutes: number }>;
  byTaskTag: TagBreakdownItem[];
  interruptionCategories: Array<{ category: DistractionCategory; label: string; count: number }>;
  energySeries: EnergyPoint[];
  insights: string[];
}

export function filterSessions(sessions: SessionRecord[], filter: AnalyticsFilter): SessionRecord[] {
  return sessions.filter((s) => {
    if (filter.startDate && s.date < filter.startDate) return false;
    if (filter.endDate && s.date > filter.endDate) return false;
    if (filter.taskTag && (s.taskTag || 'Untagged') !== filter.taskTag) return false;
    if (filter.sessionType !== 'all' && s.type !== filter.sessionType) return false;
    return true;
  });
}

/**
 * Computes union duration in seconds for potentially overlapping time intervals.
 */
export function computeUnionFocusSeconds(sessions: SessionRecord[]): number {
  const intervals: Array<[number, number]> = [];
  for (const s of sessions) {
    if (s.type !== 'focus' || s.actualFocusedDurationSec <= 0) continue;
    const start = Date.parse(s.startTime);
    const end = Date.parse(s.endTime);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
    intervals.push([start, start + Math.min(end - start, s.actualFocusedDurationSec * 1000)]);
  }
  if (intervals.length === 0) return 0;
  intervals.sort((a, b) => a[0] - b[0]);

  let totalMs = 0;
  let [curStart, curEnd] = intervals[0];
  for (let i = 1; i < intervals.length; i++) {
    const [nextStart, nextEnd] = intervals[i];
    if (nextStart <= curEnd) {
      curEnd = Math.max(curEnd, nextEnd);
    } else {
      totalMs += curEnd - curStart;
      curStart = nextStart;
      curEnd = nextEnd;
    }
  }
  totalMs += curEnd - curStart;
  return Math.round(totalMs / 1000);
}

function addDaysLocal(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays, 12, 0, 0, 0); // noon avoids DST midnight edge
  return formatLocalDate(dt);
}

export function computeStreaks(sessions: SessionRecord[], todayStr: string = formatLocalDate(new Date())): {
  currentStreak: number;
  longestStreak: number;
} {
  const activeDates = new Set<string>();
  for (const s of sessions) {
    if (s.type === 'focus' && s.status === 'completed') {
      activeDates.add(s.date);
    }
  }
  if (activeDates.size === 0) return { currentStreak: 0, longestStreak: 0 };

  const sorted = Array.from(activeDates).sort();
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (addDaysLocal(sorted[i - 1], 1) === sorted[i]) {
      run++;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  let current = 0;
  let cursor = activeDates.has(todayStr) ? todayStr : addDaysLocal(todayStr, -1);
  while (activeDates.has(cursor)) {
    current++;
    cursor = addDaysLocal(cursor, -1);
  }

  return { currentStreak: current, longestStreak: longest };
}

function getMondayWeekStart(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12, 0, 0, 0);
  const day = dt.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return formatLocalDate(dt);
}

export function computeAnalytics(
  allSessions: SessionRecord[],
  filter: AnalyticsFilter,
  todayStr: string = formatLocalDate(new Date())
): AnalyticsSummary {
  const filtered = filterSessions(allSessions, filter);
  const focusSessions = filtered.filter((s) => s.type === 'focus');
  const completedFocus = focusSessions.filter((s) => s.status === 'completed');

  const rawFocusSec = focusSessions.reduce((acc, s) => acc + s.actualFocusedDurationSec, 0);
  const unionFocusSec = computeUnionFocusSeconds(focusSessions);
  const totalFocusSec = unionFocusSec > 0 ? unionFocusSec : rawFocusSec;

  const totalFocusSessions = focusSessions.length;
  const sessionsCompleted = completedFocus.length;
  const completionRate = totalFocusSessions > 0 ? Math.round((sessionsCompleted / totalFocusSessions) * 100) : 0;
  const avgSessionLengthSec = totalFocusSessions > 0 ? Math.round(rawFocusSec / totalFocusSessions) : 0;

  const totalInterruptions = focusSessions.reduce((acc, s) => acc + (s.distractionCount || 0), 0);
  const avgInterruptionsPerSession =
    totalFocusSessions > 0 ? Number((totalInterruptions / totalFocusSessions).toFixed(2)) : 0;

  const { currentStreak, longestStreak } = computeStreaks(focusSessions, todayStr);

  // Daily focus map (with midnight-crossing splitting)
  const dailySecMap = new Map<string, number>();
  const weeklySecMap = new Map<string, number>();
  const monthlySecMap = new Map<string, number>();
  const hourSec = new Array<number>(24).fill(0);
  const weekdaySec = new Array<number>(7).fill(0); // 0=Mon..6=Sun

  const relevantForTime = filter.sessionType === 'all' ? focusSessions : filtered;

  for (const s of relevantForTime) {
    const segments = splitSessionByLocalDate(s.startTime, s.endTime, s.actualFocusedDurationSec);
    for (const seg of segments) {
      dailySecMap.set(seg.date, (dailySecMap.get(seg.date) ?? 0) + seg.seconds);
      const week = getMondayWeekStart(seg.date);
      weeklySecMap.set(week, (weeklySecMap.get(week) ?? 0) + seg.seconds);
      const month = seg.date.slice(0, 7);
      monthlySecMap.set(month, (monthlySecMap.get(month) ?? 0) + seg.seconds);
    }

    const startDt = new Date(s.startTime);
    if (Number.isFinite(startDt.getTime())) {
      const hr = startDt.getHours();
      hourSec[hr] += s.actualFocusedDurationSec;
      const jsDay = startDt.getDay();
      const monIdx = jsDay === 0 ? 6 : jsDay - 1;
      weekdaySec[monIdx] += s.actualFocusedDurationSec;
    }
  }

  const dailyFocus: DailyPoint[] = Array.from(dailySecMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-30)
    .map(([date, sec]) => ({ date, minutes: Math.round(sec / 60) }));

  const weeklyTrends: TrendPoint[] = Array.from(weeklySecMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-12)
    .map(([label, sec]) => ({ label, minutes: Math.round(sec / 60) }));

  const monthlyTrends: TrendPoint[] = Array.from(monthlySecMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-12)
    .map(([label, sec]) => ({ label, minutes: Math.round(sec / 60) }));

  // Calendar heatmap (last 112 days = 16 weeks)
  const heatmap: HeatmapCell[] = [];
  let maxDailyMin = 0;
  const last112: Array<{ date: string; minutes: number }> = [];
  for (let i = 111; i >= 0; i--) {
    const dtStr = addDaysLocal(todayStr, -i);
    const min = Math.round((dailySecMap.get(dtStr) ?? 0) / 60);
    if (min > maxDailyMin) maxDailyMin = min;
    last112.push({ date: dtStr, minutes: min });
  }
  for (const item of last112) {
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (item.minutes > 0 && maxDailyMin > 0) {
      const ratio = item.minutes / maxDailyMin;
      if (ratio >= 0.75) level = 4;
      else if (ratio >= 0.5) level = 3;
      else if (ratio >= 0.25) level = 2;
      else level = 1;
    }
    heatmap.push({ date: item.date, minutes: item.minutes, level });
  }

  const byHourOfDay = hourSec.map((sec, hour) => ({
    hour,
    label: `${String(hour).padStart(2, '0')}:00`,
    minutes: Math.round(sec / 60),
  }));

  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const byDayOfWeek = weekdaySec.map((sec, idx) => ({
    dayIndex: idx,
    label: dayLabels[idx],
    minutes: Math.round(sec / 60),
  }));

  // Tag breakdown
  const tagMap = new Map<string, { color: string; sec: number; count: number }>();
  let totalTagSec = 0;
  for (const s of relevantForTime) {
    const tag = s.taskTag.trim() || 'Untagged';
    const existing = tagMap.get(tag);
    if (existing) {
      existing.sec += s.actualFocusedDurationSec;
      existing.count += 1;
    } else {
      tagMap.set(tag, { color: s.tagColor || '#3b82f6', sec: s.actualFocusedDurationSec, count: 1 });
    }
    totalTagSec += s.actualFocusedDurationSec;
  }
  const byTaskTag: TagBreakdownItem[] = Array.from(tagMap.entries())
    .map(([tag, info]) => ({
      tag,
      color: info.color,
      minutes: Math.round(info.sec / 60),
      count: info.count,
      percentage: totalTagSec > 0 ? Math.round((info.sec / totalTagSec) * 100) : 0,
    }))
    .sort((a, b) => b.minutes - a.minutes);

  // Interruption categories
  const catTotals: Record<DistractionCategory, number> = {
    phone: 0,
    people: 0,
    noise: 0,
    thoughts: 0,
    other: 0,
  };
  for (const s of filtered) {
    if (!s.distractionCategories) continue;
    catTotals.phone += s.distractionCategories.phone || 0;
    catTotals.people += s.distractionCategories.people || 0;
    catTotals.noise += s.distractionCategories.noise || 0;
    catTotals.thoughts += s.distractionCategories.thoughts || 0;
    catTotals.other += s.distractionCategories.other || 0;
  }
  const catLabels: Record<DistractionCategory, string> = {
    phone: 'Phone',
    people: 'People',
    noise: 'Noise',
    thoughts: 'Thoughts',
    other: 'Other',
  };
  const interruptionCategories = (Object.keys(catTotals) as DistractionCategory[]).map((category) => ({
    category,
    label: catLabels[category],
    count: catTotals[category],
  }));

  // Energy before vs after by day
  const energyByDay = new Map<string, { beforeSum: number; beforeCnt: number; afterSum: number; afterCnt: number }>();
  for (const s of filtered) {
    if (s.energyBefore === null && s.energyAfter === null) continue;
    const entry = energyByDay.get(s.date) ?? { beforeSum: 0, beforeCnt: 0, afterSum: 0, afterCnt: 0 };
    if (s.energyBefore !== null) {
      entry.beforeSum += s.energyBefore;
      entry.beforeCnt += 1;
    }
    if (s.energyAfter !== null) {
      entry.afterSum += s.energyAfter;
      entry.afterCnt += 1;
    }
    energyByDay.set(s.date, entry);
  }
  const energySeries: EnergyPoint[] = Array.from(energyByDay.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-20)
    .map(([date, e]) => ({
      date,
      avgBefore: e.beforeCnt > 0 ? Number((e.beforeSum / e.beforeCnt).toFixed(2)) : null,
      avgAfter: e.afterCnt > 0 ? Number((e.afterSum / e.afterCnt).toFixed(2)) : null,
    }));

  const insights = generateInsights({
    focusSessions,
    byHourOfDay,
    byDayOfWeek,
    interruptionCategories,
    completionRate,
    todayStr,
  });

  return {
    kpis: {
      totalFocusSec,
      sessionsCompleted,
      totalFocusSessions,
      completionRate,
      currentStreak,
      longestStreak,
      avgSessionLengthSec,
      avgInterruptionsPerSession,
      overlapAdjustedSec: unionFocusSec,
    },
    dailyFocus,
    weeklyTrends,
    monthlyTrends,
    heatmap,
    byHourOfDay,
    byDayOfWeek,
    byTaskTag,
    interruptionCategories,
    energySeries,
    insights,
  };
}

function generateInsights(params: {
  focusSessions: SessionRecord[];
  byHourOfDay: Array<{ hour: number; label: string; minutes: number }>;
  byDayOfWeek: Array<{ dayIndex: number; label: string; minutes: number }>;
  interruptionCategories: Array<{ category: DistractionCategory; label: string; count: number }>;
  completionRate: number;
  todayStr: string;
}): string[] {
  const { focusSessions, byHourOfDay, byDayOfWeek, interruptionCategories, completionRate, todayStr } = params;
  if (focusSessions.length === 0) {
    return ['Complete or import a few focus sessions to unlock personalized productivity insights.'];
  }

  const insights: string[] = [];

  // 1. Most productive 2-hour window
  let bestWindowStart = 0;
  let bestWindowMin = 0;
  for (let h = 0; h < 23; h++) {
    const sum = byHourOfDay[h].minutes + byHourOfDay[h + 1].minutes;
    if (sum > bestWindowMin) {
      bestWindowMin = sum;
      bestWindowStart = h;
    }
  }
  if (bestWindowMin > 0) {
    const fmtHour = (hr: number) => {
      const period = hr >= 12 ? 'PM' : 'AM';
      const h12 = hr % 12 === 0 ? 12 : hr % 12;
      return `${h12} ${period}`;
    };
    insights.push(
      `Your most productive window is ${fmtHour(bestWindowStart)}–${fmtHour((bestWindowStart + 2) % 24)} (${bestWindowMin}m total).`
    );
  }

  // 2. Week-over-week interruptions comparison
  const thisWeekStart = getMondayWeekStart(todayStr);
  const lastWeekStart = addDaysLocal(thisWeekStart, -7);
  let thisWeekInt = 0;
  let lastWeekInt = 0;
  for (const s of focusSessions) {
    if (s.date >= thisWeekStart) thisWeekInt += s.distractionCount;
    else if (s.date >= lastWeekStart && s.date < thisWeekStart) lastWeekInt += s.distractionCount;
  }
  if (lastWeekInt > 0) {
    const pct = Math.round(((thisWeekInt - lastWeekInt) / lastWeekInt) * 100);
    if (pct > 0) {
      insights.push(`Interruptions rose ${pct}% this week vs. last week (${thisWeekInt} vs. ${lastWeekInt}).`);
    } else if (pct < 0) {
      insights.push(`Interruptions dropped ${Math.abs(pct)}% this week vs. last week (${thisWeekInt} vs. ${lastWeekInt}).`);
    }
  }

  // 3. Top distraction source
  const topCat = [...interruptionCategories].sort((a, b) => b.count - a.count)[0];
  if (topCat && topCat.count > 0) {
    insights.push(`Top distraction source: ${topCat.label} (${topCat.count} logged events).`);
  }

  // 4. Best day of week
  const bestDay = [...byDayOfWeek].sort((a, b) => b.minutes - a.minutes)[0];
  if (bestDay && bestDay.minutes > 0) {
    insights.push(`${bestDay.label} is your highest-focus day of the week (${bestDay.minutes}m).`);
  }

  // 5. Completion rate observation
  if (focusSessions.length >= 3) {
    insights.push(`Your focus session completion rate is ${completionRate}% across ${focusSessions.length} sessions.`);
  }

  return insights;
}
