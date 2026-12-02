"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { CustomMeasurement } from "@/data/products";
import { compactMeasurementLayout, measurementSpans, type MeasurementFit, type MeasurementSpan } from "@/data/model-measurements";

const cardClass = "min-w-0 rounded-xl bg-neutral-50 px-3 py-3";
const spanClass = { 2: "col-span-2", 3: "col-span-3", 6: "col-span-6" } as const;

function CardContents({ item }: { item: CustomMeasurement }) {
  return (
    <>
      <dt className="text-xs font-medium text-[#374151] [overflow-wrap:anywhere]">{item.label}</dt>
      <dd className="mt-1 text-lg font-medium tabular-nums sm:text-xl [overflow-wrap:anywhere]">
        {item.value}{item.unit && <> <span className="text-sm font-normal text-[#374151]">{item.unit}</span></>}
      </dd>
      {item.caption && <dd className="text-xs font-medium text-[#374151] [overflow-wrap:anywhere]">{item.caption}</dd>}
    </>
  );
}

export default function MeasurementCards({
  items,
  standardCount = 0,
  fieldKeys,
}: {
  items: CustomMeasurement[];
  standardCount?: number;
  fieldKeys?: string[];
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ signature: string; spans: MeasurementSpan[]; rowStarts: number[] } | null>(null);
  const signature = JSON.stringify([standardCount, items]);
  const hasCustom = items.length > standardCount;
  const spans = layout?.signature === signature && hasCustom ? layout.spans : [];
  const rowStarts = layout?.signature === signature && hasCustom ? layout.rowStarts : [];

  useLayoutEffect(() => {
    const root = rootRef.current;
    const probes = probeRef.current;
    if (!root || !probes || !hasCustom) return;
    let active = true;
    const measure = () => {
      if (!active || !root.clientWidth) return;
      const reference = probes.querySelector<HTMLElement>("[data-normal-reference]");
      if (!reference) return;
      const normalHeight = reference.getBoundingClientRect().height;
      if (!normalHeight) return;
      const fits: MeasurementFit[] = Array.from({ length: items.length }, (): MeasurementFit => "normal");
      for (let i = standardCount; i < items.length; i++) {
        const third = probes.querySelector<HTMLElement>(`[data-third="${i}"]`);
        const half = probes.querySelector<HTMLElement>(`[data-half="${i}"]`);
        if (!third || !half) continue;
        // Test actual rendered height, not character count. A short custom
        // value that fits the normal three-line card stays at one-third width.
        if (third.getBoundingClientRect().height > normalHeight + 1) {
          fits[i] = half.getBoundingClientRect().height > normalHeight + 1 ? "full" : "half";
        }
      }
      // Match the site's existing desktop breakpoint. At smaller sizes a
      // multiline title/value/caption grows vertically, not past half width.
      const desktop = window.matchMedia("(min-width: 1024px)").matches;
      const next = desktop
        ? { spans: measurementSpans(fits), rowStarts: [] }
        : compactMeasurementLayout(fits, standardCount);
      setLayout((previous) =>
        previous?.signature === signature && previous.spans.join(",") === next.spans.join(",") && previous.rowStarts.join(",") === next.rowStarts.join(",")
          ? previous : { signature, ...next });
    };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(root);
    observer?.observe(probes);
    probes.querySelectorAll<HTMLElement>("[data-normal-reference], [data-third], [data-half]").forEach((node) => observer?.observe(node));
    window.addEventListener("resize", measure);
    void document.fonts?.ready.then(measure);
    return () => {
      active = false;
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [signature, standardCount, hasCustom, items.length]);

  if (!items.length) return null;
  return (
    <div ref={rootRef} className="relative mt-4">
      <dl className="grid grid-cols-6 gap-2" data-model-measurements="">
        {items.map((item, index) => (
          <div key={index} data-cms-spec-field={fieldKeys?.[index]} className={`${cardClass} ${spanClass[spans[index] ?? 2]}${rowStarts.includes(index) ? " col-start-1" : ""}`}>
            <CardContents item={item} />
          </div>
        ))}
      </dl>
      {hasCustom && (
        <div ref={probeRef} aria-hidden="true" className="pointer-events-none invisible absolute inset-x-0 top-0 h-0 overflow-hidden">
          <dl className="grid grid-cols-6 items-start gap-2">
            <div data-normal-reference="" className={`${cardClass} col-span-2`}>
              <CardContents item={{ label: "H", value: "1000", caption: "Dimension" }} />
            </div>
            {items.slice(standardCount).map((item, i) => (
              <div key={i} data-third={standardCount + i} className={`${cardClass} col-span-2`}>
                <CardContents item={item} />
              </div>
            ))}
          </dl>
          <dl className="grid grid-cols-6 items-start gap-2">
            {items.slice(standardCount).map((item, i) => (
              <div key={i} data-half={standardCount + i} className={`${cardClass} col-span-3`}>
                <CardContents item={item} />
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
