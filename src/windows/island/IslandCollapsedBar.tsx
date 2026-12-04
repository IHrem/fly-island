import { Fragment, type ReactNode } from "react";
import { Bot, Inbox } from "lucide-react";
import type { BatteryPowerEstimate } from "../../features/battery/powerEstimate";
import type { BatterySnapshot } from "../../features/battery/snapshot";
import type { BatteryDisplayMode, BatteryReadoutStyle } from "../../features/battery/preferences";
import { BatteryStatusButton } from "../../features/battery/BatteryStatusButton";
import { AgentProviderIcon } from "../../features/agent-status/AgentProviderIcon";
import { BatteryAlertPopup } from "../../features/device-battery/BatteryAlertPopup";
import type { BatteryAlert } from "../../features/device-battery/lowBattery";
import type { QuotaAlert } from "../../features/agent-status/quotaAlerts";
import { QuotaAlertPopup } from "../../features/agent-status/QuotaAlertPopup";
import type { AgentSession } from "../../features/agent-status/session";
import type { AgentVisualState } from "../../features/agent-status/status";
import type { CollapsedItem, CollapsedSlot } from "../../features/appearance/types";
import { CollapsedClock, CollapsedWeather, useClockWeather, useCurrentWeather } from "../../features/weather";
import { CollapsedCenteredClock, useCenteredClock } from "../../features/centered-clock";
import { useTranslation } from "../../i18n";
import { TodoCountdown } from "../../features/todos/TodoCountdown";
import { CollapsedCountdown, useWorkCountdownSettings } from "../../features/off-work-countdown";
import { isCenteredClockPosition } from "../../features/appearance/collapsedLayout";
import { useUpdatePending } from "../../features/updater/useUpdatePending";
import { isTodoTimerEndingSoon, type TodoTimer } from "../../features/todos/timer";
import { CollapsedTodoContent, type TodoRotationDisplay } from "./CollapsedTodoContent";
import { TodoNotebookIcon } from "../../features/todos/icons/TodoNotebookIcon";
import type { TodoIconDisplay } from "../../features/todos/icons/todoIconSettings";
import { CollapsedPresence } from "./CollapsedPresence";
import type { IslandPage } from "./types";
import { useWindowDragGesture } from "./useWindowDragGesture";
import "./IslandCollapsedBar.css";

type IslandCollapsedBarProps = {
  animateWidth: boolean;
  page: IslandPage;
  isExpanded: boolean;
  isTucked: boolean;
  positionLocked: boolean;
  showTitle: boolean;
  brandText: string | null;
  pendingText: string | null;
  showCollapsedText: boolean;
  collapsedLabel: string;
  collapsedTaskTitle: string | null;
  todoTimer?: TodoTimer | null;
  todoRotation?: TodoRotationDisplay | null;
  collapsedTodoCount: number | null;
  todoBadge?: TodoIconDisplay | null;
  /** Which of the agent and a todo the text shows (Settings → Appearance), if any. */
  collapsedItem: CollapsedItem | null;
  /** Where the text and each status icon sit, left to right (Settings → Appearance). */
  collapsedLayout: readonly CollapsedSlot[];
  battery?: BatterySnapshot | null;
  batteryEstimate?: BatteryPowerEstimate | null;
  batteryDisplay: BatteryDisplayMode;
  batteryReadoutStyle: BatteryReadoutStyle;
  collapsedOrder?: readonly CollapsedSlot[];
  agentSession: AgentSession | null;
  /**
   * Agent sessions still working, shown where the tuck dot was; null while the AI Agent switch
   * is off, which keeps the tuck dot.
   */
  agentSessionCount: number | null;
  /** Files on the shelf, or null when the count is not shown. */
  shelfCount: number | null;
  /** Claude's or Codex's usage reaching the alert level, or resetting; it takes the place of the text while shown. */
  quotaAlert?: QuotaAlert | null;
  batteryAlert?: BatteryAlert | null;
  /** A todo round reaching its reminder before the end; it takes the place of the text while shown. */
  agentVisualState: AgentVisualState;
  onOpenPage: (page: IslandPage) => void;
  /** Quick translation line; it takes the place of the agent or todo text while shown. */
  onWindowDragStart: () => void;
  onTuck: () => void;
};

