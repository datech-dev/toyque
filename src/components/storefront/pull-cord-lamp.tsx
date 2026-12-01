"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Sparkles, Lightbulb } from "lucide-react";

interface PullCordLampProps {
  isIlluminated: boolean;
  onToggle: () => void;
  isReducedMotion?: boolean;
}

export function PullCordLamp({
  isIlluminated,
  onToggle,
  isReducedMotion = false,
}: PullCordLampProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isSparking, setIsSparking] = useState(false);
  const startYRef = useRef<number>(0);
  const handleRef = useRef<HTMLDivElement>(null);

  const PULL_THRESHOLD = 18;
  const MAX_PULL = 42;

  // Trigger toggle with visual pull feedback
  const triggerToggle = useCallback(() => {
    setIsSparking(true);
    setHasInteracted(true);
    onToggle();
    setTimeout(() => setIsSparking(false), 500);
  }, [onToggle]);

  // Pointer drag event handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    startYRef.current = e.clientY;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore fallback if pointer capture fails
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const deltaY = e.clientY - startYRef.current;
    // Only allow downward drag, clamped to MAX_PULL
    const clamped = Math.max(0, Math.min(MAX_PULL, deltaY));
    setPullDistance(clamped);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    // If dragged past threshold OR quick tap (delta < 5px)
    if (pullDistance >= PULL_THRESHOLD || pullDistance < 5) {
      triggerToggle();
    }

    // Spring back cord
    setPullDistance(0);
  };

  const handlePointerCancel = () => {
    setIsDragging(false);
    setPullDistance(0);
  };

  // Keyboard accessibility (Space / Enter to toggle)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      // Animate cord pull briefly then toggle
      setPullDistance(24);
      setTimeout(() => {
        setPullDistance(0);
        triggerToggle();
      }, 150);
    }
  };

  // Base cord length + dynamic pull stretch
  const baseCordHeight = 60;
  const currentCordHeight = baseCordHeight + pullDistance;

  return (
    <div className="relative flex flex-col items-center select-none z-30">
      {/* 1. Ceiling Canopy Rod */}
      <div className="w-1 h-8 bg-gradient-to-b from-stone-400 via-[#C6A66B] to-[#9A6B00] rounded-t-sm" />

      {/* 2. Brass Pendant Lamp Shade */}
      <div className="relative flex flex-col items-center">
        {/* Lamp Dome Shade */}
        <div
          className={`w-14 sm:w-16 h-8 sm:h-9 rounded-t-full bg-gradient-to-b transition-all duration-300 relative shadow-lg ${
            isIlluminated
              ? "from-[#C6A66B] via-[#E5C378] to-[#F3D78E] ring-2 ring-amber-300/40"
              : "from-stone-500 via-stone-400 to-[#B38B45]/70"
          }`}
        >
          {/* Subtle Brass Shade Lip */}
          <div className="absolute -bottom-0.5 inset-x-0 h-1 bg-gradient-to-r from-[#9A6B00] via-[#F3D78E] to-[#9A6B00] rounded-full shadow-inner" />

          {/* Glowing Bulb / Filament (Visible from bottom) */}
          <div
            className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-5 h-2.5 rounded-full transition-all duration-300 ${
              isIlluminated
                ? "bg-amber-100 shadow-[0_0_15px_6px_rgba(251,191,36,0.8)] animate-pulse"
                : "bg-stone-300 opacity-40"
            }`}
          />
        </div>

        {/* Ambient Halo behind the shade when illuminated */}
        {isIlluminated && (
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-28 h-20 bg-amber-400/20 rounded-full blur-xl pointer-events-none transition-opacity duration-500" />
        )}
      </div>

      {/* 3. Pull-Cord & Brass Acorn Handle (Positioned offset from center) */}
      <div className="relative -mt-0.5 flex flex-col items-center">
        {/* Cord Line (Stretches smoothly with spring physics) */}
        <div
          className="w-0.5 bg-gradient-to-b from-[#B38B45] to-stone-400 transition-all duration-150 ease-out"
          style={{
            height: `${currentCordHeight}px`,
            transition: isDragging ? "none" : "height 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
          }}
        />

        {/* Tactile Brass Acorn / Handle Button */}
        <div
          ref={handleRef}
          role="switch"
          aria-checked={isIlluminated}
          aria-label="Toggle atelier spotlight lamp"
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onKeyDown={handleKeyDown}
          title={isIlluminated ? "Pull or press Space to dim" : "Pull or press Space to illuminate"}
          className={`group relative -mt-1 w-6 h-7 rounded-b-full rounded-t-sm bg-gradient-to-b from-[#F3D78E] via-[#C6A66B] to-[#9A6B00] border border-[#855B00] shadow-md cursor-grab active:cursor-grabbing hover:scale-105 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 flex items-center justify-center ${
            isDragging ? "cursor-grabbing scale-110" : ""
          }`}
          style={{
            touchAction: "none",
          }}
        >
          {/* Subtle handle knurl groove */}
          <div className="w-3.5 h-0.5 bg-[#855B00]/40 rounded-full mb-1" />

          {/* Spark Burst Indicator on Toggle */}
          {isSparking && (
            <span className="absolute inset-0 rounded-full bg-amber-300 animate-ping opacity-75 pointer-events-none" />
          )}

          {/* Floating Instruction Tooltip */}
          <div
            className={`absolute left-8 top-1/2 -translate-y-1/2 pointer-events-none whitespace-nowrap transition-all duration-300 z-40 ${
              !hasInteracted
                ? "opacity-100 translate-x-0"
                : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 -translate-x-1 group-hover:translate-x-0"
            }`}
          >
            <div className="bg-[#202321]/95 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-lg border border-[#C6A66B]/50 flex items-center gap-1.5 backdrop-blur-xs">
              <Sparkles className="w-3 h-3 text-[#E5C378]" />
              <span>{isIlluminated ? "Pull to dim" : "Pull to illuminate"}</span>
              {/* Tooltip pointer arrow */}
              <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-2 h-2 bg-[#202321] rotate-45 border-l border-b border-[#C6A66B]/50" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

