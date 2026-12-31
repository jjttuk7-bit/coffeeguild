import {
  BrewMethod,
  CostPreset,
  CuppingScoreSet,
  ExtractionMode,
  GuildRank,
  Recipe,
} from '../types/guild';

export function calculateExtractionYield(
  tds: number | undefined,
  beverageWeightG: number,
  doseG: number
): number | null {
  if (!tds || tds <= 0 || beverageWeightG <= 0 || doseG <= 0) {
    return null;
  }
  return Number(((tds * beverageWeightG) / doseG).toFixed(2));
}

export function calculateBrewRatio(doseG: number, waterG: number): number {
  if (doseG <= 0 || waterG <= 0) return 0;
  return Number((waterG / doseG).toFixed(2));
}

export function formatRatio(doseG: number, waterG: number): string {
  const ratio = calculateBrewRatio(doseG, waterG);
  if (!ratio) return '1 : —';
  return `1 : ${ratio.toFixed(1)}`;
}

export function formatTimeMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function estimateWaterAbsorption(doseG: number, waterG: number, beverageWeightG: number, brewer: BrewMethod): string {
  if (brewer === '에스프레소') {
    return '압력 추출 (별도 입력)';
  }
  if (doseG <= 0 || waterG <= 0) return '—';
  const absorbed = Math.max(0, waterG - beverageWeightG);
  const factor = absorbed / doseG;
  return `${absorbed.toFixed(0)}g (${factor.toFixed(1)}배)`;
}

export interface ExtractionAssessment {
  label: string;
  tone: 'ideal' | 'low' | 'high' | 'neutral';
  hint: string;
}

export function assessExtraction(
  mode: ExtractionMode,
  brewer: BrewMethod,
  yieldPct: number | null,
  tds: number | undefined,
  ratio: number
): ExtractionAssessment {
  const isEspresso = brewer === '에스프레소';

  if (mode === 'tds' && yieldPct !== null && tds && tds > 0) {
    if (isEspresso) {
      if (yieldPct < 18) {
        return {
          label: '저추출',
          tone: 'low',
          hint: '신맛이 날카롭거나 여운이 짧을 수 있습니다. 분쇄를 조금 곱게 조정하거나 추출 비율을 늘려 보세요.',
        };
      }
      if (yieldPct > 22.5) {
        return {
          label: '과다 추출',
          tone: 'high',
          hint: '떫은맛·쓴맛이 두드러질 수 있습니다. 분쇄를 굵게 조정하거나 추출 시간을 줄여 보세요.',
        };
      }
      if (tds >= 8 && tds <= 12) {
        return {
          label: '이상 구간',
          tone: 'ideal',
          hint: '에스프레소 기준 균형 잡힌 수율(18~22.5%)과 농도(8~12%) 범위입니다.',
        };
      }
      return {
        label: '수율 적정',
        tone: 'neutral',
        hint: '수율은 안정적이나 농도(TDS)가 표준 에스프레소 범위와 차이가 있습니다.',
      };
    }

    if (yieldPct < 18) {
      return {
        label: '저추출',
        tone: 'low',
        hint: '짠맛·뾰족한 산미가 남을 수 있습니다. 분쇄를 곱게 하거나 물 온도·교반을 올려 보세요.',
      };
    }
    if (yieldPct > 22) {
      return {
        label: '과다 추출',
        tone: 'high',
        hint: '드라이함·쓴맛이 올라올 수 있습니다. 분쇄를 굵게 하거나 총 추출 시간을 단축해 보세요.',
      };
    }
    if (tds >= 1.15 && tds <= 1.55) {
      return {
        label: '이상 구간',
        tone: 'ideal',
        hint: '필터 커피 기준 균형 수율(18~22%)과 음용 농도(1.15~1.55%) 구간입니다.',
      };
    }
    if (tds < 1.15) {
      return {
        label: '연한 농도',
        tone: 'neutral',
        hint: '수율은 좋지만 바디감이 가볍습니다. 원두 투입량을 조금 늘려 보세요.',
      };
    }
    return {
      label: '진한 농도',
      tone: 'neutral',
      hint: '수율은 좋지만 농도가 진합니다. 가수(바이패스) 또는 비율 확장을 검토해 보세요.',
    };
  }

  // Ratio-only mode (no refractometer)
  if (isEspresso) {
    if (ratio < 1.7) {
      return { label: '리스트레토 성향', tone: 'neutral', hint: '질감이 묵직하고 단맛이 집중됩니다. 라이트 로스트는 저추출에 주의하세요.' };
    }
    if (ratio <= 2.3) {
      return { label: '표준 비율', tone: 'ideal', hint: '에스프레소 기본 비율(1:1.7~1:2.3)입니다. 맛의 밸런스 기준으로 삼기 좋습니다.' };
    }
    return { label: '룽고 성향', tone: 'neutral', hint: '라이트 로스트의 산미·단맛을 넓게 열 때 유리한 비율입니다.' };
  }

  if (ratio < 14) {
    return { label: '진한 비율', tone: 'neutral', hint: '아이스 드립이나 에어로프레스 바이패스에 적합한 진한 비율입니다.' };
  }
  if (ratio <= 17.5) {
    return { label: '표준 비율', tone: 'ideal', hint: 'TDS 측정기 없이도 안정적으로 재현 가능한 필터 표준 비율(1:14~1:17.5)입니다.' };
  }
  return { label: '연한 비율', tone: 'low', hint: '차처럼 맑은 향미를 노릴 때 좋지만 과다 추출·워터리함을 함께 확인하세요.' };
}

