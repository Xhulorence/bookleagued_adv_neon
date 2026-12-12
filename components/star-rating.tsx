"use client";

import { useState } from "react";
import type { CSSProperties } from "react";

type StarRatingProps = {
  value: number;
  onChange?: (value: number) => void;
  label?: string;
};

export default function StarRating({ value, onChange, label = "Book rating" }: StarRatingProps) {
  const [hoveredValue, setHoveredValue] = useState<number | null>(null);
  const displayedValue = hoveredValue ?? value;

  return (
    <div
      className="rating-stars"
      role="group"
      aria-label={`${label}: ${value} out of 5 stars`}
      onMouseLeave={() => setHoveredValue(null)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = Math.max(0, Math.min(100, (displayedValue - star + 1) * 100));
        const className = `rating-star${fill > 0 ? " is-active" : ""}${hoveredValue === star ? " is-hovered" : ""}`;
        const style = { "--star-fill": `${fill}%` } as CSSProperties;

        return onChange ? (
          <button
            key={star}
            className={className}
            style={style}
            type="button"
            aria-label={`Rate ${star} out of 5 stars`}
            aria-pressed={value === star}
            onMouseEnter={() => setHoveredValue(star)}
            onFocus={() => setHoveredValue(star)}
            onBlur={() => setHoveredValue(null)}
            onClick={() => onChange(star)}
          >
            ★
          </button>
        ) : (
          <span key={star} className={className} style={style} aria-hidden="true">
            ★
          </span>
        );
      })}
    </div>
  );
}
