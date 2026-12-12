// Continuous ("squircle") corners, as on Apple's hardware and iOS icons.
//
// A plain border-radius joins a straight edge to a circular arc, so curvature
// jumps from 0 to 1/r. Apple's corners ramp the curvature up gradually: each
// corner is a cubic Bézier easing in, a shorter circular arc, and a mirrored
// Bézier easing out. This is the construction Figma reverse-engineered from
// iOS ("corner smoothing"); smoothing 0.6 matches iOS.
//
// Usage: <div class="squircle" style="--radius: 22px"> … </div>
// The element's border-radius is the fallback until the clip path is applied.

const rad = (deg) => (deg * Math.PI) / 180;

function cornerParams(radius, smoothing, budget) {
  // `budget` is half the shorter side: how far a corner may extend along an edge.
  let p = (1 + smoothing) * radius;
  // Not enough room for full smoothing: reduce it rather than the radius.
  const maxSmoothing = budget / radius - 1;
  smoothing = Math.max(0, Math.min(smoothing, maxSmoothing));
  p = Math.min(p, budget);

  const arcMeasure = 90 * (1 - smoothing);
  const arcSection = Math.sin(rad(arcMeasure / 2)) * radius * Math.SQRT2;
  const alpha = (90 - arcMeasure) / 2;
  const p3ToP4 = radius * Math.tan(rad(alpha / 2));
  const beta = 45 * smoothing;
  const c = p3ToP4 * Math.cos(rad(beta));
  const d = c * Math.tan(rad(beta));
  const b = (p - arcSection - c - d) / 3;
  const a = 2 * b;
  return { a, b, c, d, p, arcSection, radius };
}

export function squirclePath(w, h, radius, smoothing = 0.6) {
  const budget = Math.min(w, h) / 2;
  const r = Math.min(radius, budget);
  if (r <= 0) return `M0 0H${w}V${h}H0Z`;
  const { a, b, c, d, p, arcSection: s } = cornerParams(r, smoothing, budget);
  const f = (n) => +n.toFixed(3);
  return [
    `M${f(w - p)} 0`,
    // top-right
    `c${f(a)} 0 ${f(a + b)} 0 ${f(a + b + c)} ${f(d)}`,
    `a${f(r)} ${f(r)} 0 0 1 ${f(s)} ${f(s)}`,
    `c${f(d)} ${f(c)} ${f(d)} ${f(b + c)} ${f(d)} ${f(a + b + c)}`,
    `L${f(w)} ${f(h - p)}`,
    // bottom-right
    `c0 ${f(a)} 0 ${f(a + b)} ${f(-d)} ${f(a + b + c)}`,
    `a${f(r)} ${f(r)} 0 0 1 ${f(-s)} ${f(s)}`,
    `c${f(-c)} ${f(d)} ${f(-(b + c))} ${f(d)} ${f(-(a + b + c))} ${f(d)}`,
    `L${f(p)} ${f(h)}`,
    // bottom-left
    `c${f(-a)} 0 ${f(-(a + b))} 0 ${f(-(a + b + c))} ${f(-d)}`,
    `a${f(r)} ${f(r)} 0 0 1 ${f(-s)} ${f(-s)}`,
    `c${f(-d)} ${f(-c)} ${f(-d)} ${f(-(b + c))} ${f(-d)} ${f(-(a + b + c))}`,
    `L0 ${f(p)}`,
    // top-left
    `c0 ${f(-a)} 0 ${f(-(a + b))} ${f(d)} ${f(-(a + b + c))}`,
    `a${f(r)} ${f(r)} 0 0 1 ${f(s)} ${f(-s)}`,
    `c${f(c)} ${f(-d)} ${f(b + c)} ${f(-d)} ${f(a + b + c)} ${f(-d)}`,
    "Z",
  ].join("");
}

function apply(el) {
  const { width, height } = el.getBoundingClientRect();
  if (!width || !height) return;
  const cs = getComputedStyle(el);
  const radius = parseFloat(cs.getPropertyValue("--radius")) || 20;
  const smoothing = parseFloat(cs.getPropertyValue("--smoothing")) || 0.6;
  el.style.clipPath = `path("${squirclePath(width, height, radius, smoothing)}")`;
  el.classList.add("squircle-on");
}

const ro = new ResizeObserver((entries) => entries.forEach((e) => apply(e.target)));
export function squircle(root = document) {
  root.querySelectorAll(".squircle").forEach((el) => {
    apply(el);
    ro.observe(el);
  });
}
