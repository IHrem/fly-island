import type { IslandSettings } from "../../features/appearance/types";
import { ModuleSwitchSection } from "./ModuleSwitchSection";
import { useTranslation } from "../../i18n";

/**
 * Settings → Stickers: its switch alone. The page has nothing to configure beyond that — the
 * square, the format and the clipboard call are the feature's own decisions — so it stays one
 * row rather than pretend to have options.
 */
export function StickerSettingsPage({
  settings,
  onSettingsChange,
}: {
  settings: IslandSettings;
  onSettingsChange: (settings: IslandSettings) => void;
}) {
  const t = useTranslation();

  return (
    <ModuleSwitchSection
      label={t.settings.modules.sticker}
      checked={settings.stickerEnabled}
      onChange={(stickerEnabled) => onSettingsChange({ ...settings, stickerEnabled })}
    />
  );
}
