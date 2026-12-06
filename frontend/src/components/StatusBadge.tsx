import React from 'react';

const STATUS_STYLES: Record<string, string> = {
  'SUPPORTED': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'MISSING': 'bg-amber-50 text-amber-700 border-amber-200',
  'OUT-OF-SCOPE': 'bg-orange-50 text-orange-700 border-orange-200',
  'CONTRADICTION': 'bg-red-50 text-red-700 border-red-200',
  'EXPIRED / INVALID PERIOD': 'bg-rose-50 text-rose-700 border-rose-200',
  'POTENTIAL REUSE': 'bg-amber-50 text-amber-800 border-amber-200',
  'SOURCE NOT VERIFIED': 'bg-zinc-100 text-zinc-700 border-zinc-300',
  'UNREADABLE / REVIEW': 'bg-yellow-50 text-yellow-800 border-yellow-200',
  'HUMAN REVIEW': 'bg-purple-50 text-purple-700 border-purple-200',
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const cls = STATUS_STYLES[status] || 'bg-zinc-100 text-zinc-700 border-zinc-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold border ${cls}`}>
      {status}
    </span>
  );
};
