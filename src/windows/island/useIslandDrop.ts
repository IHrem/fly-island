import { useEffect, useRef, useState } from "react";
import { listenFileDrop } from "../../features/file-shelf/api";
import type { FileShelfController } from "../../features/file-shelf/useFileShelf";
import type { StickerController } from "../../features/stickers/useSticker";
import { areStickerPaths } from "../../features/stickers/stickerImage";
import type { IslandSettings } from "../../features/appearance/types";
import type { IslandPage } from "./types";
import type { useIslandNavigation } from "./useIslandNavigation";

type IslandDropOptions = {
  settings: IslandSettings;
  navigation: ReturnType<typeof useIslandNavigation>;
  shelf: Pick<FileShelfController, "addPaths" | "isDraggingOut">;
  sticker: Pick<StickerController, "takePaths">;
};

/**
 * What a drop on the island becomes. The window receives dropped files as paths, one event for
 * the whole drag, so exactly one place may answer it: two listeners would each open their own page
 * and fight over the island.
 *
 * Pictures go to the stickers — that is the whole point of dropping one on the island — unless the
 * file shelf is already open, in which case the user is filing, not sending. Everything else goes
 * to the shelf, which is also what a drop does when the stickers are switched off.
 *
 * A drag that leaves without dropping puts the island back as it was (collapsed, tucked, or on
 * the page it had). Returns whether a drag is over the island, and which page is expecting it.
 */
export function useIslandDrop({ settings, navigation, shelf, sticker }: IslandDropOptions) {
  const [dropping, setDropping] = useState<IslandPage | null>(null);
  // The same page for the listener, which was bound once and cannot read the state.
  const targetRef = useRef<IslandPage | null>(null);
  const latestRef = useRef({ settings, navigation, shelf, sticker });
  // How to undo the page change a drag made, until it drops or leaves.
  const restoreRef = useRef<(() => void) | null>(null);
  // The current drag is not wanted here (its page is off, or it may not open one).
  const ignoringRef = useRef(false);

  useEffect(() => {
    latestRef.current = { settings, navigation, shelf, sticker };
  });

  useEffect(() => {
    let didCancel = false;
    let unlisten: (() => void) | null = null;

    const pageFor = (paths: string[]): IslandPage | null => {
      const current = latestRef.current;
      const { page, mode } = current.navigation;
      const shelfOpen = mode === "expanded" && page === "shelf";
      if (current.settings.stickerEnabled && !shelfOpen && areStickerPaths(paths)) return "sticker";
      if (current.settings.shelfEnabled) return "shelf";
      return null;
    };

    const expand = (page: IslandPage) => {
      const current = latestRef.current;
      const { mode, page: previous, isTucked, isPeeking, openIslandPage, setPage, collapseIsland, tuckIsland, minimizeToEdge } = current.navigation;
      restoreRef.current = isTucked
        ? tuckIsland
        : isPeeking
          ? minimizeToEdge
          : mode === "collapsed"
            ? collapseIsland
            : () => setPage(previous);
      openIslandPage(page);
    };

    void listenFileDrop((event) => {
      const current = latestRef.current;
      // A shelf item dragged out and back over the island is not a new file.
      if (current.shelf.isDraggingOut()) return;

      if (event.type === "enter") {
        const target = pageFor(event.paths);
        if (!target) {
          ignoringRef.current = true;
          return;
        }
        const alreadyThere = current.navigation.mode === "expanded" && current.navigation.page === target;
        targetRef.current = target;
        setDropping(target);
        // The shelf has its own rule for opening on a drag; the stickers always open.
        if (alreadyThere || (target === "shelf" && !current.settings.shelfExpandOnDrop)) return;
        expand(target);
      } else if (ignoringRef.current) {
        ignoringRef.current = false;
      } else if (event.type === "drop") {
        const target = targetRef.current;
        targetRef.current = null;
        setDropping(null);
        restoreRef.current = null;
        if (target === "sticker") void latestRef.current.sticker.takePaths(event.paths);
        else if (target === "shelf") void latestRef.current.shelf.addPaths(event.paths);
      } else {
        targetRef.current = null;
        setDropping(null);
        const restore = restoreRef.current;
        restoreRef.current = null;
        restore?.();
      }
    })
      .then((nextUnlisten) => {
        if (didCancel) nextUnlisten();
        else unlisten = nextUnlisten;
      })
      .catch((error) => {
        console.error("Failed to listen for dropped files", error);
      });

    return () => {
      didCancel = true;
      unlisten?.();
    };
  }, []);

  return {
    /** The page a drag is over the island for, or null. */
    dropTarget: dropping,
    isShelfDropping: dropping === "shelf",
    isStickerDropping: dropping === "sticker",
  };
}
