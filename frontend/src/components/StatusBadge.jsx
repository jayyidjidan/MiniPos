import { CheckCircleIcon, ClockIcon, XCircleIcon } from './Icons';

const STATUS_MAP = {
  paid: {
    label: 'Lunas',
    className: 'bg-[#EEFBE0] text-[#2F5A0B] border-[#9CBF1A]',
    Icon: CheckCircleIcon,
  },
  failed: {
    label: 'Gagal',
    className: 'bg-[#FEF2F2] text-[#991B1B] border-[#DC2626]',
    Icon: XCircleIcon,
  },
  pending: {
    label: 'Menunggu',
    className: 'bg-[#FFFBEB] text-[#92400E] border-[#D97706]',
    Icon: ClockIcon,
  },
};

export function StatusBadge({ status }) {
  const meta = STATUS_MAP[status] || STATUS_MAP.pending;
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-medium rounded-md border ${meta.className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}
