import type { CustomMeasurement, ProductModel } from "@/data/products";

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

// The preview mirrors the published model's locale rules: ordinary technical
// data is authored in BG, while both custom lists belong to the current locale.
export const standardMeasurementFields = ["height", "width", "depth", "innerHeight", "innerWidth", "innerDepth", "weight", "volume", "resistance"] as const;

export function applySpecificationDraft(model: ProductModel, draft: Record<string, unknown>, locale: "bg" | "en"): ProductModel {
  const next = {
    ...model,
    customMeasurements: parseCustomMeasurements(draft.customMeasurements),
    customSpecifications: parseCustomMeasurements(draft.customSpecifications),
  };
  if (locale === "bg") {
    for (const field of standardMeasurementFields) next[field] = measurementText(draft[field]) || undefined;
    // Read legacy dimension strings from the draft, just like the content loader.
    for (const field of ["dimensions", "internalDimensions"] as const) {
      next[field] = measurementText(draft[field]) || undefined;
    }
  }
  return next;
}

// Existing mass fields are in kg. Leave values with explicit units or notes
// untouched, and never append a second unit.
export function formatModelWeight(value: string): string {
  const clean = value.trim();
  return /^\d+(?:[.,]\d+)?$/.test(clean) ? clean + " kg" : clean;
}

// Each entry has a six-column span: normal = 2, wider = 3, full = 6.
export type MeasurementSpan = 2 | 3 | 6;
export type MeasurementFit = "normal" | "half" | "full";

// Only custom cards that overflow at the normal width can initiate widening.
// Unaffected rows (including incomplete rows) keep their original 1/3 widths.
export function measurementSpans(fits: MeasurementFit[]): MeasurementSpan[] {
  const spans: MeasurementSpan[] = [];
  for (let i = 0; i < fits.length;) {
    const row = fits.slice(i, i + 3);
    const wideAt = row.findIndex((fit) => fit !== "normal");
    if (wideAt < 0) {
      spans.push(...row.map(() => 2 as const));
      i += row.length;
      continue;
    }
    if (wideAt === 2 || (wideAt === 1 && row[1] === "full")) {
      // Finish the ordinary cards at their normal widths. The next wide
      // card starts a fresh row (CSS grid uses non-dense auto placement).
      spans.push(...row.slice(0, wideAt).map(() => 2 as const));
      i += wideAt;
      continue;
    }
    if (row[0] === "full") {
      spans.push(6);
      i++;
      continue;
    }
    if (row.length === 1) {
      // A lone custom card that fits at half width must not fill the row.
      spans.push(3);
      i++;
      continue;
    }
    if (row[1] === "full") {
      // A half-width overflow is paired only with another fitting card.
      spans.push(6);
      i++;
      continue;
    }
    spans.push(3, 3);
    i += 2;
  }
  return spans;
}


// On smaller screens, a wrapping custom card is never wider than half a
// row. Preserve all standard cards at one-third width, including incomplete
// rows, and keep half-width custom pairs together in source order.
export function compactMeasurementLayout(fits: MeasurementFit[], standardCount: number): { spans: MeasurementSpan[]; rowStarts: number[] } {
  const spans: MeasurementSpan[] = [];
  const rowStarts: number[] = [];
  let occupied = 0;

  for (let i = 0; i < fits.length;) {
    const wide = i >= standardCount && fits[i] !== "normal";
    const nextWide = i + 1 >= standardCount && i + 1 < fits.length && fits[i + 1] !== "normal";
    // Pair a short custom card with the following wide custom card when
    // both can start a new row; never widen a standard card.
    if (wide || (i >= standardCount && nextWide && occupied === 0)) {
      if (occupied > 0) rowStarts.push(i);
      spans.push(3);
      i++;
      if (i < fits.length) {
        spans.push(3);
        i++;
        occupied = 0;
      } else {
        occupied = 3;
      }
    } else {
      spans.push(2);
      occupied = (occupied + 2) % 6;
      i++;
    }
  }
  return { spans, rowStarts };
}
