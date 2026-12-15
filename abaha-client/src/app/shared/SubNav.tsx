import React from 'react';

export type SubNavTab = { id: string; label: string };

type SubNavProps = {
  tabs: SubNavTab[];
  activeId: string;
  onChange: (id: string) => void;
  label: string;
  /** underline = photo magazine, serif-ish rule = journal, boxed = newsroom */
  variant?: 'underline' | 'rule' | 'boxed';
  dark?: boolean;
};

export function SubNav({ tabs, activeId, onChange, label, variant = 'underline', dark = false }: SubNavProps) {
  return (
    <div className="no-scrollbar -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
      <div
        role="tablist"
        aria-label={label}
        className={`flex min-w-max ${variant === 'boxed' ? 'gap-0 border border-line' : 'gap-6 md:gap-8'}`}
      >
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          if (variant === 'boxed') {
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChange(tab.id)}
                className={`whitespace-nowrap border-r border-line px-4 py-2.5 text-sm transition-colors duration-150 last:border-r-0 ${
                  active ? 'bg-brand font-semibold text-white' : 'bg-white text-ink-muted hover:bg-canvas hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          }
          const base = dark ? 'text-white/65 hover:text-white' : 'text-ink-muted hover:text-ink';
          const on = dark ? 'text-white' : 'text-ink';
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className={`relative whitespace-nowrap pb-3 pt-1 transition-colors duration-150 ${
                variant === 'rule' ? 'text-base' : 'text-[15px]'
              } ${active ? `font-semibold ${on}` : base}`}
            >
              {tab.label}
              {active && (
                <span
                  className={`absolute inset-x-0 bottom-0 ${variant === 'rule' ? 'h-[3px] bg-foreground' : 'h-0.5'} ${
                    variant === 'underline' ? (dark ? 'bg-brand-accent' : 'bg-brand dark:bg-brand-tint') : ''
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
