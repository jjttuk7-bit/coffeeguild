import { useRef } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { GuildProfile, GuildRank } from '../types/guild';

interface GuildProfileDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: GuildProfile;
  onProfileChange: (next: GuildProfile) => void;
  rankInfo: {
    rank: GuildRank;
    publicRecordsCount: number;
    acceptedAnswersCount: number;
    nextRankLabel: string | null;
    progressRecordsPct: number;
    progressAnswersPct: number;
  };
  onExportData: () => void;
  onImportData: (jsonText: string) => void;
  onResetAllData: () => void;
}

const RANK_TABLE: { rank: GuildRank; condition: string; power: string }[] = [
  { rank: '견습', condition: '가입', power: '도구 사용, 질문, 따라하기 기록' },
  { rank: '직인', condition: '공개 기록 10개 + 채택 답변 1개', power: '지식창고 편집 제안' },
  { rank: '마스터', condition: '직인 중 운영진 추천', power: '커핑룸 개설, 편집 승인' },
];

export function GuildProfileDrawer({
  open,
  onClose,
  profile,
  onProfileChange,
  rankInfo,
  onExportData,
  onImportData,
  onResetAllData,
}: GuildProfileDrawerProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportData(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35" onClick={onClose}>
      <aside
        className="w-full max-w-md bg-[#FFFFFF] h-full overflow-y-auto p-6 space-y-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        aria-label="내 길드 활동 및 등급"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#E6E6E3]">
          <div>
            <p className="text-xs text-[#71717A]">내 길드 활동</p>
            <h2 className="text-lg font-semibold text-[#18181B]">
              {profile.nickname} · {rankInfo.rank}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 text-[#71717A] hover:text-[#18181B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Profile Edit */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold text-[#18181B]">프로필 설정</h3>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[11px] text-[#71717A] mb-1">이름 / 닉네임</span>
              <input
                type="text"
                value={profile.nickname}
                onChange={(e) => onProfileChange({ ...profile, nickname: e.target.value })}
                className="w-full h-9 px-2.5 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-[#71717A] mb-1">주요 역할</span>
              <select
                value={profile.roleTitle}
                onChange={(e) =>
                  onProfileChange({
                    ...profile,
                    roleTitle: e.target.value as GuildProfile['roleTitle'],
                  })
                }
                className="w-full h-9 px-2 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
              >
                {(['바리스타', '로스터', '카페 사장', '홈카페'] as const).map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="block text-[11px] text-[#71717A] mb-1">소속 매장 / 로스터리</span>
            <input
              type="text"
              value={profile.shopName}
              onChange={(e) => onProfileChange({ ...profile, shopName: e.target.value })}
              placeholder="예: 성수 브루바"
              className="w-full h-9 px-2.5 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
            />
          </label>
        </section>

        {/* Guild Rank Progress */}
        <section className="space-y-3 pt-4 border-t border-[#E6E6E3]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#18181B]">길드 등급 진행도</h3>
            <span className="text-xs font-medium text-[#2D4A3E]">현재: {rankInfo.rank}</span>
          </div>

          <div className="space-y-3 bg-[#F4F4F2] rounded-lg p-4">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-[#52525B]">공개 기록</span>
                <span className="font-mono tabular-nums text-[#18181B] font-medium">
                  {rankInfo.publicRecordsCount} / 10개
                </span>
              </div>
              <div className="h-1.5 bg-[#E6E6E3] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2D4A3E] transition-all"
                  style={{ width: `${rankInfo.progressRecordsPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-[#52525B]">채택 답변</span>
                <span className="font-mono tabular-nums text-[#18181B] font-medium">
                  {rankInfo.acceptedAnswersCount} / 1개
                </span>
              </div>
              <div className="h-1.5 bg-[#E6E6E3] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2D4A3E] transition-all"
                  style={{ width: `${rankInfo.progressAnswersPct}%` }}
                />
              </div>
            </div>
          </div>

          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E6E6E3] text-[#71717A]">
                <th className="py-1.5 text-left font-medium">등급</th>
                <th className="py-1.5 text-left font-medium">조건</th>
                <th className="py-1.5 text-left font-medium">권한</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECE9]">
              {RANK_TABLE.map((row) => (
                <tr key={row.rank} className={row.rank === rankInfo.rank ? 'bg-[#2D4A3E]/[0.05]' : ''}>
                  <td className="py-2 font-medium text-[#18181B] whitespace-nowrap pr-2">{row.rank}</td>
                  <td className="py-2 text-[#52525B] pr-2">{row.condition}</td>
                  <td className="py-2 text-[#52525B]">{row.power}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="text-[11px] leading-relaxed text-[#71717A]">
            등급은 커피길드 안의 활동 표시이며, SCA(Specialty Coffee Association) 등 공인 자격과 무관합니다.
          </p>
        </section>

        {/* Local Storage Data Management */}
        <section className="space-y-3 pt-4 border-t border-[#E6E6E3]">
          <h3 className="text-xs font-semibold text-[#18181B]">데이터 백업 (브라우저 저장 모드)</h3>
          <p className="text-xs text-[#52525B] leading-relaxed">
            현재 모든 레시피, 커핑 기록, 원가 계산, 질문과 답변은 이 브라우저의 로컬 저장소에 자동 보관됩니다. JSON 파일로 백업하거나 다른 기기로 옮길 수 있습니다.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExportData}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E6E6E3] text-[#18181B] hover:bg-[#F4F4F2] rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>JSON 내보내기</span>
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E6E6E3] text-[#18181B] hover:bg-[#F4F4F2] rounded-lg cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>불러오기</span>
            </button>
            <input ref={fileRef} type="file" accept="application/json" onChange={handleFile} className="hidden" />
            <button
              type="button"
              onClick={onResetAllData}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#71717A] hover:text-[#B91C1C] hover:bg-[#F4F4F2] rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>초기 데이터 복원</span>
            </button>
          </div>
        </section>

        {/* Roadmap summary */}
        <section className="space-y-2.5 pt-4 border-t border-[#E6E6E3]">
          <h3 className="text-xs font-semibold text-[#18181B]">커피길드 단계별 로드맵</h3>
          <ul className="space-y-1.5 text-xs text-[#52525B]">
            <li>
              <strong className="text-[#18181B]">0. 확인</strong> · 2027년 1월 1~2주 — 인터뷰 10명, 레시피 양식 검증
            </li>
            <li>
              <strong className="text-[#18181B]">1. MVP</strong> · 1월 3주~2월 — 레시피 노트, 공유, Q&amp;A
            </li>
            <li>
              <strong className="text-[#18181B]">2. 커핑</strong> · 3~4월 — 커핑 노트, 커핑룸, 지식창고
            </li>
            <li>
              <strong className="text-[#18181B]">3. 수익 시험</strong> · 5~6월 — 원가 계산기, 매장 팀 플랜
            </li>
          </ul>
        </section>
      </aside>
    </div>
  );
}
