"use client";

import { useState } from "react";
import Image from "next/image";
import ProductDescriptionBlocks from "@/components/ui/ProductDescriptionBlocks";
import ModelSpecifications from "@/components/ui/ModelSpecifications";
import type { ProductAttachment, ProductModel } from "@/data/products";

type Props = { models: ProductModel[]; drawing?: string; productName: string; attachments?: ProductAttachment[]; locale?: "bg" | "en" };

// Shared color for model headings and dimensions.
const measurementLabelColor = "text-[#374151]";

export default function ModelSelector({ models, drawing, productName, attachments = [], locale = "bg" }: Props) {
  const en = locale === "en";
  const t = (bg: string, english: string) => en ? english : bg;
  const [selected, setSelected] = useState(0);
  const model = models[selected];
  if (!model) return null;


  return (
    <section className="mt-32" id="modeli">
      <div className="border-b border-black/10 pb-6">
        <p className="text-xs uppercase tracking-[0.3em] text-black/40">{t("Модели", "Models")}</p>
        <h2 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">{t("Налични модели", "Available Models")}</h2>
      </div>
      <div className="mt-8 grid items-start gap-8 md:grid-cols-2 lg:gap-10">
        <div className="min-w-0 overflow-hidden rounded-2xl border border-black/10 bg-neutral-50">
          <div className="border-b border-black/10 px-5 py-4 text-sm font-medium text-black/65">{t("Схема на размерите", "Dimension Diagram")}</div>
          {drawing ? (
            <div className="relative aspect-[4/3] w-full">
              <Image src={drawing} alt={en ? `Dimension diagram for ${productName}` : `Схема на размерите за ${productName}`} fill unoptimized sizes="(max-width: 767px) 100vw, 50vw" className="object-contain" />
            </div>
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center px-8 text-center text-sm leading-6 text-black/45">
              {t("Техническата схема ще се появи тук, след като бъде добавена в CMS.", "The technical diagram will appear here once it has been added in the CMS.")}
            </div>
          )}
          <p className="border-t border-black/10 px-5 py-3 text-xs text-black/45">{t("Една обща схема за всички модели от серията.", "One shared diagram for all models in this series.")}</p>
        </div>
        <div className="min-w-0">
          <h3 className={`mb-3 text-sm font-medium ${measurementLabelColor}`}>{t("Изберете модел", "Select a Model")}</h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7" role="group" aria-label={t("Изберете модел", "Select a Model")}>
            {models.map((item, index) => (
              <button
                key={`${item.name}-${index}`}
                type="button"
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
                className={`min-w-0 rounded-lg border px-1.5 py-2.5 text-center text-xs font-medium transition-colors ${selected === index ? "border-[#3f7edb] bg-[#3f7edb]/10 text-[#3f7edb]" : "border-black/10 bg-neutral-50 text-black/70 hover:border-black/25 hover:bg-neutral-100"}`}
              >
                <span className="break-words">{(en && item.displayName) || item.name}</span>
              </button>
            ))}
          </div>
          <div data-cms-model-heading="" className="mt-7 flex items-center justify-between gap-2 border-b border-black/10 pb-4">
            <h3 className="min-w-0 break-words text-lg font-medium">{t("Размери на", "Dimensions of")} {(en && model.displayName) || model.name}</h3>
            <span className="shrink-0 text-xs text-black/40">mm</span>
          </div>
          {(model.description || Boolean(model.descriptionBlocks?.length)) && <div className="mt-4"><ProductDescriptionBlocks description={model.description || ""} blocks={model.descriptionBlocks} attachments={attachments} locale={locale} /></div>}
          <ModelSpecifications model={model} modelIndex={selected} locale={locale} />
        </div>
      </div>
    </section>
  );
}
