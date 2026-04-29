export type MeetingSummary = {
  actionItemsOverview: string[];
  decisions: string[];
  generatedAt: string;
  openQuestions: string[];
  risks: string[];
  source: "heuristic";
  topic: string;
};

type GenerateMeetingSummaryInput = {
  meetingDate: Date;
  rawContent: string;
  title: string;
};

const DEFAULT_FALLBACK = "暂无明确记录，建议人工补充。";

function uniqueItems(items: string[]) {
  return Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));
}

function pickMatches(lines: string[], patterns: RegExp[], fallbackCount = 0) {
  const matched = uniqueItems(
    lines.filter((line) => patterns.some((pattern) => pattern.test(line))),
  );

  if (matched.length) {
    return matched.slice(0, 4);
  }

  return lines.slice(0, fallbackCount);
}

function normalizeLine(line: string) {
  return line
    .replace(/^[-*+\d.)\s]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function extractLines(rawContent: string) {
  return rawContent
    .split(/\r?\n/)
    .map((line) => normalizeLine(line))
    .filter(Boolean);
}

function buildFallbackSentence(title: string, meetingDate: Date) {
  const dateText = new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
  }).format(meetingDate);

  return `${dateText} 的《${title}》已完成会议记录导入，建议继续人工补充关键结论。`;
}

export function generateMeetingSummary(input: GenerateMeetingSummaryInput): MeetingSummary {
  const lines = extractLines(input.rawContent);
  const leadingLines = lines.slice(0, 5);
  const decisions = pickMatches(
    lines,
    [/决定/, /确认/, /通过/, /采用/, /确定/, /上线/, /完成/, /结论/],
    3,
  );
  const actionItemsOverview = pickMatches(
    lines,
    [/待办/, /需要/, /跟进/, /推进/, /安排/, /负责/, /本周/, /下周/, /完成/],
    3,
  );
  const risks = pickMatches(
    lines,
    [/风险/, /阻塞/, /延期/, /卡住/, /问题/, /依赖/, /资源不足/, /不确定/],
    2,
  );
  const openQuestions = pickMatches(
    lines,
    [/待确认/, /是否/, /谁来/, /何时/, /怎么/, /\?/, /？/],
    2,
  );

  return {
    actionItemsOverview:
      actionItemsOverview.length > 0 ? actionItemsOverview : leadingLines.slice(0, 3).concat(DEFAULT_FALLBACK).slice(0, 3),
    decisions:
      decisions.length > 0 ? decisions : [leadingLines[0] ?? buildFallbackSentence(input.title, input.meetingDate)],
    generatedAt: new Date().toISOString(),
    openQuestions: openQuestions.length > 0 ? openQuestions : ["是否需要对本次会议纪要进行人工补充与校正？"],
    risks: risks.length > 0 ? risks : ["当前未识别到明显风险，建议人工确认是否存在阻塞项。"],
    source: "heuristic",
    topic: input.title.trim() || "未命名会议",
  };
}

function toStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => String(item)).map((item) => item.trim()).filter(Boolean);
}

export function normalizeMeetingSummary(value: unknown): MeetingSummary | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const topic = typeof record.topic === "string" ? record.topic.trim() : "";

  if (!topic) {
    return null;
  }

  return {
    actionItemsOverview: toStringArray(record.actionItemsOverview),
    decisions: toStringArray(record.decisions),
    generatedAt:
      typeof record.generatedAt === "string" && record.generatedAt
        ? record.generatedAt
        : new Date().toISOString(),
    openQuestions: toStringArray(record.openQuestions),
    risks: toStringArray(record.risks),
    source: "heuristic",
    topic,
  };
}
