import type { SessionRemoval } from "../../features/agent-status/useHiddenSessions";
import { lazy, Suspense, type ReactNode } from "react";
import { StickerPanel } from "../../features/stickers/StickerPanel";
import type { StickerController } from "../../features/stickers/useSticker";
import { TodoNotebook } from "../../features/todos/TodoNotebook";
import type { useTodos } from "../../features/todos/useTodos";
import { openSettingsWindow } from "../settings/api";
import { SettingsPanel } from "../settings/SettingsPanel";
import "../settings/IslandSettingsPage.css";
import { TranslationPanel } from "../../features/translation/TranslationPanel";
import type { BatteryPowerEstimate } from "../../features/battery/powerEstimate";
import type { BatteryHistory } from "../../features/battery/history";
import type { BatterySnapshot } from "../../features/battery/snapshot";
import { BatteryPanel } from "../../features/battery/BatteryPanel";
import { AgentSessionsPanel } from "../../features/agent-status/AgentSessionsPanel";
import type { AgentSessionSummary } from "../../features/agent-status/api";
import type { UnseenSessions } from "../../features/agent-status/useUnseenSessions";
import type { AgentUsages } from "../../features/agent-status/usage";
import type { IslandSettings } from "../../features/appearance/types";
import { BorrowPanel } from "../../features/borrow/BorrowPanel";
import type { useBorrowRecords } from "../../features/borrow/useBorrowRecords";
import { FileShelfPanel } from "../../features/file-shelf/FileShelfPanel";
import type { useFileShelf } from "../../features/file-shelf/useFileShelf";
import { getTodoScrollStartRows } from "./layout";
import { isPageEnabled, isPluginPage, pluginIdOfPage } from "./features";
import type { useIslandAgentAlerts } from "./useIslandAgentAlerts";
import type { useIslandFeatures } from "./useIslandFeatures";
import type { useIslandNavigation } from "./useIslandNavigation";

const DeviceDashboard = lazy(() => import("../../features/device-battery/DeviceDashboard").then(({ DeviceDashboard }) => ({ default: DeviceDashboard })));
const EyeCareIslandPanel = lazy(() => import("../../features/eye-care/EyeCareIslandPanel").then(({ EyeCareIslandPanel }) => ({ default: EyeCareIslandPanel })));
const OffWorkCountdownPanel = lazy(() => import("../../features/off-work-countdown/OffWorkCountdownPanel").then(({ OffWorkCountdownPanel }) => ({ default: OffWorkCountdownPanel })));
const PluginPanel = lazy(() => import("../../features/plugins/PluginPanel").then(({ PluginPanel }) => ({ default: PluginPanel })));

type AgentAlerts = ReturnType<typeof useIslandAgentAlerts>;

type IslandPagesProps = {
  page: ReturnType<typeof useIslandNavigation>["page"];
  mode: ReturnType<typeof useIslandNavigation>["mode"];
  settings: IslandSettings;
  onSettingsChange: (settings: IslandSettings | ((current: IslandSettings) => IslandSettings)) => void;
  /** Whether settings open in their own window (then this page is not used). */
  detachedSettings: boolean;
  onDetachedSettingsChange: (detached: boolean) => void;
  /** The height the open settings page needs (useSettingsPageHeight). */
  onSettingsHeight: (height: number) => void;
  features: ReturnType<typeof useIslandFeatures>["features"];
  battery?: BatterySnapshot | null;
  batteryHistory: BatteryHistory;
  batteryEstimate: BatteryPowerEstimate | null;
  borrow: ReturnType<typeof useBorrowRecords>;
  agentSessions: AgentSessionSummary[];
  unseenAgentSessions: UnseenSessions;
  agentRemoval: SessionRemoval;
  alertedSession: AgentAlerts["alertedSession"];
  agentApprovals: AgentAlerts["approvals"];
  agentUsages: AgentUsages;
  /** The measured height of the visible Agent sessions and their group headings. */
  onAgentListHeight: (height: number | null) => void;
  fileShelf: ReturnType<typeof useFileShelf>;
  isShelfDropping: boolean;
  sticker: StickerController;
  isStickerDropping: boolean;
  notebookProps: ReturnType<typeof useTodos>["notebookProps"];
};

/** The expanded island's page panels; the one for `page` shows. */
export function IslandPages({
  page,
  mode,
  settings,
  onSettingsChange,
  detachedSettings,
  onDetachedSettingsChange,
  onSettingsHeight,
  features,
  battery,
  batteryHistory,
  batteryEstimate,
  borrow,
  agentSessions,
  unseenAgentSessions,
  agentRemoval,
  alertedSession,
  agentApprovals,
  agentUsages,
  onAgentListHeight,
  fileShelf,
  isShelfDropping,
  sticker,
  isStickerDropping,
  notebookProps,
}: IslandPagesProps): ReactNode {
  return (
    <Suspense fallback={null}>
      {page === "settings" && (
        <div className="island-settings">
          <SettingsPanel
            settings={settings}
            onSettingsChange={onSettingsChange}
            detached={detachedSettings}
            onDetachedChange={onDetachedSettingsChange}
            onContentHeight={onSettingsHeight}
          />
        </div>
      )}
      {page === "borrow" && (
        <BorrowPanel
          records={borrow.records}
          onAdd={borrow.addRecord}
          onToggleReturned={borrow.toggleReturned}
          onRemove={borrow.removeRecord}
        />
      )}
      {page === "agents" && <AgentSessionsPanel sessions={agentSessions} view={settings.agentSessionView} sort={settings.agentSessionSort} group={settings.agentSessionGroup} archiveMotion={settings.agentArchiveMotion} cardEffects={settings.agentCardEffects} hostDisplay={settings.agentHostDisplay} showElapsed={settings.agentShowElapsed} showModel={settings.agentShowModel} showActivity={settings.agentShowActivity} unseen={unseenAgentSessions} removal={agentRemoval} reveal={alertedSession} showUsage={settings.agentShowUsage} usages={agentUsages} approvals={agentApprovals} maxVisibleRows={settings.agentVisibleRows} onListHeightChange={onAgentListHeight} />}
      {page === "translation" && <TranslationPanel isOpen={mode === "expanded"} onOpenSettings={() => openSettingsWindow("translation")} />}
      {page === "battery" && battery && <BatteryPanel snapshot={battery} estimate={batteryEstimate} history={settings.batteryHistoryEnabled ? batteryHistory : null} />}
      {page === "shelf" && <FileShelfPanel shelf={fileShelf} isDropTarget={isShelfDropping} revealOnDoubleClick={settings.shelfDoubleClick === "reveal"} />}
      {page === "sticker" && <StickerPanel controller={sticker} isDropTarget={isStickerDropping} />}
      {page === "plugin:device-battery"
        ? mode === "expanded" && isPageEnabled(page, features) && <DeviceDashboard onOpenSettings={() => openSettingsWindow("devices")} />
        : page === "plugin:eye-care"
          ? isPageEnabled(page, features) && <EyeCareIslandPanel />
          : isPluginPage(page) && <PluginPanel key={page} pluginId={pluginIdOfPage(page)} />}
      {page === "offWorkCountdown" && <OffWorkCountdownPanel />}
      {page === "todo" && (
        <TodoNotebook
          {...notebookProps}
          enableTodoReorder={settings.enableTodoReorder}
          scrollStartRows={getTodoScrollStartRows(settings.maxPanelHeight)}
        />
      )}
    </Suspense>
  );
}
