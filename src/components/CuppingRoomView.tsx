import { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Plus, X } from 'lucide-react';
import {
  CuppingEntry,
  CuppingScoreSet,
  CuppingSession,
  GuildProfile,
  GuildRank,
  RoastLevel,
} from '../types/guild';
import { computeCuppingTotal, computeStdDev, makeId } from '../lib/coffeeMath';
import { CuppingRadarChart } from './CuppingRadarChart';
import { GUILD_IMAGES } from '../data/seedData';

interface CuppingRoomViewProps {
  sessions: CuppingSession[];
  profile: GuildProfile;
  currentRank: GuildRank;
  onAddEntry: (sessionId: string, entry: CuppingEntry) => void;
  onToggleReveal: (sessionId: string) => void;
  onCreateSession: (session: CuppingSession) => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
  initialSessionId?: string | null;
}

const SLIDER_ATTRIBUTES: { key: keyof CuppingScoreSet; label: string; hint: string }[] = [
  { key: 'fragranceAroma', label: '향 · 아로마', hint: '분쇄 향과 젖은 향' },
  { key: 'flavor', label: '풍미', hint: '입안에서 느껴지는 복합미' },
  { key: 'aftertaste', label: '후미', hint: '삼킨 뒤 남는 여운의 길이·질' },
  { key: 'acidity', label: '산미', hint: '밝기와 품질 (신맛의 세기가 아님)' },
  { key: 'body', label: '바디', hint: '질감과 무게감' },
  { key: 'balance', label: '밸런스', hint: '각 요소의 조화' },
  { key: 'overall', label: '종합 평가', hint: '평가자 개인 인상' },
];

const TEN_POINT_ATTRIBUTES: { key: keyof CuppingScoreSet; label: string }[] = [
  { key: 'uniformity', label: '균일성 (Uniformity)' },
  { key: 'cleanCup', label: '클린컵 (Clean Cup)' },
  { key: 'sweetness', label: '단맛 (Sweetness)' },
];

const DEFAULT_SCORES: CuppingScoreSet = {
  fragranceAroma: 8.25,
  flavor: 8.25,
  aftertaste: 8.0,
  acidity: 8.25,
  body: 8.0,
  balance: 8.25,
  uniformity: 10,
  cleanCup: 10,
  sweetness: 10,
  overall: 8.25,
};

