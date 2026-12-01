"use client";

import { useEffect, useRef, useState } from "react";
import MeasurementCards from "@/components/ui/MeasurementCards";
import { applySpecificationDraft, formatModelWeight, standardMeasurementFields } from "@/data/model-measurements";
import type { ProductModel } from "@/data/products";

function parseDimensions(value?: string) {
  if (!value) return ["", "", ""];
  const parts = value.split(/\s*[x×хХ;,/]\s*/i).map((part) => part.trim()).filter(Boolean);
  return parts.length === 3 ? parts : [value, "", ""];
}

const measurementLabelColor = "text-[#374151]";

export default function ModelSpecifications({ model: published, modelIndex, locale }: { model: ProductModel; modelIndex: number; locale: "bg" | "en" }) {
  const en = locale === "en";
  const t = (bg: string, english: string) => en ? english : bg;
  const [drafts, setDrafts] = useState<Record<string, unknown>[] | null>(null);
  const lastSignature = useRef("");
  useEffect(() => {
    // The CMS uses a same-origin iframe with an explicit preview flag.
    // Normal public pages never consume unsaved editor data.
    if (window.parent === window || new URLSearchParams(window.location.search).get("cms_preview") !== "1") return;
    function receive(event: Event) {
      const detail = (event as CustomEvent<unknown>).detail;
      if (!Array.isArray(detail)) return;
      const signature = JSON.stringify(detail);
      if (lastSignature.current === signature) return;
      lastSignature.current = signature;
      setDrafts(detail);
    }
    window.addEventListener("tetraedar:model-specification-draft", receive);
    return () => window.removeEventListener("tetraedar:model-specification-draft", receive);
  }, []);
  const draft = drafts?.[modelIndex];
  const model = draft && typeof draft === "object" ? applySpecificationDraft(published, draft, locale) : published;
  const legacyExternal = parseDimensions(model.dimensions);
  const legacyInternal = parseDimensions(model.internalDimensions);
  const external = [model.height || legacyExternal[0], model.width || legacyExternal[1], model.depth || legacyExternal[2]];
  const internal = [model.innerHeight || legacyInternal[0], model.innerWidth || legacyInternal[1], model.innerDepth || legacyInternal[2]];
  const standardMeasurements = [
    [t("Височина H", "Height H"), external[0], t("Външен размер", "External dimension")],
    [t("Ширина B", "Width B"), external[1], t("Външен размер", "External dimension")],
    [t("Дълбочина L", "Depth L"), external[2], t("Външен размер", "External dimension")],
    [t("Височина H₁", "Height H₁"), internal[0], t("Вътрешен размер", "Internal dimension")],
    [t("Ширина B₁", "Width B₁"), internal[1], t("Вътрешен размер", "Internal dimension")],
    [t("Дълбочина L₁", "Depth L₁"), internal[2], t("Вътрешен размер", "Internal dimension")],
    ].map(([label, value, caption], index) => ({ label, value, caption, field: standardMeasurementFields[index] }))
    .filter(({ value }) => Boolean(value && value.trim() && value.trim() !== "—" && value.trim() !== "-"));
  const custom = model.customMeasurements ?? [];
  const customSpecifications = model.customSpecifications ?? [];
  const hasMeasurements = Boolean(custom.length || customSpecifications.length || model.dimensions || model.internalDimensions || model.height || model.width || model.depth || model.innerHeight || model.innerWidth || model.innerDepth || model.weight || model.volume || model.resistance);

  return (
    <div data-cms-model-specifications="">
          {hasMeasurements ? (
            <>
              <MeasurementCards items={[...standardMeasurements, ...custom]} standardCount={standardMeasurements.length} fieldKeys={[...standardMeasurements.map((item) => item.field), ...custom.map(() => "customMeasurements")]} />
              {(model.weight || model.volume || model.resistance || customSpecifications.length > 0) && (
                <dl className="mt-4 divide-y divide-black/10 rounded-xl border border-black/10 px-4">
                  {model.weight && <div data-cms-spec-field="weight" className="flex justify-between gap-4 py-3 text-sm"><dt className={`font-medium ${measurementLabelColor}`}>{t("Маса", "Weight")}</dt><dd className="font-medium">{formatModelWeight(model.weight)}</dd></div>}
                  {model.volume && <div className="flex justify-between gap-4 py-3 text-sm"><dt className={`font-medium ${measurementLabelColor}`}>{t("Обем", "Volume")}</dt><dd className="font-medium">{model.volume}</dd></div>}
                  {model.resistance && <div className="flex justify-between gap-4 py-3 text-sm"><dt className={`font-medium ${measurementLabelColor}`}>{t("Клас на устойчивост", "Resistance class")}</dt><dd className="font-medium">{model.resistance}</dd></div>}
                  {customSpecifications.map((item, index) => (
                    <div key={index} data-cms-spec-field="customSpecifications" className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-sm">
                      <dt className={`min-w-0 max-w-full flex-[1_1_40%] font-medium [overflow-wrap:anywhere] ${measurementLabelColor}`}>{item.label}</dt>
                      <dd className="min-w-0 max-w-full flex-[0_1_auto] text-right font-medium [overflow-wrap:anywhere]">{item.value}{item.unit && <> {item.unit}</>}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </>
          ) : (
            <p className="mt-4 rounded-xl bg-neutral-50 p-5 text-sm leading-6 text-black/55">{t("Размерите за този модел все още не са въведени.", "Dimensions for this model have not been entered yet.")}</p>
          )}
    </div>
  );
}
