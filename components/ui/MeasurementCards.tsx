import type { CustomMeasurement } from "@/data/products";
import { measurementRows } from "@/data/model-measurements";

export default function MeasurementCards({ items }: { items: CustomMeasurement[] }) {
  if (!items.length) return null;
  return (
    <dl className="mt-4 grid grid-cols-6 gap-2" data-model-measurements="">
      {measurementRows(items).flatMap((row, rowIndex) =>
        row.map((item, index) => (
          <div key={`${rowIndex}-${index}`} className={`min-w-0 rounded-xl bg-neutral-50 px-3 py-3 ${row.length === 3 ? "col-span-2" : row.length === 2 ? "col-span-3" : "col-span-6"}`}>
            <dt className="text-xs font-medium text-[#374151] [overflow-wrap:anywhere]">{item.label}</dt>
            <dd className="mt-1 text-lg font-medium tabular-nums sm:text-xl [overflow-wrap:anywhere]">
              {item.value}{item.unit && <> <span className="text-sm font-normal text-[#374151]">{item.unit}</span></>}
            </dd>
            {item.caption && <dd className="text-xs font-medium text-[#374151] [overflow-wrap:anywhere]">{item.caption}</dd>}
          </div>
        ))
      )}
    </dl>
  );
}
