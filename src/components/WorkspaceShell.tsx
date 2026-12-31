import { ReactNode } from 'react';
import { WorkspaceStepBar } from './WorkspaceStepBar';

interface WorkspaceShellProps {
  eyebrow: string;
  title: string;
  description: string;
  step: 'start' | 'input' | 'result' | 'next';
  primaryAction?: ReactNode;
  children: ReactNode;
}

export function WorkspaceShell({ eyebrow, title, description, step, primaryAction, children }: WorkspaceShellProps) {
  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-[#DCD2C6] bg-[#FFFCF7] p-5 shadow-[0_8px_24px_rgba(181,108,61,0.06)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-3xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B56C3D]">{eyebrow}</p>
            <h1 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-[#241B17] sm:text-3xl">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#665A52]">{description}</p>
          </div>
          {primaryAction && <div className="shrink-0">{primaryAction}</div>}
        </div>
        <div className="mt-6 border-t border-[#EDE5DB] pt-4"><WorkspaceStepBar current={step} /></div>
      </header>
      {children}
    </div>
  );
}
