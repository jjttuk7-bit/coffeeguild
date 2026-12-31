import { useEffect, useMemo, useState } from 'react';
import { makeId } from '../lib/coffeeMath';
import { RoastLog } from '../types/guild';

const initialLogs: RoastLog[] = [
  {
    id: 'roast-demo-1', beanName: '에티오피아 예가체프 아리차 G1', batchDate: '2026-12-28',
    chargeWeightG: 1000, dropWeightG: 840, firstCrackSec: 468, roastTimeSec: 612, dropTempC: 202, note: '1차 크랙 이후 열량을 낮추고 단맛 중심으로 마무리',
  },
];

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const ROAST_LOG_STORAGE_KEY = 'coffee_guild_roasting_logs_v1';

const loadRoastLogs = (): RoastLog[] => {
  try {
    const raw = window.localStorage.getItem(ROAST_LOG_STORAGE_KEY);
    return raw ? JSON.parse(raw) as RoastLog[] : initialLogs;
  } catch {
    return initialLogs;
  }
};

interface RoastingLogViewProps {
  logs?: RoastLog[];
  onLogsChange?: (logs: RoastLog[]) => void;
  initialLogId?: string | null;
}

export function RoastingLogView({ logs: externalLogs, onLogsChange, initialLogId }: RoastingLogViewProps) {
  const [localLogs, setLocalLogs] = useState<RoastLog[]>(externalLogs ?? loadRoastLogs);
  const logs = externalLogs ?? localLogs;
  const [beanName, setBeanName] = useState('');
  const [batchDate, setBatchDate] = useState(new Date().toISOString().slice(0, 10));
  const [chargeWeightG, setChargeWeightG] = useState(1000);
  const [dropWeightG, setDropWeightG] = useState(840);
  const [firstCrackSec, setFirstCrackSec] = useState(420);
  const [roastTimeSec, setRoastTimeSec] = useState(600);
  const [dropTempC, setDropTempC] = useState(202);
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!externalLogs) window.localStorage.setItem(ROAST_LOG_STORAGE_KEY, JSON.stringify(localLogs));
  }, [externalLogs, localLogs]);
  useEffect(() => {
    const selected = logs.find((log) => log.id === initialLogId);
    if (!selected) return;
    setBeanName(selected.beanName);
    setBatchDate(selected.batchDate);
    setChargeWeightG(selected.chargeWeightG);
    setDropWeightG(selected.dropWeightG);
    setFirstCrackSec(selected.firstCrackSec);
    setRoastTimeSec(selected.roastTimeSec);
    setDropTempC(selected.dropTempC);
    setNote(selected.note);
  }, [initialLogId]);

  const updateLogs = (next: RoastLog[]) => {
    if (onLogsChange) onLogsChange(next);
    else setLocalLogs(next);
  };
  const lossPct = chargeWeightG > 0 ? ((chargeWeightG - dropWeightG) / chargeWeightG) * 100 : 0;

  const averageLoss = useMemo(() => {
    if (logs.length === 0) return 0;
    return logs.reduce((sum, log) => sum + ((log.chargeWeightG - log.dropWeightG) / log.chargeWeightG) * 100, 0) / logs.length;
  }, [logs]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!beanName.trim() || chargeWeightG <= 0 || dropWeightG <= 0) return;
    updateLogs([{ id: makeId('roast'), beanName: beanName.trim(), batchDate, chargeWeightG, dropWeightG, firstCrackSec, roastTimeSec, dropTempC, note: note.trim() }, ...logs]);
    setBeanName('');
    setNote('');
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E6E6E3] pb-5">
        <p className="text-xs text-[#71717A] mb-1.5">로스팅 로그 · 배치별 변화를 남기는 작업 도구</p>
        <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#18181B]">로스팅 결과를 다음 커핑으로 연결하세요</h1>
        <p className="text-sm text-[#52525B] mt-2">투입량과 배출량으로 감량률을 계산하고, 1차 크랙과 배출 조건을 같은 형식으로 기록합니다.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start">
        <form onSubmit={handleSubmit} className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs text-[#52525B]">원두명<input required value={beanName} onChange={(e) => setBeanName(e.target.value)} placeholder="예: 에티오피아 예가체프" className="mt-1 w-full h-9 px-3 text-sm border border-[#E6E6E3] rounded-md" /></label>
            <label className="text-xs text-[#52525B]">배치 날짜<input type="date" value={batchDate} onChange={(e) => setBatchDate(e.target.value)} className="mt-1 w-full h-9 px-3 text-sm border border-[#E6E6E3] rounded-md" /></label>
            <label className="text-xs text-[#52525B]">투입량 (g)<input type="number" min="1" value={chargeWeightG} onChange={(e) => setChargeWeightG(Number(e.target.value))} className="mt-1 w-full h-9 px-3 text-sm font-mono border border-[#E6E6E3] rounded-md" /></label>
            <label className="text-xs text-[#52525B]">배출량 (g)<input type="number" min="1" value={dropWeightG} onChange={(e) => setDropWeightG(Number(e.target.value))} className="mt-1 w-full h-9 px-3 text-sm font-mono border border-[#E6E6E3] rounded-md" /></label>
            <label className="text-xs text-[#52525B]">1차 크랙<input type="number" min="0" value={firstCrackSec} onChange={(e) => setFirstCrackSec(Number(e.target.value))} className="mt-1 w-full h-9 px-3 text-sm font-mono border border-[#E6E6E3] rounded-md" /></label>
            <label className="text-xs text-[#52525B]">총 로스팅 시간<input type="number" min="0" value={roastTimeSec} onChange={(e) => setRoastTimeSec(Number(e.target.value))} className="mt-1 w-full h-9 px-3 text-sm font-mono border border-[#E6E6E3] rounded-md" /></label>
            <label className="text-xs text-[#52525B]">배출 온도 (°C)<input type="number" value={dropTempC} onChange={(e) => setDropTempC(Number(e.target.value))} className="mt-1 w-full h-9 px-3 text-sm font-mono border border-[#E6E6E3] rounded-md" /></label>
          </div>
          <label className="block text-xs text-[#52525B]">메모<textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="열량 변화, 디벨롭 구간, 다음 배치 조정" className="mt-1 w-full px-3 py-2 text-sm border border-[#E6E6E3] rounded-md resize-y" /></label>
          <div className="flex items-center justify-between gap-3 border-t border-[#ECECE9] pt-3">
            <span className="text-sm text-[#52525B]">예상 감량률 <strong className="font-mono text-[#18181B]">{lossPct.toFixed(1)}%</strong></span>
            <button type="submit" className="px-4 py-2 text-xs font-medium bg-[#2D4A3E] text-white rounded-lg hover:bg-[#233B31] cursor-pointer">로스팅 로그 저장</button>
          </div>
        </form>

        <aside className="bg-[#F4F4F2] rounded-xl p-5 space-y-3">
          <p className="text-xs text-[#71717A]">기록 요약</p>
          <p className="font-serif text-3xl font-semibold text-[#18181B]">{logs.length}<span className="text-sm font-sans font-normal ml-1">배치</span></p>
          <p className="text-sm text-[#52525B]">평균 감량률 <strong className="font-mono text-[#18181B]">{averageLoss.toFixed(1)}%</strong></p>
          <p className="text-xs text-[#71717A] leading-relaxed">로스팅 로그를 커핑 기록과 함께 보면 배전 변화가 향미와 어떻게 연결되는지 비교할 수 있습니다.</p>
        </aside>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-[#18181B]">최근 배치</h2>
        {logs.map((log) => {
          const loss = ((log.chargeWeightG - log.dropWeightG) / log.chargeWeightG) * 100;
          return <article key={log.id} className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium text-[#18181B]">{log.beanName}</h3><span className="text-xs text-[#71717A]">{log.batchDate}</span></div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs"><span><b className="block text-[#71717A]">투입 → 배출</b><span className="font-mono">{log.chargeWeightG}g → {log.dropWeightG}g</span></span><span><b className="block text-[#71717A]">감량률</b><span className="font-mono">{loss.toFixed(1)}%</span></span><span><b className="block text-[#71717A]">1차 크랙</b><span className="font-mono">{formatTime(log.firstCrackSec)}</span></span><span><b className="block text-[#71717A]">총 시간</b><span className="font-mono">{formatTime(log.roastTimeSec)}</span></span><span><b className="block text-[#71717A]">배출 온도</b><span className="font-mono">{log.dropTempC}°C</span></span></div>
            {log.note && <p className="text-xs text-[#52525B] border-t border-[#ECECE9] pt-2">{log.note}</p>}
          </article>;
        })}
      </div>
    </div>
  );
}
