"use client";

import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";

import { UI_IMAGE_ASSETS } from "@/lib/mock-content";
import styles from "./home.module.css";

const slides = UI_IMAGE_ASSETS.dashboard.heroSlides;
const rotationDelay = 4000;
const swipeThreshold = 50;

export function HomeHero() {
  const hero = useRef<HTMLElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);
  const [heroVisible, setHeroVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [touching, setTouching] = useState(false);

  const slide = slides[activeSlide];
  const rotating = motionAllowed && pageVisible && heroVisible && !hovering && !touching;

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setMotionAllowed(!preference.matches);
    const updatePage = () => setPageVisible(!document.hidden);
    updateMotion();
    updatePage();
    preference.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updatePage);

    // Pause the timer when the reader scrolls past the banner or leaves the tab.
    const observer = new IntersectionObserver(([entry]) => setHeroVisible(entry.isIntersecting));
    if (hero.current) observer.observe(hero.current);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", updatePage);
      preference.removeEventListener("change", updateMotion);
    };
  }, []);

  useEffect(() => {
    if (!rotating) return;
    // Restart the full interval after a manual change or a temporary pause.
    const timer = window.setTimeout(() => setActiveSlide((activeSlide + 1) % slides.length), rotationDelay);
    return () => window.clearTimeout(timer);
  }, [activeSlide, rotating]);

  function moveSlide(direction: number) {
    setActiveSlide((current) => (current + direction + slides.length) % slides.length);
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    if (event.target instanceof Element && event.target.closest("a")) return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    setTouching(true);
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (start?.id !== event.pointerId) return;
    gesture.current = null;
    setTouching(false);
    if (event.type === "pointercancel") return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) >= swipeThreshold && Math.abs(deltaX) > Math.abs(deltaY)) {
      moveSlide(deltaX < 0 ? 1 : -1);
    }
  }

  return (
    <section
      ref={hero}
      className={styles.hero}
      aria-label="Sorotan beranda LPPM"
      aria-roledescription="karusel"
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovering(true); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") setHovering(false); }}
    >
      <div className={styles.heroGrid} onPointerDown={startSwipe} onPointerUp={finishSwipe} onPointerCancel={finishSwipe}>
        <div className={styles.heroCopy}>
          <div aria-live={motionAllowed ? "off" : "polite"}>
            <div key={slide.lead} className={styles.heroMessage}>
              <h1 className="max-w-[620px] text-pretty text-[clamp(2.2rem,4.4vw,4.25rem)] font-semibold leading-[1.05] tracking-[-0.045em]">
                <span className="text-(--home-accent) md:block">{slide.lead}</span>{" "}
                {slide.title}
              </h1>
              <span className="my-5 block h-0.5 w-12 bg-(--home-accent) md:my-7" aria-hidden="true" />
              <p className="max-w-[460px] text-sm leading-relaxed text-(--home-muted) sm:text-base">
                {slide.description}
              </p>
            </div>
          </div>
          <Link
            href="/catalog"
            className="mt-7 inline-flex min-h-12 items-center gap-4 rounded-full bg-(--home-button) px-6 py-2.5 text-sm font-semibold text-(--home-button-text) transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--home-accent) md:mt-8 md:min-h-14"
          >
            Lihat Katalog
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div className={styles.heroPhoto}>
          {slides.map((item, index) => (
            <Image
              key={item.imageUrl}
              src={item.imageUrl}
              alt=""
              fill
              unoptimized
              draggable={false}
              loading={index === 0 ? "eager" : "lazy"}
              sizes="(min-width: 1440px) 704px, (min-width: 768px) 49vw, 92vw"
              className={styles.heroImage}
              data-active={index === activeSlide ? "true" : undefined}
            />
          ))}
        </div>
      </div>

      <div className={styles.heroArrows} role="group" aria-label="Navigasi sorotan beranda">
        <button type="button" onClick={() => moveSlide(-1)} aria-label="Sorotan sebelumnya">
          <ChevronLeft size={19} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => moveSlide(1)} aria-label="Sorotan berikutnya">
          <ChevronRight size={19} aria-hidden="true" />
        </button>
      </div>
      <div className={styles.heroPagination} role="group" aria-label="Pilih sorotan beranda">
        {slides.map((item, index) => (
          <button
            key={item.lead}
            type="button"
            aria-label={`Lihat sorotan ${index + 1}`}
            aria-current={index === activeSlide ? "true" : undefined}
            onClick={() => setActiveSlide(index)}
          >
            <span aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  );
}
