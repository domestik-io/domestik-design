const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

/** sRGB channel (0..255) to linear light, as defined by WCAG 2.x. */
function linearize(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const match = HEX.exec(hex);
  if (match === null) throw new Error(`Invalid #rrggbb color: "${hex}"`);
  const [, r = "", g = "", b = ""] = match;
  return (
    0.2126 * linearize(parseInt(r, 16)) +
    0.7152 * linearize(parseInt(g, 16)) +
    0.0722 * linearize(parseInt(b, 16))
  );
}

/** WCAG 2.x contrast ratio between two `#rrggbb` colors, from 1 to 21. Order does not matter. */
export function contrastRatio(hexA: string, hexB: string): number {
  const a = relativeLuminance(hexA);
  const b = relativeLuminance(hexB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
