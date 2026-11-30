"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import AOS from "aos";
import "aos/dist/aos.css";

// import { getProxyImageUrl } from "@/utils/image_proxy";
import { ImageAcf } from "../_interfaces/wordpress-page";

interface Props {
  images: ImageAcf[];
  imageClassName?: string;
  animationType?: string;
  stagger?: boolean;
  baseDelay?: number;
  aosDuration?: number;
  // Used when WordPress has no alt text for an image, so the photos never
  // render with an empty alt.
  altBase?: string;
}

function GalleryImagesScroll({
  images = [],
  imageClassName = "h-[422px] lg:h-[630px]",
  animationType = "fade-up",
  stagger = true,
  baseDelay = 400,
  aosDuration = 800,
  altBase,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Three copies laid out back-to-back, starting scrolled to the middle one.
  // Combined with the wrap-around scroll listener below, this makes the
  // gallery loop endlessly in either direction (arrows or drag) instead of
  // stopping dead at the first/last photo.
  const copies = 3;
  const baseLength = images.length;
  const extendedImages = Array(copies).fill(images).flat();

  useEffect(() => {
    AOS.init({ duration: aosDuration, once: true, easing: "ease-out-cubic" });
  }, [aosDuration]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || baseLength === 0) return;
    el.scrollLeft = el.scrollWidth / copies;
  }, [baseLength]);

  // Silently snaps back to the equivalent position in the middle copy once
  // scroll drifts into the first or third copy — since all three copies are
  // identical, the jump is invisible and the loop feels infinite.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || baseLength === 0) return;

    let settleTimeout: ReturnType<typeof setTimeout>;
    const handleScroll = () => {
      clearTimeout(settleTimeout);
      settleTimeout = setTimeout(() => {
        const setWidth = el.scrollWidth / copies;
        if (el.scrollLeft < setWidth * 0.5) {
          el.scrollLeft += setWidth;
        } else if (el.scrollLeft > setWidth * 1.5) {
          el.scrollLeft -= setWidth;
        }
      }, 120);
    };

    el.addEventListener("scroll", handleScroll);
    return () => {
      clearTimeout(settleTimeout);
      el.removeEventListener("scroll", handleScroll);
    };
  }, [baseLength]);

  // Click-and-drag to scroll the gallery horizontally — page scroll (wheel)
  // is left untouched entirely so hovering this gallery never blocks
  // scrolling past it, which is what a previous wheel-hijack effect used to
  // do here (converted vertical wheel input into horizontal scroll).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let isDown = false;
    let startX = 0;
    let startScrollLeft = 0;

    const handleMouseDown = (e: MouseEvent) => {
      isDown = true;
      startX = e.clientX;
      startScrollLeft = el.scrollLeft;
      el.style.cursor = "grabbing";
      el.style.userSelect = "none";
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDown) return;
      e.preventDefault();
      el.scrollLeft = startScrollLeft - (e.clientX - startX);
    };

    const stopDragging = () => {
      isDown = false;
      el.style.cursor = "grab";
      el.style.userSelect = "";
    };

    el.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", stopDragging);
    el.addEventListener("mouseleave", stopDragging);

    return () => {
      el.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", stopDragging);
      el.removeEventListener("mouseleave", stopDragging);
    };
  }, []);

  const scrollByAmount = (direction: "left" | "right") => {
    const el = containerRef.current;
    if (!el) return;
    const amount = el.clientWidth * 0.8;
    el.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  if (!images.length) return <p>No images found</p>;

  return (
    <div className="w-full relative">
      <button
        onClick={() => scrollByAmount("left")}
        aria-label="Previous"
        className="hidden lg:flex absolute left-[15px] top-1/2 -translate-y-1/2 z-10"
      >
        <img src="/images/left.svg" alt="Prev" />
      </button>
      <button
        onClick={() => scrollByAmount("right")}
        aria-label="Next"
        className="hidden lg:flex absolute right-[15px] top-1/2 -translate-y-1/2 z-10"
      >
        <img src="/images/right.svg" alt="Next" />
      </button>
      <div
        ref={containerRef}
        className="flex overflow-y-hidden overflow-x-auto gap-[3px] lg:gap-[5px] no-scrollbar"
        style={{ cursor: "grab" }}
      >
        {extendedImages.map((src, index) => {
          const originalIndex = index % baseLength;
          return (
            <Image
              key={index}
              src={src.url}
              alt={
                src.alt ||
                (altBase
                  ? `${altBase} (${originalIndex + 1})`
                  : `image-${originalIndex}`)
              }
              width={src.width}
              height={src.height}
              quality={90}
              loading="lazy"
              // WP's width/height metadata on these items doesn't reliably
              // match the served file's real aspect ratio (measured render
              // widths up to 1905px at 1920px viewport didn't line up with a
              // per-image aspect-ratio calc off that metadata — off by ~4x).
              // Height is fixed (imageClassName) and width is auto/aspect-
              // driven and can get near-panoramic, so sizes=100vw is the only
              // reliably safe bound: never smaller than any image can render.
              sizes="100vw"
              className={`object-cover shrink-0 ${imageClassName}`}
              data-aos={animationType}
              data-aos-delay={stagger ? originalIndex * baseDelay : 0}
            />
          );
        })}
      </div>
    </div>
  );
}

export default GalleryImagesScroll;