export function computeCuppingTotal(scores: CuppingScoreSet): number {
  const sum =
    scores.fragranceAroma +
    scores.flavor +
    scores.aftertaste +
    scores.acidity +
    scores.body +
    scores.balance +
    scores.uniformity +
    scores.cleanCup +
    scores.sweetness +
    scores.overall;
  return Number(sum.toFixed(2));
}

export function computeStdDev(values: number[]): number {
  if (values.length <= 1) return 0;
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  return Number(Math.sqrt(variance).toFixed(2));
}

export function computeGuildRank(
  publicRecordsCount: number,
  acceptedAnswersCount: number,
  masterRecommended: boolean
): {
  rank: GuildRank;
  publicRecordsCount: number;
  acceptedAnswersCount: number;
  nextRankLabel: string | null;
  progressRecordsPct: number;
  progressAnswersPct: number;
} {
  const qualifiesArtisan = publicRecordsCount >= 10 && acceptedAnswersCount >= 1;
  let rank: GuildRank = '견습';
  if (qualifiesArtisan && masterRecommended) {
    rank = '마스터';
  } else if (qualifiesArtisan) {
    rank = '직인';
  }

  return {
    rank,
    publicRecordsCount,
    acceptedAnswersCount,
    nextRankLabel: rank === '견습' ? '직인' : rank === '직인' ? '마스터' : null,
    progressRecordsPct: Math.min(100, Math.round((publicRecordsCount / 10) * 100)),
    progressAnswersPct: Math.min(100, Math.round((acceptedAnswersCount / 1) * 100)),
  };
}

export function computeCostMetrics(input: Omit<CostPreset, 'id' | 'name' | 'updatedAt'>) {
  const lossFactor =
    input.beanType === '생두 로스팅'
      ? Math.max(0.5, 1 - Math.min(45, Math.max(0, input.roastLossPct)) / 100)
      : 1;
  const roastedCostPerKg = Math.round(input.basePricePerKg / lossFactor);
  const beanCostPerCup = Math.round((roastedCostPerKg / 1000) * input.doseG);
  const subMaterialsCost = Math.round(input.milkCost + input.syrupOrIceCost + input.cupPackagingCost);
  const totalCupCost = beanCostPerCup + subMaterialsCost;
  const netSellingPrice = input.includeVat ? Math.round(input.sellingPrice / 1.1) : input.sellingPrice;
  const grossMargin = netSellingPrice - totalCupCost;
  const costRatioPct = netSellingPrice > 0 ? Number(((totalCupCost / netSellingPrice) * 100).toFixed(1)) : 0;
  const marginPct = netSellingPrice > 0 ? Number(((grossMargin / netSellingPrice) * 100).toFixed(1)) : 0;

  const targetRatios = [20, 25, 30, 35].map((pct) => {
    const netTarget = totalCupCost / (pct / 100);
    const displayPrice = input.includeVat ? Math.ceil((netTarget * 1.1) / 100) * 100 : Math.ceil(netTarget / 100) * 100;
    return {
      costPct: pct,
      recommendedPrice: displayPrice,
      marginPerCup: (input.includeVat ? Math.round(displayPrice / 1.1) : displayPrice) - totalCupCost,
    };
  });

  return {
    roastedCostPerKg,
    beanCostPerCup,
    subMaterialsCost,
    totalCupCost,
    netSellingPrice,
    grossMargin,
    costRatioPct,
    marginPct,
    targetRatios,
  };
}

export function formatKRW(amount: number): string {
  return `${Math.round(amount).toLocaleString('ko-KR')}원`;
}

export function encodeRecipeShareUrl(recipe: Recipe): string {
  const minimal = {
    title: recipe.title,
    beanName: recipe.beanName,
    roastery: recipe.roastery,
    origin: recipe.origin,
    process: recipe.process,
    roastLevel: recipe.roastLevel,
    brewer: recipe.brewer,
    grinder: recipe.grinder,
    grindSetting: recipe.grindSetting,
    waterTempC: recipe.waterTempC,
    doseG: recipe.doseG,
    waterG: recipe.waterG,
    beverageWeightG: recipe.beverageWeightG,
    totalTimeSec: recipe.totalTimeSec,
    extractionMode: recipe.extractionMode,
    tds: recipe.tds,
    steps: recipe.steps,
    flavorNotes: recipe.flavorNotes,
    memo: recipe.memo,
  };
  const json = JSON.stringify(minimal);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const base = window.location.origin + window.location.pathname;
  return `${base}#recipe=${encoded}`;
}

export function decodeRecipeFromHash(): Partial<Recipe> | null {
  try {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith('#recipe=')) return null;
    const raw = hash.slice('#recipe='.length).replace(/-/g, '+').replace(/_/g, '/');
    const pad = raw.length % 4 === 0 ? '' : '='.repeat(4 - (raw.length % 4));
    const binary = atob(raw + pad);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<Recipe>;
    if (!parsed || typeof parsed !== 'object' || !parsed.beanName) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
