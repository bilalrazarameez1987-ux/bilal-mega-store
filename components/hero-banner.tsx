"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowIcon } from "@/components/icons";
import { DEFAULT_BANNER_SLOTS, type BannerSlot } from "@/lib/banner-slots";

const AUTOPLAY_MS = 2200;

type BannerSlide = {
  id: string;
  tag: string;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  image: string;
  icon: string;
  gradient: [string, string];
};

const DEFAULT_SLIDES: BannerSlide[] = DEFAULT_BANNER_SLOTS.map((slot) => ({
  id: slot.id,
  tag: slot.tag,
  title: slot.title,
  description: slot.description,
  ctaLabel: slot.ctaLabel,
  href: slot.href,
  image: slot.image,
  icon: slot.icon,
  gradient: [slot.gradientA, slot.gradientB],
}));

function toSlides(slots: BannerSlot[] | undefined): BannerSlide[] {
  if (!slots || slots.length === 0) return DEFAULT_SLIDES;
  const enabled = slots.filter((slot) => slot.enabled);
  const source = enabled.length > 0 ? enabled : slots;
  return source.map((slot) => ({
    id: slot.id,
    tag: slot.tag,
    title: slot.title,
    description: slot.description,
    ctaLabel: slot.ctaLabel,
    href: slot.href,
    image: slot.image,
    icon: slot.icon || "•",
    gradient: [slot.gradientA || "#1a1a1a", slot.gradientB || "#000000"],
  }));
}

function SlideMedia({
  slide,
  active,
}: {
  slide: BannerSlide;
  active: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const style = {
    "--slide-a": slide.gradient[0],
    "--slide-b": slide.gradient[1],
  } as CSSProperties;

  return (
    <div className="hero-banner-media" style={style} aria-hidden="true">
      {!failed && (
        // A plain img keeps the banner working for both local placeholders and
        // any future remote artwork without depending on the image optimizer.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={slide.image}
          alt=""
          loading={active ? "eager" : "lazy"}
          fetchPriority={active ? "high" : "auto"}
          decoding="async"
          onError={() => setFailed(true)}
        />
      )}
      {failed && <span className="hero-banner-fallback-icon">{slide.icon}</span>}
    </div>
  );
}

export function HeroBanner({ slots }: { slots?: BannerSlot[] }) {
  const slides = toSlides(slots);
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [keyboardFocused, setKeyboardFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  // The interval below is created once and never re-created, so changing the
  // active slide, hovering or focusing cannot push the next tick back.
  const pausedRef = useRef(false);
  const slideCountRef = useRef(slides.length);
  slideCountRef.current = slides.length;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(query.matches);

    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    pausedRef.current = hovered || keyboardFocused || userPaused || reducedMotion;
  }, [hovered, keyboardFocused, userPaused, reducedMotion]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (pausedRef.current) return;
      setActive((current) => (current + 1) % Math.max(1, slideCountRef.current));
    }, AUTOPLAY_MS);

    return () => window.clearInterval(interval);
  }, []);

  const safeActive = slides.length === 0 ? 0 : active % slides.length;

  return (
    <section
      id="home"
      className="hero-banner"
      aria-roledescription="carousel"
      aria-label="Featured collections"
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch") setHovered(false);
      }}
      onFocus={(event) => {
        // Pointer clicks focus buttons too; only keyboard focus should hold
        // the carousel so a tapped dot does not freeze it.
        const target = event.target;
        if (target instanceof HTMLElement && target.matches(":focus-visible")) {
          setKeyboardFocused(true);
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setKeyboardFocused(false);
        }
      }}
    >
      <h1 className="visually-hidden">
        Bilal Mega Store â€” watches, fashion, jewellery and accessories
      </h1>

      <div className="hero-banner-track">
        {slides.map((slide, index) => {
          const isActive = index === safeActive;

          return (
            <article
              key={slide.id}
              className={`hero-banner-slide${isActive ? " is-active" : ""}`}
              aria-hidden={!isActive}
            >
              <SlideMedia slide={slide} active={isActive} />
              <div className="hero-banner-overlay" aria-hidden="true" />

              <div className="container hero-banner-content">
                <div className="hero-banner-copy">
                  <p className="hero-banner-tag">{slide.tag}</p>
                  <h2 className="hero-banner-title">{slide.title}</h2>
                  <p className="hero-banner-description">{slide.description}</p>
                  <Link
                    href={slide.href}
                    className="button hero-banner-cta"
                    tabIndex={isActive ? 0 : -1}
                  >
                    {slide.ctaLabel}
                    <ArrowIcon className="button-icon" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="hero-banner-dots" role="group" aria-label="Choose a banner">
        {slides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            className={`hero-banner-dot${index === safeActive ? " is-active" : ""}`}
            aria-label={`Show ${slide.tag} banner`}
            aria-current={index === safeActive}
            onClick={() => {
              // An explicit dot click hands control to the visitor, so the
              // automatic cycle stops instead of immediately moving on.
              setUserPaused(true);
              setActive(index);
            }}
          />
        ))}
      </div>
    </section>
  );
}

