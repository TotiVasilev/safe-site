import type { CustomMeasurement } from "@/data/products";

function measurementText(value: unknown): string {
  return typeof value === "number" && Number.isFinite(value)
    ? String(value)
    : typeof value === "string" ? value.trim() : "";
}

export function parseCustomMeasurements(raw: unknown): CustomMeasurement[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const item = entry as Record<string, unknown>;
    const label = measurementText(item.label);
    const value = measurementText(item.value);
    if (!label || !value || value === "-" || value === "—") return [];
    return [{
      label,
      value,
      unit: measurementText(item.unit) || undefined,
      caption: measurementText(item.caption) || undefined,
    }];
  });
}

// Existing mass fields are in kg. Leave values with explicit units or notes
// untouched, and never append a second unit.
export function formatModelWeight(value: string): string {
  const clean = value.trim();
  return /^\d+(?:[.,]\d+)?$/.test(clean) ? clean + " kg" : clean;
}

export function measurementRows(items: CustomMeasurement[]): CustomMeasurement[][] {
  const rows: CustomMeasurement[][] = [];
  const long = (item: CustomMeasurement) =>
    item.label.length > 18 || (item.value + (item.unit || "")).length > 15 ||
    (item.caption || "").length > 30;
  const veryLong = (item: CustomMeasurement) =>
    item.label.length > 55 || item.value.length > 36 || (item.caption || "").length > 60;
  for (let i = 0; i < items.length;) {
    const next = items.slice(i, i + 3);
    const wideAt = next.findIndex(veryLong);
    const count = wideAt === 0 ? 1 : wideAt > 0 ? wideAt : next.some(long) ? Math.min(2, next.length) : next.length;
    rows.push(items.slice(i, i + count));
    i += count;
  }
  return rows;
}
