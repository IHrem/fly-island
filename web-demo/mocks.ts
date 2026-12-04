// Stands in for the native side in the website demo: every command the island calls answers from
// the demo content, and the answers keep state (a starred clip stays starred, a pinned file stays
// pinned, a removed file stays gone), so a visitor can use the island as if it were installed.
// Nothing leaves the page: opening apps, files and links does nothing.
import { mockIPC, mockWindows } from "@tauri-apps/api/mocks";
import type { AgentUsage, DshUsage, RelayUsage, WorkbuddyState } from "../src/features/agent-status/api";
import { demoShelf, demoShelfIcon, demoShelfThumbnail } from "./demoFiles";
import type { DemoContent, DemoLanguage } from "./demoData";

type Args = Record<string, unknown>;
export function installDemoMocks(data: DemoContent, language: DemoLanguage) {
  const now = Date.now();

  const sessions = data.sessions.map((session, index) => ({
    provider: index === 0 ? "claudeCode" : "codex", sessionId: `s${index}`, cwd: session.cwd, title: session.title,
    model: index === 0 ? "Opus 5.5" : "gpt-6-astra", effort: index === 0 ? "high" : "medium",
    phase: ["running", "completed", "waiting"][index], lastMessage: session.message,
    updatedAt: now - [20_000, 6 * 60_000, 3 * 60_000][index], turnStartedAt: index === 0 ? now - 240_000 : null,
    permissionMode: "default", subagents: 0,
    host: index === 0 ? { name: "Windows Terminal", exe: null, kind: "terminal" } : { name: "Codex", exe: null, kind: "app" },
  }));
  const usage = (source: AgentUsage["source"], fiveHour: number, sevenDay: number, plan: string | null = null): AgentUsage => ({
    updatedAt: now, plan, models: [], source,
    fiveHour: { name: "", used: fiveHour, resetsAt: now + 2 * 3_600_000 },
    sevenDay: { name: "", used: sevenDay, resetsAt: now + 3 * 86_400_000 },
  });
  const deepseek: DshUsage = {
    updatedAt: now, available: true, source: "dshApi",
    wallets: [{ currency: "CNY", total: "42.80", granted: "0", toppedUp: "42.80" }],
  };
  const workbuddy: WorkbuddyState = { status: "connected", usage: { remaining: 640, total: 1000, updatedAt: now } };
  const relay: RelayUsage = {
    updatedAt: now,
    accounts: [{
      id: "r1", name: "New API", adapter: "newapi-account", currency: "USD", remaining: 18.6, used: 31.4, total: 50, unlimited: false,
      todaySpend: 1.2, weekSpend: 6.8, monthSpend: 21.5, allTimeSpend: 31.4, problem: null,
    }],
  };

  let { items: shelf } = demoShelf(language, now);

  mockIPC((command, payload) => {
    const args = (payload ?? {}) as Args;
    switch (command) {
      case "get_launch_at_startup": return false;
      case "get_default_todo_save_directory": return "D:\\Notes";
      case "save_todo_markdown": return { filePath: `D:\\Notes\\${String(args.date)}.md` };
      case "get_file_shelf":
      case "start_file_shelf_drag":
      case "set_file_shelf_options": return { items: shelf };
      case "toggle_file_shelf_pin": shelf = shelf.map((item) => item.id === args.id ? { ...item, pinned: !item.pinned } : item); return { items: shelf };
      case "get_file_shelf_icon": return demoShelfIcon(args.id);
      case "get_file_shelf_thumbnail": return demoShelfThumbnail(args.id);
      case "remove_file_shelf_items": shelf = shelf.filter((item) => !(args.ids as string[]).includes(item.id)); return { items: shelf };
      case "clear_file_shelf": shelf = []; return { items: shelf };
      case "list_agent_sessions": return sessions;
      case "agent_sessions_in_front":
      case "agent_approval_pending": return [];
      case "list_plugin_views": return { views: [], status: [] };
      case "get_agent_status": return { codex: { phase: "idle", updatedAt: 0 }, claudeCode: { phase: "running", updatedAt: now }, updatedAt: now, statusPath: "" };
      case "get_agent_usage": return usage("hud", 38, 54, "Max");
      case "get_codex_usage": return usage("codex", 21, 47, "Pro");
      case "get_kimi_usage": return usage("kimi", 18, 42);
      case "get_zcode_usage": return usage("zcode", 55, 36);
      case "get_antigravity_usage": return usage("antigravity", 30, 44);
      case "get_dsh_usage": return deepseek;
      case "get_workbuddy_usage": return workbuddy;
      case "get_relay_usage": return relay;
      case "get_agent_hooks_state": return { claudeCode: "installed", codex: "installed" };
      case "get_reply_marker_state": return { installed: false, outdated: false, path: "", content: "" };
      case "get_foreground_fullscreen": return { active: false, onIslandMonitor: false };
      case "set_island_interaction": return "disabled";
      case "get_island_top_attachment": return true;
      case "cancel_plugin_install": return false;
      case "has_translation_secret": return true;
      case "translate_text": return new Promise((resolve) => {
        const text = String(args.text ?? "").trim();
        setTimeout(() => resolve(text === data.tour.translate ? data.tour.translated : data.translation.offline), 380);
      });
      case "set_translation_shortcut": return args.shortcut;
      case "read_translation_clipboard": return data.tour.translate;
      case "updater_configured": return false;
      case "list_sound_packs": return [];
      case "plugin:window|is_visible": return true;
      default: return null;
    }
  }, { shouldMockEvents: true });
  mockWindows("main");
}
