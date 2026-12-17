const PETALS = 12;

type BrandSpinnerProps = {
  /** Diameter in px. */
  size?: number;
  /** Petal colour: a text-* class (defaults to the brand colour). */
  className?: string;
};

/**
 * A ring of 12 petals whose brightness runs around the circle, in the brand
 * colour (it follows the dark theme through `text-brand`). Decorative: the
 * caller supplies the accessible status text.
 */
export function BrandSpinner({ size = 52, className = 'text-brand' }: BrandSpinnerProps) {
  // Short, rounded leaf shapes, like an iOS-style activity indicator.
  const petalWidth = Math.max(4, Math.round(size * 0.14));
  const petalHeight = Math.round(size * 0.25);
  return (
    <span aria-hidden="true" className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }}>
      {Array.from({ length: PETALS }, (_, i) => (
        <span
          key={i}
          className="brand-spinner-petal absolute left-1/2 top-0 rounded-full bg-current"
          style={{
            width: petalWidth,
            height: petalHeight,
            marginLeft: -petalWidth / 2,
            transformOrigin: `50% ${size / 2}px`,
            transform: `rotate(${i * (360 / PETALS)}deg)`,
            // Negative delays start every petal mid-cycle, so the ring is already "running" on first paint.
            animationDelay: `${((i - PETALS) / PETALS).toFixed(3)}s`,
            // Static fallback (reduced motion): a fixed fade around the ring.
            ['--petal-rest' as string]: String(0.15 + (0.85 * i) / (PETALS - 1)),
          }}
        />
      ))}
    </span>
  );
}
