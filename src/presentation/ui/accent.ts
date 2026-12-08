import { mix, strongFor, textOnDark } from '@/lib/color'

const ID = 'wit-accent'
const DEFAULT = '#ed1c24'

/** Repaints the one accent in both themes from a single colour; the shipped red needs no override. */
export function applyAccent(accent: string) {
  document.getElementById(ID)?.remove()
  if (accent.toLowerCase() === DEFAULT || !/^#[0-9a-f]{6}$/i.test(accent)) return
  const strong = strongFor(accent)
  const style = document.createElement('style')
  style.id = ID
  style.textContent = `:root{--color-accent:${accent};--color-accent-strong:${strong};--color-accent-text:${strong};--color-accent-soft:${mix(accent, '#ffffff', 0.9)};--shadow-glow:0 10px 24px -8px ${accent}80}
[data-theme='dark']{--color-accent-text:${textOnDark(accent)};--color-accent-soft:${mix(accent, '#18181b', 0.82)}}`
  document.head.append(style)
}
