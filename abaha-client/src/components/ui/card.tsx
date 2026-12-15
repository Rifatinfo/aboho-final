import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface CardProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Card({ title, description, actions, children, className }: CardProps) {
  return (
    <section className={cn("rounded-2xl border border-line bg-surface p-6 shadow-sm", className)}>
      {(title || actions) && (
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            {title && <h2 className="text-base font-semibold">{title}</h2>}
            {description && <p className="mt-1 text-sm text-subtle">{description}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}
