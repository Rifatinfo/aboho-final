import React from 'react';
import { AlertTriangleIcon, CheckCircle2Icon, CircleDashedIcon, HelpCircleIcon, XCircleIcon } from 'lucide-react';
import { Verdict, verdictLabels } from '@/data/factcheck';


const styles: Record<Verdict, { cls: string; Icon: React.ComponentType<{ className?: string }> }> = {
  true: { cls: 'border-verdict-true text-verdict-true', Icon: CheckCircle2Icon },
  false: { cls: 'border-verdict-false text-verdict-false', Icon: XCircleIcon },
  misleading: { cls: 'border-verdict-misleading text-verdict-misleading', Icon: AlertTriangleIcon },
  partial: { cls: 'border-verdict-partial text-verdict-partial', Icon: CircleDashedIcon },
  unverified: { cls: 'border-verdict-unverified text-verdict-unverified', Icon: HelpCircleIcon },
};

export function VerdictBadge({ verdict, size = 'sm' }: { verdict: Verdict; size?: 'sm' | 'lg' }) {
  const { cls, Icon } = styles[verdict];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap border-2 bg-white font-bold ${cls} ${
        size === 'lg' ? 'px-3 py-1.5 text-base' : 'px-2 py-0.5 text-xs'
      }`}
    >
      <Icon className={size === 'lg' ? 'h-5 w-5' : 'h-3.5 w-3.5'} />
      {verdictLabels[verdict]}
    </span>
  );
}
