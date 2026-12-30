import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';
import { useTranslation } from '../../../app/context/useTranslation';

interface EmptyStateProps {
  icon?: LucideIcon;
  titleKey?: string;
  title?: string;
  subtitleKey?: string;
  subtitle?: string;
  actionLabelKey?: string;
  actionLabel?: string;
  onAction?: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  titleKey,
  title,
  subtitleKey,
  subtitle,
  actionLabelKey,
  actionLabel,
  onAction,
}) => {
  const { t } = useTranslation();

  const displayTitle = titleKey ? t(titleKey) : title || t('common.noResults');
  const displaySubtitle = subtitleKey ? t(subtitleKey) : subtitle;
  const displayAction = actionLabelKey ? t(actionLabelKey) : actionLabel;

  return (
    <div className="surface-card rounded-[20px] border-dashed border-[rgba(255,255,255,0.14)] flex flex-col items-center justify-center p-8 text-center my-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#38BDF8]/12 border border-[#38BDF8]/30 text-[#38BDF8] mb-3 shadow-[0_0_20px_rgba(56,189,248,0.16)]">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-base font-bold text-[#F8FAFC]">{displayTitle}</h3>
      {displaySubtitle && (
        <p className="mt-1.5 text-xs text-[#94A3B8] max-w-sm leading-relaxed">{displaySubtitle}</p>
      )}
      {displayAction && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn-primary mt-4 min-h-[40px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
        >
          {displayAction}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
