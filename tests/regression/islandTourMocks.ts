// Mock data for island-tour.tsx: every page of the island with believable content, so the
// tour shows what a user sees day to day rather than empty panels.
import type { AgentSessionSummary } from "../../src/features/agent-status/api";
import type { BorrowRecord } from "../../src/features/borrow/types";
import type { FileShelfItem } from "../../src/features/file-shelf/api";

const now = Date.now();
/** One item out and one item back, so the borrow page shows both states of a row. */
export const TOUR_BORROW: BorrowRecord[] = [
  { id: "b1", item: "《设计心理学》", quantity: 1, borrower: "小林", returned: false, createdAt: now - 90_000 },
  { id: "b2", item: "HDMI 线", quantity: 2, borrower: "老陈", returned: true, createdAt: now - 3_600_000, returnedAt: now - 1_800_000 },
  { id: "b3", item: "会议室门卡", quantity: 1, borrower: "前台", returned: false, createdAt: now - 7_200_000 },
];

const file = (id: string, name: string, extra: Partial<FileShelfItem> = {}): FileShelfItem => ({
  id, name, path: `D:\\Shelf\\${name}`, isDir: false, size: 1_468_006, addedAt: now - 120_000, pinned: false, missing: false, unreachable: false, ...extra,
});

export const TOUR_SHELF: FileShelfItem[] = [
  file("pdf", "季度报告.pdf", { pinned: true }),
  file("photo", "截图 2026-11-10.png", { size: 284_112 }),
  file("folder", "项目资料", { isDir: true, size: 0 }),
];

export const TOUR_SESSIONS: AgentSessionSummary[] = [
  {
    provider: "claudeCode", sessionId: "a", cwd: "E:\\Projects\\fly-island", title: "灵动岛外形重做",
    model: "Opus 5.5", effort: "medium", phase: "running", updatedAt: now - 20_000, turnStartedAt: now - 200_000,
    permissionMode: "default", subagents: 0, host: { name: "Windows Terminal", exe: null, kind: "terminal" },
    lastMessage: "正在跑回归页，稍后汇报结果。",
  },
  {
    provider: "codex", sessionId: "b", cwd: "E:\\Projects\\MioPicFlow", title: "恢复 Windows 发布机环境",
    model: "gpt-6-astra", effort: "high", phase: "waiting", updatedAt: now - 14 * 60_000, turnStartedAt: null,
    permissionMode: "default", host: { name: "Codex", exe: null, kind: "app" },
    lastMessage: "关闭系统代理后国内网站立即恢复，要我继续排查 Clash 吗？",
  },
];

/** Tasks a check starts while the tour runs. */
export const TOUR_STARTED_SESSIONS: AgentSessionSummary[] = [];

/** Sessions of the plugin-market agents, listed only when the island asks for them (`native`). */
const TOUR_NATIVE_SESSIONS: AgentSessionSummary[] = [
  {
    provider: "cursor", sessionId: "c", cwd: "E:\\Projects\\fly-island-website", title: "官网首页动效",
    model: "composer-2.5", effort: null, phase: "completed", updatedAt: now - 6 * 60_000, turnStartedAt: now - 9 * 60_000,
    host: { name: "Cursor", exe: null, kind: "editor" }, lastMessage: "首页的岛屿演示已经换成实时版本。",
  },
  {
    provider: "kimiCode", sessionId: "k", cwd: "E:\\Projects\\notes", title: "整理周报",
    model: null, effort: null, phase: "running", updatedAt: now - 40_000, turnStartedAt: now - 120_000,
    host: { name: "Kimi Code", exe: null, kind: "terminal" }, lastMessage: "正在汇总本周提交记录。",
  },
];

export function tourSessions(native: unknown): AgentSessionSummary[] {
  const wanted = Array.isArray(native) ? native : [];
  return [...TOUR_SESSIONS, ...TOUR_STARTED_SESSIONS, ...TOUR_NATIVE_SESSIONS.filter((session) => wanted.includes(session.provider))];
}

export const TOUR_KIMI_USAGE = {
  updatedAt: now, plan: null, models: [], source: "kimi",
  fiveHour: { name: "", used: 18, resetsAt: now + 3 * 3_600_000 }, sevenDay: { name: "", used: 42, resetsAt: now + 4 * 86_400_000 },
};

export const TOUR_TODOS = [
  { id: "t1", title: "把音乐页重做一遍", completed: false, createdAt: now - 3_600_000 },
  { id: "t2", title: "回复设计评审邮件", completed: false, createdAt: now - 3_000_000 },
  { id: "t3", title: "跑一次完整回归", completed: true, createdAt: now - 2_000_000 },
];

export const TOUR_MAIL = [{
  revision: 1, email: "test@qq.com", configured: true, enabled: true, syncing: false, status: "connected", unreadCount: 1,
  items: [{ id: "mail:1", uid: 1, sender: "GitHub", subject: "[fly-island] Release v3.0.0 is ready for review", receivedAt: now - 300_000, unread: true }],
  lastSyncedAt: now, error: null,
}];

export const TOUR_QQ_ITEMS = [
  { id: "q1", title: "产品群", body: "明天上午十点评审，记得带上新的原型。", createdAt: now - 90_000 },
  { id: "q2", title: "小林", body: "收到，文件我放到共享盘了。", createdAt: now - 600_000 },
];
