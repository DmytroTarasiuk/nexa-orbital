import { forwardRef, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="mt-2 flex items-center gap-1.5 text-[0.8125rem] text-danger">
      <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M8 4.8v3.8M8 10.8v.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      {message}
    </p>
  )
}

const control =
  'peer block w-full rounded-xl border bg-white/[0.03] px-4 text-[0.9375rem] text-fg placeholder:text-mute/70 transition-[border-color,background-color,box-shadow] duration-200 outline-none hover:border-line-2 focus:border-flare/70 focus:bg-white/[0.05] focus:shadow-[0_0_0_4px_rgb(255_138_76/.12)] disabled:opacity-60'

interface FieldProps {
  label: string
  name: string
  error?: string
  hint?: ReactNode
  className?: string
}

export const TextField = forwardRef<HTMLInputElement, FieldProps & InputHTMLAttributes<HTMLInputElement>>(
  function TextField({ label, name, error, hint, className, ...rest }, ref) {
    const id = `f-${name}`
    return (
      <div className={className}>
        <label htmlFor={id} className="mb-2 block text-[0.8125rem] font-medium text-fg-2">
          {label}
        </label>
        <input
          ref={ref}
          id={id}
          name={name}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={cn(control, 'h-12', error ? 'border-danger/70' : 'border-line')}
          {...rest}
        />
        {hint && !error && (
          <p id={`${id}-hint`} className="mt-2 text-[0.8125rem] text-mute">
            {hint}
          </p>
        )}
        <FieldError id={`${id}-err`} message={error} />
      </div>
    )
  },
)

export const TextArea = forwardRef<HTMLTextAreaElement, FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function TextArea({ label, name, error, hint, className, ...rest }, ref) {
    const id = `f-${name}`
    return (
      <div className={className}>
        <label htmlFor={id} className="mb-2 block text-[0.8125rem] font-medium text-fg-2">
          {label}
        </label>
        <textarea
          ref={ref}
          id={id}
          name={name}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={cn(control, 'min-h-28 resize-y py-3', error ? 'border-danger/70' : 'border-line')}
          {...rest}
        />
        {hint && !error && (
          <p id={`${id}-hint`} className="mt-2 text-[0.8125rem] text-mute">
            {hint}
          </p>
        )}
        <FieldError id={`${id}-err`} message={error} />
      </div>
    )
  },
)

export function Spinner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn('size-4 animate-spin', className)} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}