export function CuppingRoomView({
  sessions,
  profile,
  currentRank,
  onAddEntry,
  onToggleReveal,
  onCreateSession,
  onNotify,
  initialSessionId,
}: CuppingRoomViewProps) {
  const [activeId, setActiveId] = useState(initialSessionId || sessions[0]?.id || '');
  const [scores, setScores] = useState<CuppingScoreSet>(DEFAULT_SCORES);
  const [flavorInput, setFlavorInput] = useState('');
  const [note, setNote] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create session draft
  const [newTitle, setNewTitle] = useState('');
  const [newCode, setNewCode] = useState('샘플 C-01');
  const [newBean, setNewBean] = useState('');
  const [newRoastery, setNewRoastery] = useState('');
  const [newOrigin, setNewOrigin] = useState('');
  const [newProcess, setNewProcess] = useState('워시드');
  const [newRoast, setNewRoast] = useState<RoastLevel>('라이트');
  const [newBlind, setNewBlind] = useState(true);

  useEffect(() => {
    if (initialSessionId && sessions.some((item) => item.id === initialSessionId)) setActiveId(initialSessionId);
  }, [initialSessionId, sessions]);

  const session = useMemo(
    () => sessions.find((s) => s.id === activeId) || sessions[0] || null,
    [sessions, activeId]
  );

  const myTotal = computeCuppingTotal(scores);

  const teamStats = useMemo(() => {
    if (!session || session.entries.length === 0) return null;
    const totals = session.entries.map((e) => computeCuppingTotal(e.scores));
    const avg = Number((totals.reduce((a, b) => a + b, 0) / totals.length).toFixed(2));
    const attrRows = SLIDER_ATTRIBUTES.map((attr) => {
      const vals = session.entries.map((e) => e.scores[attr.key]);
      const mean = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
      const sd = computeStdDev(vals);
      return { ...attr, mean, sd, vals };
    });
    return { avg, totalSd: computeStdDev(totals), attrRows };
  }, [session]);

  const handleSubmitEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    const entry: CuppingEntry = {
      id: makeId('ce'),
      evaluatorName: profile.nickname,
      evaluatorRank: currentRank,
      isMine: true,
      scores: { ...scores },
      flavorTags: flavorInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      note: note.trim() || '밸런스 중심으로 평가함.',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onAddEntry(session.id, entry);
    setNote('');
    setFlavorInput('');
    onNotify(`커핑 점수(${myTotal.toFixed(2)}점)를 팀 비교표에 반영했습니다.`);
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBean.trim()) return;
    const created: CuppingSession = {
      id: makeId('cup'),
      title: newTitle.trim(),
      blindCode: newCode.trim() || '샘플 S-01',
      revealedName: newBean.trim(),
      roastery: newRoastery.trim() || profile.shopName || '내부 로스터리',
      origin: newOrigin.trim() || '산지 미정',
      process: newProcess.trim() || '워시드',
      roastLevel: newRoast,
      scheduleLabel: new Date().toLocaleDateString('ko-KR'),
      locationLabel: '온라인 · 오프라인 연동',
      hostName: profile.nickname,
      hostRank: currentRank,
      isBlind: newBlind,
      isRevealed: !newBlind,
      entries: [],
    };
    onCreateSession(created);
    setActiveId(created.id);
    setShowCreateModal(false);
    setNewTitle('');
    setNewBean('');
    onNotify('새 커핑룸을 열었습니다.');
  };

  if (!session) return null;

  const isHidden = session.isBlind && !session.isRevealed;

  return (
    <div className="space-y-6">
      {/* Editorial header split */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] items-stretch bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl overflow-hidden">
        <div className="p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs text-[#71717A] mb-1.5">커핑룸 · 같은 양식으로 팀원 점수 비교</p>
            <h1 className="font-serif text-2xl sm:text-[26px] font-semibold text-[#18181B] tracking-tight text-balance">
              블라인드 평가부터 항목별 편차 확인까지
            </h1>
            <p className="text-sm text-[#52525B] mt-2 max-w-2xl">
              원두 정보를 가린 상태로 점수를 먼저 기록하고, 평가가 끝나면 공개해 팀원 간 산미·후미 편차를 확인합니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#18181B] text-white rounded-lg hover:bg-[#27272A] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>커핑룸 개설</span>
            </button>
            <span className="text-xs text-[#71717A]">
              운영 기준: 마스터 권한 (로컬 체험에서는 바로 생성 가능)
            </span>
          </div>
        </div>
        <div className="relative bg-[#F4F4F2] min-h-[150px] lg:min-h-[172px]">
          <img
            src={GUILD_IMAGES.cuppingTable}
            alt="커핑 테이블 위 커핑 볼과 스푼"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Session selector bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E6E6E3] pb-4">
        {sessions.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveId(s.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              s.id === session.id
                ? 'bg-[#2D4A3E] border-[#2D4A3E] text-white'
                : 'bg-[#FFFFFF] border-[#E6E6E3] text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            {s.isBlind && !s.isRevealed ? `[블라인드] ${s.blindCode}` : s.title}
          </button>
        ))}
      </div>

      {/* Active Session Identity Banner */}
      <div className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#71717A]">
            {session.scheduleLabel} · {session.locationLabel} · 진행 {session.hostName} ({session.hostRank})
          </p>
          <h2 className="text-lg font-semibold text-[#18181B]">
            {isHidden ? `${session.blindCode} — 블라인드 평가 진행 중` : session.revealedName}
          </h2>
          <p className="text-sm text-[#52525B]">
            {isHidden
              ? '원두명, 산지, 가공 방식은 공개 버튼을 누르기 전까지 가려집니다.'
              : `${session.roastery} · ${session.origin} · ${session.process} · ${session.roastLevel}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onToggleReveal(session.id);
            onNotify(isHidden ? '원두 정보를 공개했습니다.' : '블라인드 모드로 전환했습니다.', 'info');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#E6E6E3] text-[#18181B] hover:bg-[#F4F4F2] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
        >
          {isHidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          <span>{isHidden ? '원두 정보 공개' : '블라인드로 가리기'}</span>
        </button>
      </div>

      {/* Main 2-column workspace: Score Sheet & Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: My Cupping Score Form */}
        <form
          onSubmit={handleSubmitEntry}
          className="lg:col-span-6 bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-6 space-y-5"
        >
          <div className="flex items-baseline justify-between pb-3 border-b border-[#E6E6E3]">
            <div>
              <h3 className="text-base font-semibold text-[#18181B]">내 커핑 노트 작성</h3>
              <p className="text-xs text-[#71717A] mt-0.5">0.25점 단위로 정밀 기록합니다.</p>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-[#71717A] block">총점</span>
              <span className="font-mono tabular-nums text-2xl font-semibold text-[#2D4A3E]">
                {myTotal.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {SLIDER_ATTRIBUTES.map((attr) => (
              <div key={attr.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span>
                    <strong className="font-medium text-[#18181B]">{attr.label}</strong>
                    <span className="text-[#71717A] ml-2">{attr.hint}</span>
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[#18181B]">
                    {scores[attr.key].toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={6.0}
                  max={10.0}
                  step={0.25}
                  value={scores[attr.key]}
                  onChange={(e) =>
                    setScores((prev) => ({
                      ...prev,
                      [attr.key]: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#2D4A3E] cursor-pointer"
                />
              </div>
            ))}
          </div>

          {/* 5-cup deduction checkboxes */}
          <div className="pt-3 border-t border-[#E6E6E3] grid grid-cols-1 sm:grid-cols-3 gap-3">
            {TEN_POINT_ATTRIBUTES.map((item) => (
              <label key={item.key} className="block">
                <span className="block text-[11px] text-[#52525B] mb-1">{item.label}</span>
                <select
                  value={scores[item.key]}
                  onChange={(e) =>
                    setScores((prev) => ({ ...prev, [item.key]: Number(e.target.value) }))
                  }
                  className="w-full h-9 px-2 text-xs font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-md"
                >
                  {[10, 8, 6, 4, 2, 0].map((v) => (
                    <option key={v} value={v}>
                      {v}점 ({v / 2}/5컵)
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-[#52525B] mb-1.5">
              향미 키워드 (쉼표로 구분)
            </span>
            <input
              type="text"
              value={flavorInput}
              onChange={(e) => setFlavorInput(e.target.value)}
              placeholder="예: 딸기, 베르가못, 카카오"
              className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[#52525B] mb-1.5">관능 평가 메모</span>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="온도가 식을 때 변화나 결점, 로스팅 피드백을 적어 주세요."
              className="w-full px-3 py-2 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg resize-none"
            />
          </label>

          <button
            type="submit"
            className="w-full py-2.5 text-sm font-medium bg-[#2D4A3E] text-white rounded-lg hover:bg-[#233B31] transition-colors cursor-pointer"
          >
            점수 기록하고 팀과 비교하기
          </button>
        </form>

        {/* Right: Radar & Team Matrix */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-6 space-y-4">
            <div className="flex items-baseline justify-between">
              <h3 className="text-base font-semibold text-[#18181B]">팀원 점수 비교</h3>
              {teamStats && (
                <div className="text-xs font-mono tabular-nums text-[#52525B]">
                  평균 <strong className="text-[#18181B]">{teamStats.avg.toFixed(2)}</strong> · 편차 ±
                  {teamStats.totalSd.toFixed(2)}
                </div>
              )}
            </div>
            <CuppingRadarChart entries={session.entries} />
          </div>

          {teamStats && (
            <div className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-6 overflow-x-auto">
              <h4 className="text-sm font-semibold text-[#18181B] mb-3">항목별 평균 및 의견 편차</h4>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E6E6E3] text-[#71717A]">
                    <th className="py-2 text-left font-medium">항목</th>
                    {session.entries.map((e) => (
                      <th key={e.id} className="py-2 text-right font-medium whitespace-nowrap pl-3">
                        {e.evaluatorName}
                      </th>
                    ))}
                    <th className="py-2 text-right font-medium pl-3">평균</th>
                    <th className="py-2 text-right font-medium pl-3">편차</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECE9] font-mono tabular-nums">
                  {teamStats.attrRows.map((row) => (
                    <tr key={row.key}>
                      <td className="py-2 text-left font-sans text-[#18181B] font-medium whitespace-nowrap">
                        {row.label}
                      </td>
                      {row.vals.map((val, i) => (
                        <td key={i} className="py-2 text-right text-[#52525B] pl-3">
                          {val.toFixed(2)}
                        </td>
                      ))}
                      <td className="py-2 text-right text-[#18181B] font-medium pl-3">
                        {row.mean.toFixed(2)}
                      </td>
                      <td
                        className={`py-2 text-right pl-3 ${
                          row.sd >= 0.3 ? 'text-[#B45309] font-semibold' : 'text-[#71717A]'
                        }`}
                      >
                        {row.sd.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t border-[#D4D4CF] font-semibold">
                    <td className="py-2.5 text-left font-sans text-[#18181B]">총점</td>
                    {session.entries.map((e) => (
                      <td key={e.id} className="py-2.5 text-right text-[#2D4A3E] pl-3">
                        {computeCuppingTotal(e.scores).toFixed(2)}
                      </td>
                    ))}
                    <td className="py-2.5 text-right text-[#18181B] pl-3">
                      {teamStats.avg.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right text-[#71717A] pl-3">
                      {teamStats.totalSd.toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
              <p className="text-[11px] text-[#71717A] mt-3">
                편차가 0.30 이상인 항목은 강조 표시됩니다. 로스팅 디벨롭이나 추출 온도 인식을 팀과 함께 점검해 보세요.
              </p>
            </div>
          )}

          {/* Individual notes */}
          <div className="space-y-2.5">
            {session.entries.map((entry) => (
              <div
                key={entry.id}
                className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-4 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#18181B]">
                    {entry.evaluatorName} ({entry.evaluatorRank})
                    {entry.isMine ? ' · 내 기록' : ''}
                  </span>
                  <span className="font-mono tabular-nums text-[#2D4A3E] font-semibold">
                    {computeCuppingTotal(entry.scores).toFixed(2)}점
                  </span>
                </div>
                {entry.flavorTags.length > 0 && (
                  <p className="text-[#71717A]">{entry.flavorTags.join(' · ')}</p>
                )}
                <p className="text-[#52525B] leading-relaxed">{entry.note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create Session Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl w-full max-w-md p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#18181B]">새 커핑룸 개설</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 text-[#71717A] hover:text-[#18181B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSession} className="space-y-3">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="커핑룸 제목 (예: 1월 게스트 빈 블라인드)"
                className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="블라인드 코드"
                  className="h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
                />
                <select
                  value={newRoast}
                  onChange={(e) => setNewRoast(e.target.value as RoastLevel)}
                  className="h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
                >
                  {(['라이트', '미디엄 라이트', '미디엄', '미디엄 다크', '다크'] as RoastLevel[]).map(
                    (lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    )
                  )}
                </select>
              </div>
              <input
                type="text"
                required
                value={newBean}
                onChange={(e) => setNewBean(e.target.value)}
                placeholder="실제 원두명 (블라인드 시 가려짐)"
                className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={newRoastery}
                  onChange={(e) => setNewRoastery(e.target.value)}
                  placeholder="로스터리"
                  className="h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
                />
                <input
                  type="text"
                  value={newOrigin}
                  onChange={(e) => setNewOrigin(e.target.value)}
                  placeholder="산지"
                  className="h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
                />
              </div>
              <input
                type="text"
                value={newProcess}
                onChange={(e) => setNewProcess(e.target.value)}
                placeholder="가공 방식 (워시드/내추럴 등)"
                className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
              />
              <label className="flex items-center gap-2 text-sm text-[#52525B] pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newBlind}
                  onChange={(e) => setNewBlind(e.target.checked)}
                  className="w-4 h-4 accent-[#2D4A3E]"
                />
                <span>블라인드 모드로 시작 (원두 정보 숨김)</span>
              </label>
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-medium bg-[#2D4A3E] text-white rounded-lg hover:bg-[#233B31] cursor-pointer"
              >
                개설하기
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
