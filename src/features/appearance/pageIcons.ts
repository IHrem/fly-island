import { FolderInput, History, Languages, ListChecks, Music2, PackageCheck, Timer, type LucideIcon } from "lucide-react";
import { NotebookBatteryIcon } from "../battery/NotebookBatteryIcon";
import type { PageDot } from "./types";

export const PAGE_ICONS: Record<PageDot, LucideIcon> = {
  todo: ListChecks,
  borrow: PackageCheck,
  music: Music2,
  shelf: FolderInput,
  translation: Languages,
  // The notebook battery keeps the mark its card and its settings entry use; the plain cell
  // outline belongs to "设备电量与音频".
  battery: NotebookBatteryIcon,
  offWorkCountdown: Timer,
  history: History,
};
