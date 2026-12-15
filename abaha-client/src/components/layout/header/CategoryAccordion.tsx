"use client";
import { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDownIcon } from "lucide-react";
import { useSiteData } from "@/components/providers/site-data";

type CategoryAccordionProps = {
  onNavigate: () => void;
  /** Larger tap targets for the touch menu. */
  comfortable?: boolean;
};

const ease = [0.23, 1, 0.32, 1] as const;

/**
 * Categories with their sub-categories. All start closed; one group is open at a time. For a group
 * with children the whole row (name + chevron) toggles it, so tapping the name
 * never closes the menu. The opened list contains only its sub-categories.
 * A category without children is a plain link.
 */
export function CategoryAccordion({ onNavigate, comfortable = false }: CategoryAccordionProps) {
  const { categories } = useSiteData();
  const [openId, setOpenId] = useState<string | null>(null);
  const baseId = useId();
  const rowPad = comfortable ? "py-3" : "py-2";
  const subPad = comfortable ? "py-2.5" : "py-1.5";

  return (
    <ul className="mt-3 divide-y divide-ink-line/70">
      {categories.map((group) => {
        const hasChildren = group.children.length > 0;
        const open = hasChildren && openId === group.id;
        const panelId = `${baseId}-${group.id}`;

        return (
          <li key={group.id}>
            {hasChildren ? (
              <button
                type="button"
                onClick={() => setOpenId(open ? null : group.id)}
                aria-expanded={open}
                aria-controls={panelId}
                className={`group flex w-full items-center justify-between rounded-md pr-1 text-left text-[15px] transition-colors duration-150 hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${rowPad} ${
                  open ? "font-semibold text-brand" : "font-medium text-ink"
                }`}
              >
                {group.label}
                <span
                  className={`flex shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors duration-150 group-hover:text-brand ${
                    comfortable ? "h-8 w-8" : "h-6 w-6"
                  }`}
                >
                  <ChevronDownIcon className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180 text-brand" : ""}`} />
                </span>
              </button>
            ) : (
              <a
                href={group.href}
                onClick={onNavigate}
                className={`block text-[15px] font-medium text-ink transition-colors duration-150 hover:text-brand ${rowPad}`}
              >
                {group.label}
              </a>
            )}

            <AnimatePresence initial={false}>
              {open && (
                <motion.div
                  id={panelId}
                  key="panel"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease }}
                  className="overflow-hidden"
                >
                  <ul className="mb-2.5 border-l-2 border-brand/25 pl-3">
                    {group.children.map((child) => (
                      <li key={child.label}>
                        <a
                          href={child.href}
                          onClick={onNavigate}
                          className={`block text-[14px] text-ink-muted transition-colors duration-150 hover:text-brand ${subPad}`}
                        >
                          {child.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
