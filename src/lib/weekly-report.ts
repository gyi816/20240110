import type { TaskPriority, TaskStatus } from "@prisma/client";

type ReportTaskInput = {
  assigneeName: string | null;
  blockedReason: string | null;
  dueDate: Date | null;
  priority: TaskPriority;
  status: TaskStatus;
  title: string;
  updatedAt: Date;
};

type GenerateWeeklyReportInput = {
  tasks: ReportTaskInput[];
  teamName: string;
  weekEnd: Date;
  weekStart: Date;
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
  }).format(value);
}

function formatDateTime(value: Date | null) {
  if (!value) {
    return "待确认";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

function formatTaskLine(task: ReportTaskInput) {
  const assigneeLabel = task.assigneeName ?? "待确认负责人";
  return `- ${task.title}（负责人：${assigneeLabel}；优先级：${task.priority}；截止：${formatDateTime(task.dueDate)}）`;
}

function formatSection(title: string, items: string[], emptyText: string) {
  const body = items.length ? items.join("\n") : `- ${emptyText}`;
  return `## ${title}\n${body}`;
}

export function generateWeeklyReport(input: GenerateWeeklyReportInput) {
  const completedTasks = input.tasks.filter(
    (task) =>
      task.status === "done" &&
      task.updatedAt >= input.weekStart &&
      task.updatedAt <= input.weekEnd,
  );
  const inProgressTasks = input.tasks.filter((task) => task.status === "in_progress");
  const overdueTasks = input.tasks.filter(
    (task) => task.status !== "done" && task.dueDate !== null && task.dueDate < input.weekEnd,
  );
  const riskTasks = input.tasks.filter(
    (task) => task.status === "blocked" || (task.priority === "high" && task.status !== "done"),
  );
  const nextWeekFocus = input.tasks
    .filter((task) => task.status !== "done")
    .sort((left, right) => {
      const priorityWeight = {
        high: 3,
        low: 1,
        medium: 2,
      };

      return priorityWeight[right.priority] - priorityWeight[left.priority];
    })
    .slice(0, 5);

  const sections = [
    `# ${input.teamName} 周报`,
    `统计周期：${formatDate(input.weekStart)} - ${formatDate(input.weekEnd)}`,
    "",
    "## 概览",
    `- 已完成任务：${completedTasks.length}`,
    `- 进行中任务：${inProgressTasks.length}`,
    `- 逾期任务：${overdueTasks.length}`,
    `- 风险项：${riskTasks.length}`,
    "",
    formatSection("本周已完成任务", completedTasks.map(formatTaskLine), "本周暂无已完成任务。"),
    "",
    formatSection("进行中任务", inProgressTasks.map(formatTaskLine), "当前暂无进行中任务。"),
    "",
    formatSection("逾期任务", overdueTasks.map(formatTaskLine), "当前暂无逾期任务。"),
    "",
    formatSection(
      "风险项",
      riskTasks.map((task) =>
        task.status === "blocked"
          ? `- ${task.title}（阻塞原因：${task.blockedReason || "待补充"}）`
          : formatTaskLine(task),
      ),
      "当前暂无明显风险项。",
    ),
    "",
    formatSection("下周重点事项", nextWeekFocus.map(formatTaskLine), "下周重点事项待补充。"),
  ];

  return sections.join("\n");
}
