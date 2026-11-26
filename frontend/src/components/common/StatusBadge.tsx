import React from 'react';

type BadgeVariant = 'success' | 'danger' | 'info' | 'warning';

interface StatusBadgeProps {
  label: string;
  variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  danger: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  info: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  warning: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  variant = 'info',
}) => {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${VARIANT_CLASSES[variant]}`}
    >
      {label}
    </span>
  );
};
