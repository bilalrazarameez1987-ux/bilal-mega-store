"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowIcon } from "@/components/icons";
import type { BannerSlot } from "@/lib/banner-slots";

const AUTOPLAY_MS = 3500;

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

const SLIDES: BannerSlide[] = [
  {
    id: "hero-watches",
    tag: "Watches",
    title: "Watches that define your moment.",
    description:
      "Elegant timepieces for every occasion, crafted to add style and confidence to your day.",
    ctaLabel: "Shop watches",
    href: "/watches",
    image: "/images/banners/watches-men.jpg",
    icon: "⌚",
    gradient: ["#4a3617", "#15110a"],
  },
  {
    id: "hero-clothes",
    tag: "Clothes",
    title: "Style that feels made for you.",
    description:
      "Discover comfortable, graceful clothing designed to elevate your everyday and festive looks.",
    ctaLabel: "Shop clothes",
    href: "/clothes",
    image: "/images/banners/ladies-suits.jpg",
    icon: "👗",
    gradient: ["#5c2a3a", "#1d1015"],
  },
  {
    id: "hero-rings",
    tag: "Rings",
    title: "Rings that shine with meaning.",
    description:
      "Beautiful designs that add a touch of elegance, perfect for gifting or personal style.",
    ctaLabel: "Shop rings",
    href: "/rings",
    image: "/images/banners/rings.jpg",
    icon: "💍",
    gradient: ["#513d5e", "#17121d"],
  },
  {
    id: "hero-shoes",
    tag: "Shoes",
    title: "Step out in comfort and style.",
    description:
      "Find footwear that pairs everyday ease with a polished look for every step.",
    ctaLabel: "Shop shoes",
    href: "/shoes",
    image: "/images/banners/shoes-men.jpg",
    icon: "👟",
    gradient: ["#24384d", "#10151b"],
  },
  {
    id: "hero-headphones",
    tag: "Headphones",
    title: "Sound that keeps you moving.",
    description:
      "Enjoy crisp audio and comfortable listening for music, calls, and daily moments.",
    ctaLabel: "Shop headphones",
    href: "/headphones",
    image: "/images/banners/headphones.jpg",
    icon: "🎧",
    gradient: ["#23423f", "#0e1716"],
  },
  {
    id: "hero-attar-perfume",
    tag: "Attar & Perfume",
    title: "Fragrance that leaves a lasting impression.",
    description:
      "Discover rich attars and perfumes crafted to elevate your presence, every day and on special occasions.",
    ctaLabel: "Shop attar & perfume",
    href: "/attar-perfume",
    image: "/images/banners/attar-perfume-banner.webp",
    icon: "🧴",
    gradient: ["#5a3a22", "#1a120b"],
  },
];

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
        // A plain img keeps the banner working for local assets without depending
        // on the image optimizer.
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

function toSlide(slot: BannerSlot): BannerSlide {
  return {
    id: slot.id,
    tag: slot.tag,
    title: slot.title,
    description: slot.description,
    ctaLabel: slot.ctaLabel,
    href: slot.href,
    image: slot.image,
    icon: slot.icon,
    gradient: [slot.gradientA, slot.gradientB],
  };
}

export function HeroBanner({ slots }: { slots?: BannerSlot[] }) {
  const slides = useMemo(() => {
    if (slots && slots.length > 0) return slots.map(toSlide);
    return SLIDES;
  }, [slots]);

  const [active, setActive] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const reducedMotionRef = useRef(false);
  const slideCount = slides.length;

  useEffect(() => {
    if (active >= slideCount) setActive(0);
  }, [active, slideCount]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(query.matches);
      reducedMotionRef.current = query.matches;
    };

    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    const interval = window.setInterval(() => {
      if (reducedMotionRef.current) return;
      setActive((current) => (current + 1) % slideCount);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(interval);
  }, [reducedMotion, slideCount]);

  return (
    <section
      id="home"
      className="hero-banner"
      aria-roledescription="carousel"
      aria-label="Featured collections"
    >
      <h1 className="visually-hidden">
        Bilal Mega Store — watches, fashion, jewellery and accessories
      </h1>

      <div className="hero-banner-track">
        {slides.map((slide, index) => {
          const isActive = index === active;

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
            className={`hero-banner-dot${index === active ? " is-active" : ""}`}
            aria-label={`Show ${slide.tag} banner`}
            aria-current={index === active}
            onClick={() => setActive(index)}
          />
        ))}
      </div>
    </section>
  );
}
