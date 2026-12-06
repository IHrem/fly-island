import { useFileShelf } from "../../features/file-shelf/useFileShelf";
import type { IslandSettings } from "../../features/appearance/types";

/** The file shelf's own state. What a drop on the island becomes is decided in useIslandDrop.ts. */
export function useIslandShelf(settings: IslandSettings) {
  return useFileShelf(settings.shelfEnabled, {
    maxItems: settings.shelfMaxItems,
    maxAgeDays: settings.shelfAutoCleanupDays,
    removeMissing: settings.shelfRemoveMissing,
    removeAfterDragOut: settings.shelfRemoveAfterDragOut,
  });
}
