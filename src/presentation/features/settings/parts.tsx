import type { ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Card } from '../../ui/Card'
import { fieldClass } from '../../ui/Field'

/** One card of a settings page: a title, one line on what it controls, then its controls. */
export function Panel({ title, detail, action, children, className }: { title: string; detail?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={cn('space-y-4', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          {detail && <p className="mt-0.5 max-w-prose text-sm text-muted">{detail}</p>}
        </div>
        {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
      </div>
      {children}
    </Card>
  )
}

/** A labelled control; `hint` sits under it. */
export function Setting({ label, hint, htmlFor, children, className }: { label: string; hint?: ReactNode; htmlFor?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium text-muted">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  )
}

/** Compact text input for tables and dense editors; empty shows the shipped value as placeholder. */
export function TextCell({ value, placeholder, onChange, label, className, mono, invalid }: { value: string; placeholder?: string; onChange: (v: string) => void; label: string; className?: string; mono?: boolean; invalid?: boolean }) {
  return (
    <input
      aria-label={label}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      aria-invalid={invalid || undefined}
      className={cn(
        fieldClass('sm'),
        mono && 'font-mono uppercase',
        className,
      )}
    />
  )
}

/** Marks a value that differs from the shipped one, with a way back to it. */
export function Changed({ on, onReset, label }: { on: boolean; onReset: () => void; label: string }) {
  if (!on) return <span aria-hidden className="size-7 shrink-0" />
  return (
    <button type="button" onClick={onReset} title={`Kembalikan ${label} ke bawaan`} aria-label={`Kembalikan ${label} ke bawaan`} className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-accent-text hover:bg-accent-soft">
      <RotateCcw aria-hidden className="size-3.5" />
    </button>
  )
}
