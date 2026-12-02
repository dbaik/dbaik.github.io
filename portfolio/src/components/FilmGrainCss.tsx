/**
 * Static CSS/SVG film grain — fractalNoise tile, no animation.
 */
export default function FilmGrainCss() {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-[2] overflow-hidden"
      aria-hidden="true"
    >
      <div className="hero-film-grain-css" />
    </div>
  );
}
