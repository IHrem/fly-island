// 临时预览壳（不提交）：液态玻璃的边缘折射要看到，得有一块真的「桌子后面的画面」。
// 产品里那是 Rust 的 Desktop Duplication（island/glass_capture.rs）；这里用 canvas 画一块假桌面，
// 并按 useGlassCapture 的方式每帧把它塞进 `.island__glass-backdrop canvas`、置上 data-glass-backdrop，
// 再调 paintGlassBend()，让岛内那块拷贝与真实路径一致。
import React from "react";
import ReactDOM from "react-dom/client";
import "../src/styles/tokens.css";
import "../src/styles/fonts.css";
import "../src/styles/base.css";
import "./demo.css";
import { I18nProvider, LOCALE_STORAGE_KEY } from "../src/i18n";
import { IslandApp } from "../src/windows/island/IslandApp";
import { trackIslandTopEdge } from "../src/windows/island/topEdge";
import { paintGlassBend } from "../src/windows/island/glassBendPaint";
import { installSameWindowStorageEvents } from "../src/lib/sameWindowStorageEvents";
import { AGENT_QUOTA_SOURCES } from "../src/features/appearance/settingsLimits";
import { COLOR_REFRESH_KEY } from "../src/features/appearance/storage";
import { NATIVE_PLUGINS_KEY } from "../src/features/plugins/native/storage";
import { demoData } from "./demoData";
import { installDemoMocks } from "./mocks";
import { startTour } from "./tour";

const query = new URLSearchParams(location.search);
const strictWall = query.get("wall") === "stripes";
const language = query.get("lang") === "en" ? "en" : "zh";
const data = demoData[language];
Object.assign(globalThis, { isTauri: true });

for (const key of Object.keys(localStorage)) {
  if (key.startsWith("fly-island-") && key !== "fly-island-language") localStorage.removeItem(key);
}
const now = Date.now();
localStorage.setItem(LOCALE_STORAGE_KEY, language === "en" ? "en" : "zh-CN");
document.documentElement.lang = language === "en" ? "en" : "zh-CN";
const today = new Date();
localStorage.setItem("fly-island-current-date", `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`);
localStorage.setItem("fly-island-detached-settings", "false");
localStorage.setItem("fly-island-community-invite-seen", "true");
localStorage.setItem(NATIVE_PLUGINS_KEY, JSON.stringify(["kimiCode", "zcode", "antigravity", "relay"]));
localStorage.setItem(COLOR_REFRESH_KEY, "1");
// 与 main.tsx 相同的一份 demo 数据，只把材质换成液态玻璃；强度用产品的默认值（72），
// 不用滑块的顶格，否则边上的色散比真机夸张。
localStorage.setItem("fly-island-settings", JSON.stringify({
  material: "liquidGlass",
  glassIntensity: 72,
  glassBlur: 55,
  islandBackgroundColor: "#000000",
  islandCornerRadius: 16,
  collapsedCornerRadius: 8,
  collapsedPriority: ["todo", "agent"],
  agentQuotaSources: AGENT_QUOTA_SOURCES,
  expandTrigger: "click",
}));
localStorage.setItem("fly-island-todos", JSON.stringify(data.todos.map((title, index) => ({
  id: `t${index}`, title, completed: index === 2, createdAt: now - (3 - index) * 3_600_000,
}))));

installDemoMocks(data, language);
trackIslandTopEdge();
installSameWindowStorageEvents();

