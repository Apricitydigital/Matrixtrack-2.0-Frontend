import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface CardProps {
  id?: string;
  /** Small icon above the eyebrow (the real dashboard uses one on a few sections). */
  icon?: LucideIcon;
  eyebrow?: string;
  title?: string;
  description?: ReactNode;
  /** Link or control shown at the top right. */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Real Matrix Track section card: eyebrow, title and description, a ruled line, then the body.
 * On phones the header stacks the title block above the aside, so the title keeps the full width. */
export function Card({ id, icon: Icon, eyebrow, title, description, aside, children, className = '' }: CardProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={`rounded-card border border-line bg-card shadow-card ${className}`}
    >
      {(eyebrow || title || aside) && (
        <header className="flex flex-col gap-y-3 sm:flex-row sm:flex-wrap sm:items-start sm:gap-x-4 sm:gap-y-2 rounded-t-card border-b border-line bg-gradient-to-b from-hero to-card px-5 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0 flex-1">
            {Icon && (
              <span aria-hidden="true" className="mb-2 grid size-8 place-items-center rounded-lg bg-teal-wash text-teal-ink ring-1 ring-teal/30">
                <Icon className="size-4" />
              </span>
            )}
            {eyebrow && <p className="text-eyebrow">{eyebrow}</p>}
            {title && (
              <h2 id={headingId} className="text-section-title mt-1">
                {title}
              </h2>
            )}
            {description && <p className="mt-1.5 max-w-3xl text-sm leading-relaxed sm:text-base">{description}</p>}
          </div>
          {aside && <div className="max-w-full shrink-0 sm:pt-1">{aside}</div>}
        </header>
      )}
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}
