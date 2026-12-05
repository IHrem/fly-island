import { paintGlassBend } from "../src/windows/island/glassBendPaint";

function paintDesktop(context: CanvasRenderingContext2D, width: number, height: number, strictWall: boolean) {
  if (strictWall) {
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

  context.strokeStyle = "rgba(255,255,255,0.72)";
  context.lineWidth = 3;
  context.beginPath();
  context.arc(width * 0.28, height * 0.42, Math.min(width, height) * 0.36, 0, Math.PI * 2);
  context.stroke();

  context.fillStyle = "rgba(255,255,255,0.9)";
  for (let i = 0; i < 7; i += 1) {
    context.fillRect(width * 0.3 + i * 26, height * 0.055, 3, height * 0.16);
  }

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

/** Paints a simulated desktop behind the demo island and feeds `.island__glass-backdrop canvas` for liquid glass. */
export function startGlassBackdrop(strictWall = false) {
  const desktop = document.createElement("canvas");
  desktop.className = "fake-desktop";
  desktop.style.cssText = "position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0;";
  document.body.prepend(desktop);
  const rootEl = document.getElementById("root");
  if (rootEl) {
    rootEl.style.position = "relative";
    rootEl.style.zIndex = "1";
  }
  const desktopContext = desktop.getContext("2d")!;

  const wallpaper = document.createElement("canvas");
  let paved = "";
  let lastBendKey = "";
  let lastBackdropKey = "";

  const getRatio = () => Math.min(window.devicePixelRatio || 1, 1.5);

  const paveWallpaper = () => {
    const ratio = getRatio();
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    const key = `${width}x${height}x${ratio}`;
    if (key === paved) return false;
    paved = key;
    wallpaper.width = width;
    wallpaper.height = height;
    const context = wallpaper.getContext("2d")!;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    paintDesktop(context, window.innerWidth, window.innerHeight, strictWall);
    return true;
  };

  const blit = (target: HTMLCanvasElement, context: CanvasRenderingContext2D) => {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(wallpaper, 0, 0, target.width, target.height);
  };

  const syncBackdrop = () => {
    const repaved = paveWallpaper();
    if (repaved) {
      desktop.width = wallpaper.width;
      desktop.height = wallpaper.height;
      blit(desktop, desktopContext);
    }

    const base = document.querySelector<HTMLCanvasElement>(".island__glass-backdrop canvas");
    if (!base) return;

    const backdropKey = `${wallpaper.width}x${wallpaper.height}`;
    if (repaved || backdropKey !== lastBackdropKey || base.width !== wallpaper.width || base.height !== wallpaper.height) {
      lastBackdropKey = backdropKey;
      base.width = wallpaper.width;
      base.height = wallpaper.height;
      const context = base.getContext("2d");
      if (context) blit(base, context);
      const root = document.documentElement;
      if (root.dataset.glassBackdrop !== "live") root.dataset.glassBackdrop = "live";
      base.parentElement?.style.setProperty("--glass-backdrop-luma", "0.24");
    }

    const bendKey = `${base.clientWidth}x${base.clientHeight}`;
    if (bendKey !== lastBendKey) {
      lastBendKey = bendKey;
      paintGlassBend();
    }
  };

  syncBackdrop();
  window.addEventListener("resize", syncBackdrop);
  const observer = new MutationObserver(syncBackdrop);
  observer.observe(document.body, { childList: true, subtree: true });
}
