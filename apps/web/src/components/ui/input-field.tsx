import { InputHTMLAttributes, forwardRef } from 'react'

interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
}

const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
  ({ label, error, className = '', ...props }, ref) => {
    return (
      <div className="space-y-1.5">
        <label
          htmlFor={props.id}
          className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider"
        >
          {label}
        </label>
        <input
          ref={ref}
          className={[
            'w-full rounded-[var(--radius-md)] bg-[var(--bg-surface)] border px-4 py-3 text-[var(--text-primary)] placeholder-[var(--text-muted)] text-sm transition-all',
            'focus:border-[var(--accent-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)]/30',
            error
              ? 'border-[var(--accent-danger)] focus:border-[var(--accent-danger)] focus:ring-[var(--accent-danger)]/30'
              : 'border-[var(--border-default)]',
            className,
          ].join(' ')}
          {...props}
        />
        {error && <p className="text-xs text-[var(--accent-danger)] mt-1">{error}</p>}
      </div>
    )
  }
)

InputField.displayName = 'InputField'
export default InputField
