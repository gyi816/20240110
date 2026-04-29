import type { TaskPriority, TaskStatus } from "@prisma/client";

import type { MeetingSummary } from "@/lib/meeting-summary";

type TeamMemberCandidate = {
  id: string;
  name: string;
};

type ExtractTasksInput = {
  meetingDate: Date;
  rawContent: string;
  summary: MeetingSummary | null;
  teamMembers: TeamMemberCandidate[];
};

export type ExtractedTask = {
  aiGenerated: true;
  assigneeId: string | null;
  assigneeStatus: "confirmed" | "pending";
  blockedReason: string | null;
  confidence: number;
  description: string;
  dueDate: Date | null;
  dueDateStatus: "confirmed" | "pending";
  priority: TaskPriority;
  status: TaskStatus;
  title: string;
};

type ParsedDueDate =
  | {
      date: Date;
      status: "confirmed";
    }
  | {
      date: null;
      status: "pending";
    };

const HIGH_PRIORITY_PATTERNS = [/高优/, /尽快/, /紧急/, /马上/, /立即/, /今天/, /本周/, /阻塞/];
const LOW_PRIORITY_PATTERNS = [/低优/, /可后置/, /可选/, /调研/, /同步一下/, /了解一下/];
const BLOCKED_PATTERNS = [/阻塞/, /卡住/, /依赖/, /无法/, /延期/, /等待/, /受限/];
const TASK_LINE_PATTERNS = [/负责/, /完成/, /推进/, /跟进/, /安排/, /需要/, /本周/, /下周/, /今天/, /明天/];
const WEEKDAY_MAP: Record<string, number> = {
  一: 1,
  三: 3,
  二: 2,
  五: 5,
  六: 6,
  四: 4,
  天: 0,
  日: 0,
};

function normalizeLine(line: string) {
  return line
    .replace(/^[-*+\d.)\s]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function uniqueItems(items: string[]) {
  return Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));
}

function extractCandidateLines(rawContent: string, summary: MeetingSummary | null) {
  const rawLines = rawContent
    .split(/\r?\n/)
    .map((line) => normalizeLine(line))
    .filter(Boolean);

  const summaryLines = summary
    ? [
        ...summary.actionItemsOverview,
        ...summary.decisions.map((item) => `决议：${item}`),
        ...summary.risks.map((item) => `风险：${item}`),
      ]
    : [];

  const taskLikeRawLines = rawLines.filter((line) =>
    TASK_LINE_PATTERNS.some((pattern) => pattern.test(line)),
  );

  return uniqueItems([...summaryLines, ...taskLikeRawLines]).slice(0, 12);
}

function inferPriority(line: string): TaskPriority {
  if (HIGH_PRIORITY_PATTERNS.some((pattern) => pattern.test(line))) {
    return "high";
  }

  if (LOW_PRIORITY_PATTERNS.some((pattern) => pattern.test(line))) {
    return "low";
  }

  return "medium";
}

function inferStatus(line: string): TaskStatus {
  if (BLOCKED_PATTERNS.some((pattern) => pattern.test(line))) {
    return "blocked";
  }

  return "todo";
}

function inferBlockedReason(line: string, status: TaskStatus) {
  if (status !== "blocked") {
    return null;
  }

  return line;
}

function inferAssignee(line: string, teamMembers: TeamMemberCandidate[]) {
  const matchedMembers = teamMembers.filter((member) => member.name && line.includes(member.name));

  if (matchedMembers.length === 1) {
    return {
      assigneeId: matchedMembers[0].id,
      assigneeStatus: "confirmed" as const,
    };
  }

  return {
    assigneeId: null,
    assigneeStatus: "pending" as const,
  };
}

function withTime(date: Date, hours = 18, minutes = 0) {
  const next = new Date(date);
  next.setHours(hours, minutes, 0, 0);
  return next;
}

function nextWeekday(baseDate: Date, targetDay: number, weekOffset = 0) {
  const next = new Date(baseDate);
  const currentDay = next.getDay();
  let diff = targetDay - currentDay + weekOffset * 7;

  if (diff < 0 || (weekOffset === 0 && diff === 0)) {
    diff += 7;
  }

  next.setDate(next.getDate() + diff);
  return withTime(next);
}

function parseDueDate(line: string, meetingDate: Date): ParsedDueDate {
  const absoluteMatch = line.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);

  if (absoluteMatch) {
    const [, year, month, day] = absoluteMatch;
    return {
      date: withTime(new Date(Number(year), Number(month) - 1, Number(day))),
      status: "confirmed",
    };
  }

  const monthDayMatch = line.match(/(\d{1,2})月(\d{1,2})日/);

  if (monthDayMatch) {
    const [, month, day] = monthDayMatch;
    return {
      date: withTime(new Date(meetingDate.getFullYear(), Number(month) - 1, Number(day))),
      status: "confirmed",
    };
  }

  if (line.includes("今天")) {
    return { date: withTime(meetingDate), status: "confirmed" };
  }

  if (line.includes("明天")) {
    const next = new Date(meetingDate);
    next.setDate(next.getDate() + 1);
    return { date: withTime(next), status: "confirmed" };
  }

  if (line.includes("后天")) {
    const next = new Date(meetingDate);
    next.setDate(next.getDate() + 2);
    return { date: withTime(next), status: "confirmed" };
  }

  const weekdayMatch = line.match(/(本周|下周)周([一二三四五六日天])/);

  if (weekdayMatch) {
    const [, scope, weekday] = weekdayMatch;
    return {
      date: nextWeekday(meetingDate, WEEKDAY_MAP[weekday], scope === "下周" ? 1 : 0),
      status: "confirmed",
    };
  }

  return {
    date: null,
    status: "pending",
  };
}

function buildTitle(line: string) {
  return line.replace(/^决议：|^风险：/, "").slice(0, 80) || "待补充任务";
}

function computeConfidence(task: {
  assigneeStatus: "confirmed" | "pending";
  dueDateStatus: "confirmed" | "pending";
  priority: TaskPriority;
  status: TaskStatus;
}) {
  let score = 0.45;

  if (task.assigneeStatus === "confirmed") {
    score += 0.2;
  }

  if (task.dueDateStatus === "confirmed") {
    score += 0.15;
  }

  if (task.priority !== "medium") {
    score += 0.1;
  }

  if (task.status === "blocked") {
    score += 0.05;
  }

  return Math.min(0.95, Number(score.toFixed(2)));
}

export function extractTasksFromMeeting(input: ExtractTasksInput): ExtractedTask[] {
  const candidateLines = extractCandidateLines(input.rawContent, input.summary);

  return candidateLines.map((line) => {
    const assignee = inferAssignee(line, input.teamMembers);
    const dueDate = parseDueDate(line, input.meetingDate);
    const priority = inferPriority(line);
    const status = inferStatus(line);

    const task = {
      aiGenerated: true as const,
      assigneeId: assignee.assigneeId,
      assigneeStatus: assignee.assigneeStatus,
      blockedReason: inferBlockedReason(line, status),
      confidence: 0,
      description: line,
      dueDate: dueDate.date,
      dueDateStatus: dueDate.status,
      priority,
      status,
      title: buildTitle(line),
    };

    return {
      ...task,
      confidence: computeConfidence(task),
    };
  });
}
