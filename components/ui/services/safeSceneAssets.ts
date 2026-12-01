import manifest from "@/data/safe-scene-assets.json";

export const SAFE_MODEL_URL = "/models/safe_model.glb";
// The original preset is a fail-safe if a build could not download its exact HDR.
export const studioEnvironment: { files: string } | { preset: "studio" } =
  manifest.studioFile ? { files: manifest.studioFile } : { preset: "studio" };
