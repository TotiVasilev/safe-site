import { SAFE_MODEL_URL, studioEnvironment } from "./safeSceneAssets";

let scenePromise: Promise<typeof import("./SafeScene")> | undefined;
const hinted = new Set<string>();

function hint(url: string) {
  if (hinted.has(url)) return;
  hinted.add(url);
  const link = document.createElement("link");
  link.rel = "preload";
  link.as = "fetch";
  link.href = url;
  link.crossOrigin = "anonymous";
  document.head.appendChild(link);
}

// The heavy engine is loaded only by desktop intent or the desktop scene itself.
export function loadSafeScene() {
  if (!scenePromise) {
    if (typeof document !== "undefined") {
      hint(SAFE_MODEL_URL);
      if ("files" in studioEnvironment) hint(studioEnvironment.files);
    }
    scenePromise = import("./SafeScene").then((scene) => {
      scene.preloadSafeSceneAssets();
      return scene;
    }).catch((error) => {
      scenePromise = undefined;
      throw error;
    });
  }
  return scenePromise;
}

export function warmSafeScene() {
  if (!window.matchMedia("(min-width: 1024px)").matches) return;
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType || "")) return;
  void loadSafeScene().catch(() => {
    // Navigation still works if speculative loading fails.
  });
}
