import { CheckCircle2, Clock3, PauseCircle } from 'lucide-react';
import { TaskStatus } from '../types';

const STATUS_META: Record<
  TaskStatus,
  { color: string; Icon: typeof CheckCircle2 }
> = {
  أكتملت: { color: 'text-[#15803D]', Icon: CheckCircle2 },
  'قيد التنفيذ': { color: 'text-[#B45309]', Icon: Clock3 },
  مؤجلة: { color: 'text-[#B91C1C]', Icon: PauseCircle },
};

export function StatusIndicator({ status }: { status: TaskStatus }) {
  const { color, Icon } = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap ${color}`}>
      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
      <span>{status}</span>
    </span>
  );
}
