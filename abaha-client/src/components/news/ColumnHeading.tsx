import React from 'react';

export function ColumnHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="border-b-2 border-brand pb-3 font-display text-xl font-bold text-ink">{children}</h2>;
}
