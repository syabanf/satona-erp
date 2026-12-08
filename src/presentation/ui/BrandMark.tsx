import { cn } from '@/lib/cn'

/**
 * The Red Manufacturing logo from `public/`. Light themes show the original (ink letters, ink factory box); dark themes
 * swap to the white copy. `onDark` keeps the white copy on an ink panel in either theme. The mark alone (the factory
 * box) fits the collapsed sidebar.
 */
export function BrandMark({ className, variant = 'wordmark', onDark = false }: { className?: string; variant?: 'wordmark' | 'mark'; onDark?: boolean }) {
  const [file, size] = variant === 'mark' ? ['red-mark', 'h-7 w-auto shrink-0'] : ['red-logo', 'h-6 w-auto shrink-0']
  const style = cn(size, className)
  if (onDark) return <img src={`/${file}-white.png`} alt="Red Manufacturing" className={style} />
  return (
    <>
      <img src={`/${file}.png`} alt="Red Manufacturing" className={cn('logo-light', style)} />
      <img src={`/${file}-white.png`} alt="" aria-hidden className={cn('logo-dark', style)} />
    </>
  )
}
