import type React from 'react';
import type { CaseStudy } from '@/data/factcheck';

/** Question, method, findings and references — on the case-study card and its detail page. */
export function CaseStudyFields({ study, large = false }: { study: CaseStudy; large?: boolean }) {
  return (
    <dl className={`grid gap-x-8 md:grid-cols-2 ${large ? 'gap-y-8' : 'gap-y-5'}`}>
      <Field label="মূল প্রশ্ন" large={large}>{study.question}</Field>
      <Field label="গবেষণা পদ্ধতি" large={large}>{study.method}</Field>
      <Field label="প্রধান ফলাফল" large={large}>
        <ul className="space-y-1">
          {study.findings.map((f) => (
            <li key={f} className="flex gap-2">
              <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 bg-brand dark:bg-brand-tint" />
              {f}
            </li>
          ))}
        </ul>
      </Field>
      <Field label="প্রমাণ ও তথ্যসূত্র" large={large}>
        <ul className="space-y-1">
          {study.references.map((r) => (
            <li key={r} className="flex gap-2">
              <span aria-hidden="true" className="text-brand">—</span>
              {r}
            </li>
          ))}
        </ul>
      </Field>
    </dl>
  );
}

function Field({ label, large, children }: { label: string; large: boolean; children: React.ReactNode }) {
  return (
    <div>
      <dt className={`font-bold text-ink ${large ? 'text-sm' : 'text-xs'}`}>{label}</dt>
      <dd className={`mt-1 leading-relaxed text-ink-muted ${large ? 'text-[15px]' : 'text-sm'}`}>{children}</dd>
    </div>
  );
}
