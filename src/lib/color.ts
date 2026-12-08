/** Hex colour helpers for the configurable accent: mixing, luminance and WCAG contrast. */
type Rgb = [number, number, number]

export function hexToRgb(hex: string): Rgb | undefined {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return undefined
  const n = parseInt(m[1]!, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const toHex = (rgb: Rgb) => `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, '0')).join('')}`

/** `amount` 0 keeps `a`, 1 gives `b`. */
export function mix(a: string, b: string, amount: number): string {
  const x = hexToRgb(a)
  const y = hexToRgb(b)
  if (!x || !y) return a
  return toHex([0, 1, 2].map((i) => x[i]! + (y[i]! - x[i]!) * amount) as Rgb)
}

function luminance(hex: string): number {
  const rgb = hexToRgb(hex) ?? [0, 0, 0]
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }) as Rgb
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** The accent darkened step by step until white text on it passes AA (4.5:1). */
export function strongFor(accent: string): string {
  let out = accent
  for (let i = 0; i < 20 && contrast(out, '#ffffff') < 4.5; i++) out = mix(out, '#000000', 0.06)
  return out
}

/** The accent lightened until it reads as text on a dark card (#18181b) at AA. */
export function textOnDark(accent: string): string {
  let out = accent
  for (let i = 0; i < 20 && contrast(out, '#18181b') < 4.5; i++) out = mix(out, '#ffffff', 0.08)
  return out
}
