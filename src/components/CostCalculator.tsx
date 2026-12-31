import { useEffect, useState } from 'react';
import { Trash2, Save, RotateCcw } from 'lucide-react';
import { CostPreset } from '../types/guild';
import { computeCostMetrics, formatKRW, makeId } from '../lib/coffeeMath';
import { GUILD_IMAGES } from '../data/seedData';

interface CostCalculatorProps {
  presets: CostPreset[];
  onSavePreset: (preset: CostPreset) => void;
  onDeletePreset: (id: string) => void;
  onNotify: (msg: string) => void;
  initialPresetId?: string | null;
}

const DEFAULT_DRAFT: Omit<CostPreset, 'id' | 'updatedAt'> = {
  name: '아이스 아메리카노',
  beanType: '생두 로스팅',
  basePricePerKg: 19000,
  roastLossPct: 16,
  doseG: 19,
  milkCost: 0,
  syrupOrIceCost: 90,
  cupPackagingCost: 220,
  sellingPrice: 4500,
  includeVat: true,
};

export function CostCalculator({
  presets,
  onSavePreset,
  onDeletePreset,
  onNotify,
  initialPresetId,
}: CostCalculatorProps) {
  const [draft, setDraft] = useState<Omit<CostPreset, 'id' | 'updatedAt'>>(DEFAULT_DRAFT);
  const metrics = computeCostMetrics(draft);

  const handleLoad = (preset: CostPreset) => {
    setDraft({
      name: preset.name,
      beanType: preset.beanType,
      basePricePerKg: preset.basePricePerKg,
      roastLossPct: preset.roastLossPct,
      doseG: preset.doseG,
      milkCost: preset.milkCost,
      syrupOrIceCost: preset.syrupOrIceCost,
      cupPackagingCost: preset.cupPackagingCost,
      sellingPrice: preset.sellingPrice,
      includeVat: preset.includeVat,
    });
    onNotify(`'${preset.name}' 원가 설정을 불러왔습니다.`);
  };

  useEffect(() => {
    const preset = presets.find((item) => item.id === initialPresetId);
    if (preset) handleLoad(preset);
  }, [initialPresetId]);

  const handleSave = () => {
    const trimmed = draft.name.trim() || '이름 없는 메뉴';
    const next: CostPreset = {
      ...draft,
      name: trimmed,
      id: makeId('cost'),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSavePreset(next);
    onNotify('원가 계산을 저장했습니다.');
  };

  return (
    <div className="space-y-8">
      {/* Compact editorial context strip */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-stretch bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl overflow-hidden">
        <div className="p-6 flex flex-col justify-center">
          <p className="text-xs text-[#71717A] mb-1.5">카페 운영 도구 · 원가 및 마진 시뮬레이션</p>
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#18181B] tracking-tight text-balance">
            로스팅 감량률까지 반영한 잔당 원가 계산기
          </h2>
          <p className="text-sm text-[#52525B] mt-2 leading-relaxed max-w-2xl">
            생두 단가와 감량률(14~18%)을 입력하면 실질 원두 원가를 자동 환산하고, 우유·컵 부자재와
            부가세(10%)를 제외한 마진과 권장 판매가 구간을 바로 계산합니다.
          </p>
        </div>
        <div className="relative bg-[#F4F4F2] min-h-[160px] lg:min-h-0">
          <img
            src={GUILD_IMAGES.beansMacro}
            alt="로스팅 원두와 생두 샘플"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Main 2-column workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Input form */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6E6E3]">
            <h3 className="text-base font-semibold text-[#18181B]">원가 입력 항목</h3>
            <div className="flex items-center gap-1 p-1 bg-[#F4F4F2] rounded-lg">
              {(['생두 로스팅', '원두 구매'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      beanType: type,
                      roastLossPct: type === '생두 로스팅' ? (prev.roastLossPct || 16) : 0,
                    }))
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    draft.beanType === type
                      ? 'bg-[#FFFFFF] text-[#18181B] shadow-xs'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="sm:col-span-2 block">
              <span className="block text-xs font-medium text-[#52525B] mb-1.5">메뉴명</span>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="예: 하우스 카페라떼"
                className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#52525B] mb-1.5">
                {draft.beanType === '생두 로스팅' ? '생두 단가 (원 / 1kg)' : '원두 단가 (원 / 1kg)'}
              </span>
              <input
                type="number"
                min={0}
                step={500}
                value={draft.basePricePerKg}
                onChange={(e) => setDraft({ ...draft, basePricePerKg: Number(e.target.value) || 0 })}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#52525B] mb-1.5">
                로스팅 감량률 (%)
              </span>
              <input
                type="number"
                min={0}
                max={40}
                step={0.5}
                disabled={draft.beanType === '원두 구매'}
                value={draft.beanType === '원두 구매' ? 0 : draft.roastLossPct}
                onChange={(e) => setDraft({ ...draft, roastLossPct: Number(e.target.value) || 0 })}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B] disabled:opacity-50"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#52525B] mb-1.5">잔당 원두 투입량 (g)</span>
              <input
                type="number"
                min={1}
                step={0.5}
                value={draft.doseG}
                onChange={(e) => setDraft({ ...draft, doseG: Number(e.target.value) || 0 })}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#52525B] mb-1.5">우유·대체유 (원)</span>
              <input
                type="number"
                min={0}
                step={10}
                value={draft.milkCost}
                onChange={(e) => setDraft({ ...draft, milkCost: Number(e.target.value) || 0 })}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#52525B] mb-1.5">얼음·시럽·파우더 (원)</span>
              <input
                type="number"
                min={0}
                step={10}
                value={draft.syrupOrIceCost}
                onChange={(e) => setDraft({ ...draft, syrupOrIceCost: Number(e.target.value) || 0 })}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#52525B] mb-1.5">컵·리드·홀더·빨대 (원)</span>
              <input
                type="number"
                min={0}
                step={10}
                value={draft.cupPackagingCost}
                onChange={(e) => setDraft({ ...draft, cupPackagingCost: Number(e.target.value) || 0 })}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#52525B] mb-1.5">현재 판매가 (원)</span>
              <input
                type="number"
                min={0}
                step={100}
                value={draft.sellingPrice}
                onChange={(e) => setDraft({ ...draft, sellingPrice: Number(e.target.value) || 0 })}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
              />
            </label>

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm text-[#52525B] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={draft.includeVat}
                  onChange={(e) => setDraft({ ...draft, includeVat: e.target.checked })}
                  className="w-4 h-4 accent-[#2D4A3E] rounded"
                />
                <span>판매가에 부가세(10%) 포함</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#E6E6E3]">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#2D4A3E] text-white rounded-lg hover:bg-[#233B31] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>이 계산 저장</span>
            </button>
            <button
              type="button"
              onClick={() => setDraft(DEFAULT_DRAFT)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F2] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>기본값</span>
            </button>
          </div>
        </div>

        {/* Right: Results breakdown */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-6 space-y-5">
            <div className="pb-4 border-b border-[#E6E6E3]">
              <p className="text-xs text-[#71717A] mb-1">잔당 총 원가</p>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono tabular-nums text-3xl font-semibold text-[#18181B]">
                  {formatKRW(metrics.totalCupCost)}
                </span>
                <span
                  className={`text-xs font-medium ${
                    metrics.costRatioPct <= 25
                      ? 'text-[#2D4A3E]'
                      : metrics.costRatioPct <= 32
                      ? 'text-[#B45309]'
                      : 'text-[#B91C1C]'
                  }`}
                >
                  원가율 {metrics.costRatioPct.toFixed(1)}%
                </span>
              </div>
            </div>

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#52525B]">로스팅 후 실질 원두 단가</dt>
                <dd className="font-mono tabular-nums text-[#18181B]">{formatKRW(metrics.roastedCostPerKg)} / kg</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#52525B]">잔당 원두 원가 ({draft.doseG}g)</dt>
                <dd className="font-mono tabular-nums text-[#18181B]">{formatKRW(metrics.beanCostPerCup)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#52525B]">부자재 합계 (우유·얼음·컵)</dt>
                <dd className="font-mono tabular-nums text-[#18181B]">{formatKRW(metrics.subMaterialsCost)}</dd>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-[#E6E6E3]">
                <dt className="text-[#52525B]">공급가액 (VAT 제외 판매가)</dt>
                <dd className="font-mono tabular-nums text-[#18181B]">{formatKRW(metrics.netSellingPrice)}</dd>
              </div>
              <div className="flex justify-between font-medium">
                <dt className="text-[#18181B]">잔당 매출총이익</dt>
                <dd className="font-mono tabular-nums text-[#2D4A3E]">
                  {formatKRW(metrics.grossMargin)} ({metrics.marginPct.toFixed(1)}%)
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-5">
            <h4 className="text-xs font-semibold text-[#18181B] mb-3">목표 원가율별 권장 판매가</h4>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E6E6E3] text-xs text-[#71717A]">
                  <th className="py-2 text-left font-medium">목표 원가율</th>
                  <th className="py-2 text-right font-medium">권장가</th>
                  <th className="py-2 text-right font-medium">잔당 이익</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE9] font-mono tabular-nums">
                {metrics.targetRatios.map((row) => (
                  <tr key={row.costPct} className="hover:bg-[#FAFAFA]">
                    <td className="py-2 text-left text-[#52525B]">{row.costPct}%</td>
                    <td className="py-2 text-right text-[#18181B] font-medium">
                      {formatKRW(row.recommendedPrice)}
                    </td>
                    <td className="py-2 text-right text-[#2D4A3E]">
                      {formatKRW(row.marginPerCup)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Saved presets */}
      <div className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-6">
        <h3 className="text-sm font-semibold text-[#18181B] mb-4">저장된 메뉴 원가 ({presets.length})</h3>
        {presets.length === 0 ? (
          <p className="text-sm text-[#71717A]">저장된 원가 계산이 없습니다.</p>
        ) : (
          <div className="divide-y divide-[#ECECE9]">
            {presets.map((preset) => {
              const m = computeCostMetrics(preset);
              return (
                <div
                  key={preset.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-4 hover:bg-[#FAFAFA] px-2 -mx-2 rounded-lg"
                >
                  <button
                    type="button"
                    onClick={() => handleLoad(preset)}
                    className="text-left flex-1 min-w-[200px] cursor-pointer"
                  >
                    <div className="text-sm font-medium text-[#18181B]">{preset.name}</div>
                    <div className="text-xs text-[#71717A] mt-0.5">
                      {preset.beanType} · {preset.doseG}g · {preset.updatedAt}
                    </div>
                  </button>
                  <div className="flex items-center gap-6 font-mono tabular-nums text-sm">
                    <span className="text-[#52525B]">원가 {formatKRW(m.totalCupCost)}</span>
                    <span className="text-[#18181B] font-medium">판매 {formatKRW(preset.sellingPrice)}</span>
                    <span className="text-[#2D4A3E] w-14 text-right">{m.costRatioPct.toFixed(1)}%</span>
                    <button
                      type="button"
                      onClick={() => onDeletePreset(preset.id)}
                      aria-label={`${preset.name} 삭제`}
                      className="p-1.5 text-[#71717A] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
