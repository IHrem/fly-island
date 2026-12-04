import type { IslandSettings } from "../../features/appearance/types";
import { ShelfSettingsGroup } from "./ShelfSettingsGroup";

/** Settings → Files: the file shelf's switch and when files leave it. */
export function ShelfSettingsPage({
  settings,
  onSettingsChange,
}: {
  settings: IslandSettings;
  onSettingsChange: (settings: IslandSettings) => void;
}) {
  return <ShelfSettingsGroup settings={settings} onSettingsChange={onSettingsChange} />;
}
