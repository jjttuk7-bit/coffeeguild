import { CheckCircle2, Info } from 'lucide-react';

interface ToastProps {
  message: string | null;
  tone?: 'success' | 'info';
}

export function Toast({ message, tone = 'success' }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-[#18181B] text-[#FAFAFA] px-4 py-2.5 rounded-lg shadow-lg text-sm whitespace-nowrap"
    >
      {tone === 'success' ? (
        <CheckCircle2 className="w-4 h-4 text-[#86EFAC] shrink-0" />
      ) : (
        <Info className="w-4 h-4 text-[#D4D4CF] shrink-0" />
      )}
      <span>{message}</span>
    </div>
  );
}
