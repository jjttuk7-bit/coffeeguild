interface WorkspaceStepBarProps {
  current: 'start' | 'input' | 'result' | 'next';
}

const steps = [
  { id: 'start', label: '시작' },
  { id: 'input', label: '입력' },
  { id: 'result', label: '결과' },
  { id: 'next', label: '다음 행동' },
] as const;

export function WorkspaceStepBar({ current }: WorkspaceStepBarProps) {
  const currentIndex = steps.findIndex((step) => step.id === current);

  return (
    <nav aria-label="작업 진행 단계" className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
      {steps.map((step, index) => {
        const complete = index < currentIndex;
        const active = step.id === current;
        return (
          <div key={step.id} className="flex shrink-0 items-center gap-2">
            <span className={`flex h-7 w-7 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
              active ? 'bg-[#241B17] text-[#D7A06E]' : complete ? 'bg-[#DDE9E0] text-[#2D4A3E]' : 'bg-[#F1E5D7] text-[#8B4F2E]'
            }`}>
              {index + 1}
            </span>
            <span className={active ? 'font-semibold text-[#241B17]' : complete ? 'text-[#2D4A3E]' : 'text-[#81746A]'}>{step.label}</span>
            {index < steps.length - 1 && <span aria-hidden="true" className="h-px w-5 bg-[#DCD2C6]" />}
          </div>
        );
      })}
    </nav>
  );
}