// 假桌面：深浅不一的渐变 + 高密度细条纹 + 几块亮斑，位移和色散才有东西可折。
function paintDesktop(context: CanvasRenderingContext2D, width: number, height: number) {
  if (strictWall) {
    // 对照用：45° 黑白粗条，位移和色散都藏不住。
    context.fillStyle = "#101010";
    context.fillRect(0, 0, width, height);
    context.save();
    context.translate(width / 2, height / 2);
    context.rotate(Math.PI / 4);
    for (let x = -width; x < width; x += 22) {
      context.fillStyle = "#ffffff";
      context.fillRect(x, -height, 11, height * 2);
    }
    context.restore();
    return;
  }
  const sky = context.createLinearGradient(0, 0, width * 0.35, height);
  sky.addColorStop(0, "#1a2440");
  sky.addColorStop(0.45, "#221736");
  sky.addColorStop(1, "#0a1020");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  const glow = (x: number, y: number, radius: number, color: string) => {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  };
  glow(width * 0.22, height * 0.2, width * 0.5, "rgba(112,84,255,0.55)");
  glow(width * 0.78, height * 0.32, width * 0.42, "rgba(0,196,255,0.34)");
  glow(width * 0.55, height * 0.9, width * 0.55, "rgba(255,132,64,0.26)");

  // 斜向细纹：竖直条纹被水平位移后几乎看不出来，斜线才会在边带上明显拐弯。
  context.save();
  context.translate(width * 0.5, height * 0.5);
  context.rotate(-0.22);
  context.translate(-width * 0.75, -height * 0.75);
  for (let x = 0; x < width * 1.6; x += 11) {
    context.fillStyle = x % 22 === 0 ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.1)";
    context.fillRect(x, 0, x % 22 === 0 ? 2 : 1, height * 1.6);
  }
  context.restore();
  for (let y = 0; y < height; y += 9) {
    context.fillStyle = "rgba(255,255,255,0.03)";
    context.fillRect(0, y, width, 1);
  }

  // 一个亮环正好压在岛的下半部边上：边带的位移会让它在这里断开、错位。
  context.strokeStyle = "rgba(255,255,255,0.72)";
  context.lineWidth = 3;
  context.beginPath();
  context.arc(width * 0.28, height * 0.42, Math.min(width, height) * 0.36, 0, Math.PI * 2);
  context.stroke();

  // 岛上沿正后方放几条亮线，玻璃的边带就在这儿工作。
  context.fillStyle = "rgba(255,255,255,0.9)";
  for (let i = 0; i < 7; i += 1) {
    context.fillRect(width * 0.3 + i * 26, height * 0.055, 3, height * 0.16);
  }

  // 几块「桌面图标」，给画面一点可辨认的形状。
  context.fillStyle = "rgba(255,255,255,0.14)";
  for (let i = 0; i < 4; i += 1) {
    context.beginPath();
    context.roundRect(38 + i * 76, height - 210, 54, 54, 12);
    context.fill();
  }
  context.fillStyle = "rgba(255,255,255,0.5)";
  context.font = "12px ui-sans-serif";
  context.fillText("Desktop", 40, height - 130);
}

const desktop = document.createElement("canvas");
desktop.className = "fake-desktop";
document.body.prepend(desktop);
const desktopContext = desktop.getContext("2d")!;

// Painted once into an offscreen canvas and then blitted: redrawing the gradients and the hundred
// strokes every frame was the whole cost of this page (about 10fps on a software rasterizer), and
// the wallpaper itself never changes — only where the pane sits over it does.
const WALL_PAD = 240;
const wallpaper = document.createElement("canvas");
let paved = "";
let offset = 0;

function paveWallpaper() {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(window.innerWidth * ratio) + Math.round(WALL_PAD * ratio);
  const height = Math.round(window.innerHeight * ratio);
  const key = `${width}x${height}x${ratio}`;
  if (key === paved) return;
  paved = key;
  wallpaper.width = width;
  wallpaper.height = height;
  const context = wallpaper.getContext("2d")!;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  paintDesktop(context, window.innerWidth + WALL_PAD, window.innerHeight);
}

/** One blit of the paved wallpaper, shifted by `offset` CSS px. */
function blit(target: HTMLCanvasElement, context: CanvasRenderingContext2D, ratio: number) {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.drawImage(
    wallpaper,
    Math.round(offset * ratio),
    0,
    target.width,
    target.height,
    0,
    0,
    target.width,
    target.height,
  );
}

function drawFakeDesktop() {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(window.innerWidth * ratio);
  const height = Math.round(window.innerHeight * ratio);
  if (desktop.width !== width || desktop.height !== height) {
    desktop.width = width;
    desktop.height = height;
  }
  blit(desktop, desktopContext, ratio);
}

let paintedAt = 0;

function pumpFrames(now: number) {
  paveWallpaper();
  const base = document.querySelector<HTMLCanvasElement>(".island__glass-backdrop canvas");
  if (base) {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    if (base.width !== width || base.height !== height) {
      base.width = width;
      base.height = height;
    }
    // The picture drifts a pixel at a time so the bend has something to follow. Every frame of it
    // also re-runs the displacement filter, so the drift keeps to the capture's own 30fps.
    if (now - paintedAt >= 33) {
      paintedAt = now;
      offset = ((1 - Math.cos(now / 2600)) / 2) * WALL_PAD;
      drawFakeDesktop();
      const context = base.getContext("2d");
      if (context) blit(base, context, ratio);
      const root = document.documentElement;
      if (root.dataset.glassBackdrop !== "live") root.dataset.glassBackdrop = "live";
      base.parentElement?.style.setProperty("--glass-backdrop-luma", "0.24");
      paintGlassBend();
    }
  } else {
    // No pane yet: still keep the wallpaper in place under it.
    if (now - paintedAt >= 33) {
      paintedAt = now;
      offset = ((1 - Math.cos(now / 2600)) / 2) * WALL_PAD;
      drawFakeDesktop();
    }
  }
  requestAnimationFrame(pumpFrames);
}

window.addEventListener("pointerdown", () => { document.documentElement.dataset.inputModality = "pointer"; }, true);
window.addEventListener("keydown", (event) => { if (event.key === "Tab") document.documentElement.dataset.inputModality = "keyboard"; }, true);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <I18nProvider>
      <IslandApp />
    </I18nProvider>
  </React.StrictMode>,
);

if (query.get("tour") !== "off") startTour(data, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
requestAnimationFrame(pumpFrames);