/** The collapsed island: agent pulse, todo summary, status icons and tuck handle. */
export function IslandCollapsedBar({
  animateWidth,
  page,
  isExpanded,
  isTucked,
  positionLocked,
  showTitle,
  brandText,
  pendingText,
  showCollapsedText,
  collapsedLabel,
  collapsedTaskTitle,
  todoTimer = null,
  todoRotation = null,
  collapsedTodoCount,
  todoBadge,
  collapsedItem,
  collapsedLayout,
  battery,
  batteryEstimate,
  batteryDisplay,
  batteryReadoutStyle,
  collapsedOrder = collapsedLayout,
  agentSession,
  agentSessionCount,
  shelfCount,
  quotaAlert = null,
  batteryAlert = null,
  agentVisualState,
  onOpenPage,
  onWindowDragStart,
  onTuck,
}: IslandCollapsedBarProps) {
  const t = useTranslation();
  const offWork = useWorkCountdownSettings();
  const clockWeather = useClockWeather();
  const centeredClock = useCenteredClock();
  const centeredClockVisible = centeredClock.installed && collapsedLayout.includes("centeredClock")
    && collapsedItem === "centeredClock" && !quotaAlert && !batteryAlert;
  const centerClock = isCenteredClockPosition(collapsedOrder);
  const clock = centeredClockVisible && <CollapsedCenteredClock className={centerClock ? "island__centered-clock" : ""}
    settings={centeredClock.settings} active={!isExpanded && !isTucked} />;
  const clockWeatherVisible = clockWeather.installed && clockWeather.settings.showClock
    && !(centeredClock.installed && collapsedLayout.includes("centeredClock") && (centeredClock.settings.showTime || centeredClock.settings.showDate));
  const weatherOn = clockWeather.installed && clockWeather.settings.showWeather && collapsedLayout.includes("weather");
  const weather = useCurrentWeather(weatherOn, clockWeather.settings.location);
  // A pending update shows a red dot even collapsed, so it is not missed.
  const updatePending = useUpdatePending();
  const { didDragRef, prepareWindowDrag, handleWindowDragMove, cancelWindowDrag } =
    useWindowDragGesture(isTucked || positionLocked, onWindowDragStart);
  const pulseClassName = [
    "island__pulse",
    `island__pulse--agent-${agentVisualState}`,
  ].join(" ");
  const shownAgent = collapsedItem === "agent" ? agentSession : null;

  // The text and the status icons, placed in the order Settings → Appearance arranged.
  const slots: Record<CollapsedSlot, ReactNode> = {
    // The agent light opens the Agent page; the text reopens the last page.
    pulse: (
      <button
        className="island__agent-light"
        type="button"
        aria-label={t.island.agentPage}
        onPointerDown={prepareWindowDrag}
        onPointerMove={handleWindowDragMove}
        onPointerUp={cancelWindowDrag}
        onPointerCancel={cancelWindowDrag}
        onClick={(event) => {
          if (event.detail !== 0 && didDragRef.current) return;
          event.stopPropagation();
          onOpenPage("agents");
        }}
      >
        <span className={pulseClassName} />
      </button>
    ),
    clock: clockWeatherVisible && <CollapsedClock active={!isExpanded && !isTucked} />,
    centeredClock: !centerClock && clock,
    offWorkCountdown: offWork.installed && offWork.settings.showCountdown && !quotaAlert && !batteryAlert
      && <CollapsedCountdown active={!isExpanded && !isTucked} onOpen={() => onOpenPage("offWorkCountdown")} />,
    todoIcon: todoBadge && !quotaAlert && !batteryAlert && (
      <button type="button" className="island__todo-icon"
        aria-label={todoBadge.count === 0 ? t.island.allTodosDone : t.island.pendingTodos(todoBadge.count)} onClick={() => onOpenPage("todo")}>
        <TodoNotebookIcon settings={todoBadge.settings} count={todoBadge.count} />
      </button>
    ),
    weather: weatherOn && weather && clockWeather.settings.location
      ? <CollapsedWeather location={clockWeather.settings.location} reading={weather} /> : null,
    text: (
      <div className="island__text-slot">
        <button
          className="island__open-button"
          type="button"
          aria-label={t.island.expand(todoBadge && collapsedTaskTitle && !quotaAlert && !batteryAlert
            ? `${collapsedLabel} · ${t.island.pendingTodos(todoBadge.count)}` : collapsedLabel)}
          aria-expanded={isExpanded}
          aria-controls="island-panel"
          onPointerDown={prepareWindowDrag}
          onPointerMove={handleWindowDragMove}
          onPointerUp={cancelWindowDrag}
          onPointerCancel={cancelWindowDrag}
          onClick={(event) => {
            if (event.detail === 0 || !didDragRef.current) {
              onOpenPage(batteryAlert ? "plugin:device-battery" : page);
            }
          }}
        >
          {updatePending && <span className="island-update-dot island-update-dot--inline" aria-hidden="true" />}
          <span className="island__summary">
            <span className="island__summary-row">
              {quotaAlert ? (
                <QuotaAlertPopup alert={quotaAlert} />
              ) : batteryAlert ? <BatteryAlertPopup alert={batteryAlert} /> : <>
              {showCollapsedText && brandText !== null && collapsedItem !== "centeredClock" && (
                <span className="island__brand">{brandText}</span>
              )}
              {showCollapsedText && shownAgent && (
                <span className="island__agent-session" key={`${shownAgent.label}:${shownAgent.title}`}>
                  {showTitle && <span className="island__agent-session-separator">·</span>}
                  {shownAgent.provider ? (
                    <AgentProviderIcon provider={shownAgent.provider} size={16} />
                  ) : (
                    <Bot className="island__agent-session-bot" size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" />
                  )}
                  <span className="island__agent-session-title">{shownAgent.title}</span>
                </span>
              )}
              {showCollapsedText && collapsedItem === "todo" && collapsedTaskTitle && (todoTimer && !todoRotation ? (
                <span className={`island__active-task island__active-task--timed${isTodoTimerEndingSoon(todoTimer) ? " island__active-task--ending" : ""}`} key={collapsedTaskTitle}>
                  {showTitle ? "· " : ""}
                  <>
                    <span className="island__active-task-title">{collapsedTaskTitle}</span>
                    <span className="island__timer-pill">
                      {todoTimer.notified ? t.todo.timeUp : <TodoCountdown endsAt={todoTimer.endsAt} warning={isTodoTimerEndingSoon(todoTimer)} />}
                    </span>
                  </>
                </span>
              ) : <CollapsedTodoContent title={collapsedTaskTitle} prefix={showTitle ? "· " : ""} rotation={todoRotation} />)}
              {showCollapsedText && collapsedItem === "todo" && !collapsedTaskTitle && collapsedTodoCount !== null && (
                <span className="island__todo-count">
                  {showTitle && pendingText === null ? "· " : ""}
                  {collapsedTodoCount === 0 ? t.island.allTodosDone : pendingText ?? t.island.pendingTodos(collapsedTodoCount)}
                </span>
              )}
              </>}
            </span>
          </span>
        </button>
      </div>
    ),
    shelf: shelfCount !== null && shelfCount > 0 && (
      <button className="island-shelf-count" type="button" aria-label={t.island.shelfCount(shelfCount)} onClick={() => onOpenPage("shelf")}>
        <Inbox size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" />
        <span>{shelfCount}</span>
      </button>
      ),
    battery: battery && (
      <BatteryStatusButton
        snapshot={battery}
        estimate={batteryEstimate}
        displayMode={batteryDisplay}
        readoutStyle={batteryReadoutStyle}
        onOpen={() => onOpenPage("battery")}
      />
    ),
    agents: agentSessionCount === null ? (
      <button
        className="island__quiet-button"
        type="button"
        aria-label={t.island.collapseIsland}
        onClick={(event) => {
          event.stopPropagation();
          onTuck();
        }}
      />
      ) : agentSessionCount > 0 ? (
      <button
        className="island-agent-count"
        type="button"
        aria-label={t.agent.sessions.activeCount(agentSessionCount)}
        onClick={(event) => {
          event.stopPropagation();
          onOpenPage("agents");
        }}
      >
        {agentSessionCount}
      </button>
      ) : null,
  };

  return (
    <div
      className={`island__collapsed${centerClock && centeredClockVisible ? " island__collapsed--centered-clock" : ""}`}
      aria-hidden={isExpanded}
      inert={isExpanded}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onOpenPage(page);
        }
      }}
    >
      {centerClock && clock}
      {collapsedOrder.map((slot) => slot === "text" ? <Fragment key={slot}>{slots.text}</Fragment>
        : <CollapsedPresence key={slot} className="island__status-slot" animate={animateWidth}>
          {collapsedLayout.includes(slot) && slots[slot]}
        </CollapsedPresence>)}
    </div>
  );
}
