'use client'

/** Subtle print-registration hairline crop marks at the four corners. */
export function CropFrame({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={`relative ${className}`}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-2.5 -top-2.5 h-3 w-3 border-l border-t border-mathua-border-strong"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-2.5 -top-2.5 h-3 w-3 border-r border-t border-mathua-border-strong"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2.5 -left-2.5 h-3 w-3 border-b border-l border-mathua-border-strong"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2.5 -right-2.5 h-3 w-3 border-b border-r border-mathua-border-strong"
      />
      {children}
    </div>
  )
}
