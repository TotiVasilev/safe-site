"use client";

import { useEffect, useState } from "react";

type Slide = { image: string; alt?: string };
const defaultSlides: Slide[] = [
  { image: "/hero/stack/slide-1.webp", alt: "Детайл на сейфова врата и заключващ механизъм" },
  { image: "/hero/stack/slide-2.webp", alt: "Банкови сейфови касети" },
  { image: "/hero/stack/slide-3.webp", alt: "Отворена трезорна врата със светлина" },
];

export default function HeroImageStack({ slides: configuredSlides, mobileImage, locale = "bg" }: { slides?: Slide[]; mobileImage?: string; locale?: "bg" | "en" }) {
  const [draftSlides, setDraftSlides] = useState<Slide[] | null>(null);
  const configured = (draftSlides ?? configuredSlides ?? []).filter((slide) => slide?.image?.trim());
  const slides = configured.length ? configured : mobileImage?.trim() ? [{ image: mobileImage.trim() }] : defaultSlides;
  const [active, setActive] = useState(0);
  const activeIndex = active % slides.length;

  useEffect(() => {
    // Only the embedded CMS preview can override the published slideshow.
    if (window.parent === window || new URLSearchParams(window.location.search).get("cms_preview") !== "1") return;
    const update = (event: Event) => {
      const value = (event as CustomEvent<unknown>).detail;
      if (!Array.isArray(value)) return;
      const next: Slide[] = value.filter((slide) => slide && typeof slide.image === "string" && slide.image.trim()).map((slide) => ({ image: slide.image, alt: typeof slide.alt === "string" ? slide.alt : undefined }));
      setDraftSlides((previous) => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    };
    window.addEventListener("tetraedar:hero-slides", update);
    return () => window.removeEventListener("tetraedar:hero-slides", update);
  }, []);

  useEffect(() => {
    if (slides.length < 2) return;
    const mobile = window.matchMedia("(max-width: 1023px)");
    let timer: number | undefined;
    const sync = () => {
      if (timer !== undefined) window.clearInterval(timer);
      timer = undefined;
      if (mobile.matches && !document.hidden) {
        timer = window.setInterval(() => setActive((current) => (current + 1) % slides.length), 3000);
      }
    };
    sync();
    mobile.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      if (timer !== undefined) window.clearInterval(timer);
      mobile.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [slides.length]);

  return (
    <div className="b-stack" data-cms-field="heroSlides" role="img" aria-label={locale === "en" ? "Images of TETRAEDAR security solutions" : "Снимки на решения за сигурност от ТЕТРАЕДЪР"}>
      {slides.map((slide, index) => (
        <div
          key={`${slide.image}-${index}`}
          className={`b-stack-fade${index === activeIndex ? " is-active" : ""}`}
          style={{ backgroundImage: `url(${JSON.stringify(slide.image)})` }}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}
