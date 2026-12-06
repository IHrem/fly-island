import { useCallback, useEffect, useMemo } from "react";
import type { IslandSettings } from "../../features/appearance/types";
import { useNativePlugins, usePlugins } from "../../features/plugins";
import { PLUGIN_RUNTIME_ENABLED } from "../../features/releaseFlags.ts";
import { pluginPagesFrom, resolveIslandPage, type IslandFeatures } from "./features";
import type { IslandPage } from "./types";
import type { IslandModeReason } from "./diagnosticMode";

type IslandFeatureOptions = {
  settings: IslandSettings;
  page: IslandPage;
  /** The Battery plugin is installed and this computer has a battery. */
  hasBattery: boolean;
  setPage: (page: IslandPage) => void;
  openIslandPage: (page: IslandPage, reason?: IslandModeReason) => void;
};

/**
 * The modules switched on, and the island kept consistent with them: an open page that gets
 * switched off moves to one still on, and opening a page that is off opens the first one on
 * instead (or nothing when all are off).
 */
export function useIslandFeatures({
  settings,
  page,
  hasBattery,
  setPage,
  openIslandPage,
}: IslandFeatureOptions) {
  const plugins = usePlugins();
  const nativePlugins = useNativePlugins();
  const pluginPages = useMemo(
    () => (PLUGIN_RUNTIME_ENABLED ? pluginPagesFrom(plugins.registry.installed, plugins.live) : []),
    [plugins],
  );
  const features = useMemo<IslandFeatures>(() => ({
    todo: settings.todoEnabled,
    borrow: settings.borrowEnabled,
    shelf: settings.shelfEnabled,
    sticker: settings.stickerEnabled,
    agents: settings.agentStatusEnabled,
    translation: settings.translationEnabled && settings.translationTarget === "island",
    pluginPages,
    battery: hasBattery,
    offWorkCountdown: nativePlugins.offWorkCountdown,
  }), [settings.agentStatusEnabled, settings.borrowEnabled, settings.shelfEnabled, settings.stickerEnabled, settings.todoEnabled, settings.translationEnabled, settings.translationTarget, hasBattery, pluginPages, nativePlugins.offWorkCountdown]);

  useEffect(() => {
    const next = resolveIslandPage(page, features);
    if (next && next !== page) setPage(next);
    else if (!next && page === "battery") setPage("settings");
  }, [features, page, setPage]);

  const openEnabledPage = useCallback((target: IslandPage, reason?: IslandModeReason) => {
    const next = resolveIslandPage(target, features);
    if (next) openIslandPage(next, reason);
  }, [features, openIslandPage]);

  return { features, openEnabledPage };
}
