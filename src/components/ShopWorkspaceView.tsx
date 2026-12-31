import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardList, DollarSign, Users } from 'lucide-react';
import { CostPreset, GuildProfile, Recipe } from '../types/guild';
import { computeCostMetrics, formatKRW } from '../lib/coffeeMath';

interface ShopWorkspaceViewProps {
  profile: GuildProfile;
  recipes: Recipe[];
  costPresets: CostPreset[];
  onToggleStandard: (id: string) => void;
  onOpenRecipe: (id: string) => void;
}

export function ShopWorkspaceView({ profile, recipes, costPresets, onToggleStandard, onOpenRecipe }: ShopWorkspaceViewProps) {
  const [selectedPlan, setSelectedPlan] = useState(() => window.localStorage.getItem('coffee_guild_selected_plan_v1') || 'Team');
  useEffect(() => {
    window.localStorage.setItem('coffee_guild_selected_plan_v1', selectedPlan);
  }, [selectedPlan]);
  const standards = recipes
    .filter((recipe) => recipe.isPublic)
    .sort((a, b) => Number(b.isStandard) - Number(a.isStandard) || b.replications.length - a.replications.length)
    .slice(0, 6);
  const totalReplications = recipes.reduce((sum, recipe) => sum + recipe.replications.length, 0);
  const teamActivity = recipes.flatMap((recipe) => recipe.replications.map((log) => ({ recipe, log }))).slice(0, 4);
  const standardLogs = recipes.filter((recipe) => recipe.isStandard).flatMap((recipe) => recipe.replications);
  const standardAverage = standardLogs.length === 0 ? null : standardLogs.reduce((sum, log) => sum + log.rating, 0) / standardLogs.length;

  return (
    <div className="space-y-8">
      <section className="rounded-[1.5rem] bg-[#241B17] px-6 py-8 text-white shadow-[0_20px_50px_rgba(36,27,23,0.16)] sm:px-10">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D7A06E]">Shop workspace</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold">{profile.shopName || '우리 매장'}의 운영 기준</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/65">검증된 레시피와 메뉴 원가를 매장의 기준으로 지정하고 팀 운영으로 확장합니다.</p>
      </section>
      <section className="rounded-2xl border border-[#DCD2C6] bg-white p-5"><div className="mb-4 flex items-center gap-2"><Users className="h-4 w-4 text-[#2D4A3E]" /><h2 className="font-serif text-xl font-semibold text-[#241B17]">최근 팀 재현 기록</h2></div>{teamActivity.length === 0 ? <p className="text-sm text-[#81746A]">팀원이 표준 레시피를 따라 해본 결과가 여기에 쌓입니다.</p> : <div className="grid grid-cols-1 gap-2 md:grid-cols-2">{teamActivity.map(({ recipe, log }) => <div key={log.id} className="rounded-xl border border-[#EDE5DB] bg-[#FFFCF7] p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-medium text-[#241B17]">{recipe.title || recipe.beanName}</p><p className="mt-1 text-xs text-[#81746A]">{log.authorName} · {log.createdAt}</p></div><span className="font-mono text-sm text-[#8B4F2E]">{log.rating}/5</span></div><p className="mt-3 text-xs leading-relaxed text-[#665A52]">{log.comment || '재현 결과 메모 없음'}</p></div>)}</div>}</section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[['표준 레시피', recipes.filter((recipe) => recipe.isStandard).length, '지정된 운영 기준'], ['메뉴 원가', costPresets.length, '저장된 메뉴'], ['재현 결과', totalReplications, '팀·길드 결과'], ['표준 만족도', standardAverage ? `${standardAverage.toFixed(1)}/5` : '—', '재현 품질']].map(([label, value, hint]) => <div key={String(label)} className="rounded-xl border border-[#DCD2C6] bg-[#FFFCF7] p-4"><p className="text-xs text-[#81746A]">{label}</p><p className="mt-1 font-mono text-xl font-semibold text-[#241B17]">{value}</p><p className="mt-1 text-[11px] text-[#8B4F2E]">{hint}</p></div>)}
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-[#DCD2C6] bg-white p-5">
          <div className="mb-5 flex items-center gap-2"><ClipboardList className="h-4 w-4 text-[#B56C3D]" /><h2 className="font-serif text-xl font-semibold text-[#241B17]">표준 레시피 관리</h2></div>
          {standards.length === 0 ? <div className="rounded-xl bg-[#FFFCF7] p-5 text-sm text-[#81746A]">공개 레시피를 만들면 매장 표준 후보로 모입니다.</div> : <div className="space-y-2">{standards.map((recipe) => <div key={recipe.id} className={`rounded-xl border p-4 ${recipe.isStandard ? 'border-[#B56C3D] bg-[#FFF8EF]' : 'border-[#EDE5DB] bg-[#FFFCF7]'}`}><div className="flex items-center justify-between gap-3"><button type="button" onClick={() => onOpenRecipe(recipe.id)} className="min-w-0 cursor-pointer text-left"><span className="block truncate text-sm font-medium text-[#241B17]">{recipe.title || recipe.beanName}</span><span className="mt-1 block text-xs text-[#81746A]">{recipe.brewer} · 따라 해본 결과 {recipe.replications.length}개</span></button><button type="button" onClick={() => onToggleStandard(recipe.id)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer ${recipe.isStandard ? 'bg-[#2D4A3E] text-white' : 'border border-[#D8CBBE] text-[#8B4F2E] hover:bg-[#F1E5D7]'}`}>{recipe.isStandard ? '표준 지정됨' : '표준 지정'}</button></div></div>)}</div>}
        </div>
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#DCD2C6] bg-[#F1E5D7] p-5"><div className="flex items-center gap-2"><DollarSign className="h-4 w-4 text-[#8B4F2E]" /><h2 className="font-medium text-[#241B17]">메뉴 원가 요약</h2></div>{costPresets.length === 0 ? <p className="mt-3 text-sm text-[#665A52]">원가 계산기를 사용해 메뉴를 등록하세요.</p> : <div className="mt-4 space-y-2">{costPresets.slice(0, 3).map((preset) => { const metrics = computeCostMetrics(preset); return <div key={preset.id} className="flex items-center justify-between text-sm"><span className="text-[#665A52]">{preset.name}</span><span className="font-mono text-[#241B17]">{formatKRW(metrics.totalCupCost)} · {metrics.costRatioPct.toFixed(1)}%</span></div>; })}</div>}</div>
          <div className="rounded-2xl border border-[#DCD2C6] bg-white p-5"><div className="flex items-center gap-2"><Users className="h-4 w-4 text-[#2D4A3E]" /><h2 className="font-medium text-[#241B17]">팀 운영 준비</h2></div><div className="mt-4 space-y-3 text-sm">{[['표준 레시피 지정', recipes.some((recipe) => recipe.isStandard)], ['메뉴 원가 등록', costPresets.length > 0], ['재현 결과 확보', totalReplications > 0]].map(([label, done]) => <div key={String(label)} className="flex items-center gap-2 text-[#665A52]"><CheckCircle2 className={`h-4 w-4 ${done ? 'text-[#2D4A3E]' : 'text-[#C7BDB4]'}`} />{label}</div>)}</div></div>
        </div>
      </section>
      <section className="rounded-2xl border border-[#DCD2C6] bg-white p-5"><div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B56C3D]">Team structure</p><h2 className="mt-1 font-serif text-xl font-semibold text-[#241B17]">팀 역할의 시작점</h2></div><span className="rounded-full bg-[#F1E5D7] px-3 py-1 text-xs text-[#8B4F2E]">초기 설계</span></div><div className="grid grid-cols-1 gap-3 sm:grid-cols-3">{[[profile.nickname, profile.roleTitle, '내 기록·재현 결과'], ['헤드 바리스타', '운영 담당', '표준 레시피·팀 결과'], ['매장 구성원', '실행 담당', '따라 해보기·피드백']].map(([name, role, access]) => <div key={name} className="rounded-xl border border-[#EDE5DB] bg-[#FFFCF7] p-4"><p className="text-sm font-semibold text-[#241B17]">{name}</p><p className="mt-1 text-xs text-[#8B4F2E]">{role}</p><p className="mt-3 text-xs leading-relaxed text-[#81746A]">{access}</p></div>)}</div><p className="mt-4 text-xs text-[#81746A]">팀 플랜에서는 이 역할을 초대·권한·변경 이력과 연결할 수 있습니다.</p></section>

      <section className="rounded-2xl border border-[#DCD2C6] bg-[#241B17] p-5 text-white"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7A06E]">Team plans</p><h2 className="mt-1 font-serif text-xl font-semibold">매장 팀 플랜</h2><p className="mt-2 max-w-xl text-sm leading-relaxed text-white/60">개인 기록은 무료로 유지하고, 팀의 표준화와 운영 리포트에서 매장 구독 가치를 만듭니다.</p></div><span className="rounded-full border border-[#D7A06E]/30 px-3 py-1.5 text-xs text-[#D7A06E]">가격 검증 단계</span></div><div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">{[['Solo', '무료', '개인 기록·커핑·공개 레시피'], ['Team', '월 29,000원부터', '표준 레시피·팀 결과·원가 리포트'], ['Studio', '월 79,000원부터', '여러 매장·권한·운영 분석']].map(([name, price, detail]) => <button type="button" key={name} aria-pressed={selectedPlan === name} onClick={() => setSelectedPlan(name)} className={`rounded-xl p-4 text-left transition ${selectedPlan === name ? 'ring-2 ring-[#D7A06E] ' : ''}${name === 'Team' ? 'bg-[#D7A06E] text-[#241B17]' : 'bg-white/8 text-white'}`}><p className="text-sm font-semibold">{name}</p><p className="mt-2 font-mono text-lg">{price}</p><p className={`mt-2 text-xs leading-relaxed ${name === 'Team' ? 'text-[#5A3825]' : 'text-white/55'}`}>{detail}</p></button>)}</div><p className="mt-4 text-xs text-[#D7A06E]">선택한 플랜: {selectedPlan} · 팀 운영 가치에 대한 초기 관심을 확인하는 단계입니다.</p></section>
    </div>
  );
}
