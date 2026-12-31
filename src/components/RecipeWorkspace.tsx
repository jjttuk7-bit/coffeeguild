import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Clock,
  Copy,
  Coffee,
  Eye,
  EyeOff,
  FlaskConical,
  Flame,
  Link2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Bookmark,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BrewMethod,
  CostPreset,
  ExtractionMode,
  ExtractionStep,
  GuildProfile,
  GuildRank,
  Recipe,
  RecipePreset,
  CuppingSession,
  RecipeSubTab,
  RoastLog,
  ReplicationLog,
  RoastLevel,
} from '../types/guild';
import {
  assessExtraction,
  calculateBrewRatio,
  calculateExtractionYield,
  encodeRecipeShareUrl,
  estimateWaterAbsorption,
  formatRatio,
  formatTimeMMSS,
  makeId,
} from '../lib/coffeeMath';
import { ExtractionChart } from './ExtractionChart';
import { WorkspaceStepBar } from './WorkspaceStepBar';
import { CostCalculator } from './CostCalculator';
import { RoastingLogView } from './RoastingLogView';
import { GUILD_IMAGES } from '../data/seedData';

const BREW_METHODS: BrewMethod[] = [
  'V60',
  '칼리타 웨이브',
  '에어로프레스',
  '에스프레소',
  '오리가미',
  '하리오 스위치',
  '클레버',
];

const ROAST_LEVELS: RoastLevel[] = [
  '라이트',
  '미디엄 라이트',
  '미디엄',
  '미디엄 다크',
  '다크',
];

interface RecipeWorkspaceProps {
  subTab: RecipeSubTab;
  onSubTabChange: (tab: RecipeSubTab) => void;
  recipes: Recipe[];
  cuppingSessions: CuppingSession[];
  profile: GuildProfile;
  currentRank: GuildRank;
  draftRecipe: Recipe;
  onDraftChange: (next: Recipe) => void;
  onSaveRecipe: (recipe: Recipe) => void;
  onToggleVisibility: (id: string) => void;
  onDeleteRecipe: (id: string) => void;
  onAddReplication: (recipeId: string, log: ReplicationLog) => void;
  selectedRecipeId: string | null;
  onSelectRecipeId: (id: string | null) => void;
  costPresets: CostPreset[];
  selectedCostPresetId: string | null;
  roastingLogs: RoastLog[];
  selectedRoastLogId: string | null;
  onRoastingLogsChange: (logs: RoastLog[]) => void;
  onSaveCostPreset: (preset: CostPreset) => void;
  onDeleteCostPreset: (id: string) => void;
  recipePresets: RecipePreset[];
  onSaveRecipePreset: (preset: RecipePreset) => void;
  onDeleteRecipePreset: (id: string) => void;
  onResetDraft: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

export function RecipeWorkspace({
  subTab,
  onSubTabChange,
  recipes,
  cuppingSessions,
  profile,
  currentRank,
  draftRecipe,
  onDraftChange,
  onSaveRecipe,
  onToggleVisibility,
  onDeleteRecipe,
  onAddReplication,
  selectedRecipeId,
  onSelectRecipeId,
  costPresets,
  selectedCostPresetId,
  roastingLogs,
  selectedRoastLogId,
  onRoastingLogsChange,
  onSaveCostPreset,
  onDeleteCostPreset,
  recipePresets,
  onSaveRecipePreset,
  onDeleteRecipePreset,
  onResetDraft,
  onNotify,
}: RecipeWorkspaceProps) {
  // Search & filters for explore tab
  const [searchQuery, setSearchQuery] = useState('');
  const [brewerFilter, setBrewerFilter] = useState<BrewMethod | '전체'>('전체');
  const [scopeFilter, setScopeFilter] = useState<'all_public' | 'mine' | 'verified'>('all_public');
  const [sortOrder, setSortOrder] = useState<'latest' | 'replications' | 'rating'>('latest');
  const [selectedRecipePresetId, setSelectedRecipePresetId] = useState('');
  const [selectedBeanName, setSelectedBeanName] = useState<string | null>(null);

  // Flavor tag input helper
  const [flavorInput, setFlavorInput] = useState(draftRecipe.flavorNotes.join(', '));

  useEffect(() => {
    setFlavorInput(draftRecipe.flavorNotes.join(', '));
  }, [draftRecipe.id]);

  // Built-in brew timer
  const [timerSec, setTimerSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (timerRunning) {
      timerRef.current = window.setInterval(() => {
        setTimerSec((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [timerRunning]);

  // Replication form state
  const [repGrinder, setRepGrinder] = useState(profile.roleTitle === '로스터' ? 'EK43' : '코만단테 C40');
  const [repGrindSetting, setRepGrindSetting] = useState('24 클릭');
  const [repTemp, setRepTemp] = useState(92);
  const [repTime, setRepTime] = useState(155);
  const [repTds, setRepTds] = useState<string>('');
  const [repRating, setRepRating] = useState(5);
  const [repComment, setRepComment] = useState('');
  const [repAdjust, setRepAdjust] = useState('');
  const [showAdvancedEntry, setShowAdvancedEntry] = useState(false);
  const [showReplicationAdvanced, setShowReplicationAdvanced] = useState(false);

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) || null,
    [recipes, selectedRecipeId]
  );

  const replicationSummary = useMemo(() => {
    if (!selectedRecipe || selectedRecipe.replications.length === 0) return null;
    const logs = selectedRecipe.replications;
    const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
    const avgRating = average(logs.map((log) => log.rating));
    const avgTemp = average(logs.map((log) => log.tempC));
    const avgTime = average(logs.map((log) => log.timeSec));
    const yields = logs.flatMap((log) => (typeof log.yieldPct === 'number' ? [log.yieldPct] : []));
    const avgYield = yields.length > 0 ? average(yields) : null;

    return {
      avgRating,
      avgTemp,
      avgTime,
      avgYield,
      tempDelta: avgTemp - selectedRecipe.waterTempC,
      timeDelta: avgTime - selectedRecipe.totalTimeSec,
      yieldDelta:
        avgYield !== null
          ? avgYield -
            (calculateExtractionYield(
              selectedRecipe.tds,
              selectedRecipe.beverageWeightG,
              selectedRecipe.doseG
            ) ?? avgYield)
          : null,
    };
  }, [selectedRecipe]);

  const selectedYield = selectedRecipe
    ? calculateExtractionYield(selectedRecipe.tds, selectedRecipe.beverageWeightG, selectedRecipe.doseG)
    : null;
  const selectedRating = selectedRecipe?.rating ?? null;
  const resultInterpretation = selectedRating && selectedRating >= 4
    ? '만족도가 높은 기록입니다. 다음 추출의 기준 레시피로 저장해 보세요.'
    : selectedYield !== null && selectedYield < 18
      ? '추출 수율이 낮은 편입니다. 분쇄도나 추출 시간을 한 번에 하나만 조정해 보세요.'
      : selectedYield !== null && selectedYield > 23
        ? '추출 수율이 높은 편입니다. 쓴맛이나 무거운 바디가 있었다면 추출을 조금 줄여 보세요.'
        : '현재 기록을 기준으로 변수 하나씩 바꿔보면 나만의 기준을 만들 수 있습니다.';
  const nextAction = selectedRating && selectedRating >= 4
    ? '이 설정을 기준 레시피로 저장하기'
    : selectedRecipe?.replications.length
      ? '재현 결과를 한 번 더 남겨 평균과 비교하기'
      : '이 레시피를 따라 해보고 결과 남기기';

  // Sync replication defaults when opening a recipe detail
  useEffect(() => {
    if (selectedRecipe) {
      setRepGrinder(selectedRecipe.grinder);
      setRepGrindSetting(selectedRecipe.grindSetting);
      setRepTemp(selectedRecipe.waterTempC);
      setRepTime(selectedRecipe.totalTimeSec);
      setRepTds(selectedRecipe.tds ? String(selectedRecipe.tds) : '');
    }
  }, [selectedRecipe?.id]);

  // Live calculations for current draft
  const draftRatio = calculateBrewRatio(draftRecipe.doseG, draftRecipe.waterG);
  const draftYield = calculateExtractionYield(
    draftRecipe.tds,
    draftRecipe.beverageWeightG,
    draftRecipe.doseG
  );
  const draftAssessment = assessExtraction(
    draftRecipe.extractionMode,
    draftRecipe.brewer,
    draftYield,
    draftRecipe.tds,
    draftRatio
  );

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matches = recipes.filter((r) => {
      if (scopeFilter === 'all_public' && !r.isPublic) return false;
      if (scopeFilter === 'mine' && !r.isMine) return false;
      if (scopeFilter === 'verified' && (!r.isPublic || !r.verified)) return false;
      if (brewerFilter !== '전체' && r.brewer !== brewerFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.beanName.toLowerCase().includes(q) ||
        r.roastery.toLowerCase().includes(q) ||
        r.origin.toLowerCase().includes(q) ||
        r.flavorNotes.some((n) => n.toLowerCase().includes(q))
      );
    });
    return [...matches].sort((a, b) => {
      if (sortOrder === 'replications') return b.replications.length - a.replications.length;
      if (sortOrder === 'rating') {
        const averageRating = (recipe: Recipe) =>
          recipe.replications.length === 0
            ? recipe.rating ?? 0
            : (recipe.replications.reduce((sum, log) => sum + log.rating, 0) + (recipe.rating ?? 0)) /
              (recipe.replications.length + (recipe.rating ? 1 : 0));
        return averageRating(b) - averageRating(a);
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [recipes, searchQuery, brewerFilter, scopeFilter, sortOrder]);

  const beanCards = useMemo(() => {
    const grouped = new Map<string, Recipe[]>();
    recipes.forEach((recipe) => {
      grouped.set(recipe.beanName, [...(grouped.get(recipe.beanName) || []), recipe]);
    });
    return Array.from(grouped, ([beanName, beanRecipes]) => {
      const first = beanRecipes[0];
      return {
        beanName,
        recipeId: first.id,
        roastery: first.roastery,
        origin: first.origin,
        process: first.process,
        roastLevel: first.roastLevel,
        flavorNotes: Array.from(new Set(beanRecipes.flatMap((recipe) => recipe.flavorNotes))),
        recipeCount: beanRecipes.length,
        publicCount: beanRecipes.filter((recipe) => recipe.isPublic).length,
        cuppingCount: cuppingSessions.filter((session) => {
          const sessionName = `${session.revealedName} ${session.title}`.toLowerCase();
          return sessionName.includes(beanName.toLowerCase()) || beanName.toLowerCase().includes(session.revealedName.toLowerCase());
        }).length,
        roastingCount: roastingLogs.filter((log) => log.beanName.toLowerCase() === beanName.toLowerCase()).length,
        costCount: costPresets.filter((preset) => preset.name.toLowerCase().includes(beanName.toLowerCase())).length,
      };
    });
  }, [recipes, cuppingSessions, roastingLogs, costPresets]);

  const selectedBean = beanCards.find((bean) => bean.beanName === selectedBeanName) ?? null;
  const selectedBeanRecipes = selectedBean ? recipes.filter((recipe) => recipe.beanName === selectedBean.beanName) : [];
  const selectedBeanSessions = selectedBean ? cuppingSessions.filter((session) => {
    const sessionName = `${session.revealedName} ${session.title}`.toLowerCase();
    return sessionName.includes(selectedBean.beanName.toLowerCase()) || selectedBean.beanName.toLowerCase().includes(session.revealedName.toLowerCase());
  }) : [];
  const selectedBeanRoasts = selectedBean ? roastingLogs.filter((log) => log.beanName.toLowerCase() === selectedBean.beanName.toLowerCase()) : [];

  const handleCopyShareLink = async (recipe: Recipe) => {
    const url = encodeRecipeShareUrl(recipe);
    try {
      await navigator.clipboard.writeText(url);
      onNotify('공유 링크를 복사했습니다. 링크로 열면 레시피 노트에 바로 불러옵니다.');
    } catch {
      onNotify('링크를 생성했습니다. 주소창에서 복사해 주세요.', 'info');
      window.location.hash = url.split('#')[1] || '';
    }
  };

  const handleLoadIntoTool = (recipe: Recipe, isClone = true) => {
    const cloned: Recipe = {
      ...recipe,
      id: isClone ? makeId('rec') : recipe.id,
      title: isClone ? `${recipe.title} (복제본)` : recipe.title,
      isMine: true,
      isPublic: isClone ? false : recipe.isPublic,
      verified: false,
      authorName: profile.nickname,
      authorRank: currentRank,
      replications: isClone ? [] : recipe.replications,
      steps: recipe.steps.map((s) => ({ ...s, id: makeId('st') })),
    };
    onDraftChange(cloned);
    setFlavorInput(cloned.flavorNotes.join(', '));
    onSelectRecipeId(null);
    onSubTabChange('tool');
    onNotify(isClone ? '내 레시피 노트로 복제했습니다.' : '레시피를 편집기로 불러왔습니다.');
  };

  const handleUseRecentSettings = () => {
    const recent = recipes
      .filter((recipe) => recipe.isMine)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];

    if (!recent) {
      onNotify('저장된 내 레시피가 아직 없습니다.', 'info');
      return;
    }

    const nextDraft: Recipe = {
      ...draftRecipe,
      beanName: recent.beanName,
      roastery: recent.roastery,
      origin: recent.origin,
      process: recent.process,
      roastLevel: recent.roastLevel,
      brewer: recent.brewer,
      grinder: recent.grinder,
      grindSetting: recent.grindSetting,
      waterTempC: recent.waterTempC,
      doseG: recent.doseG,
      waterG: recent.waterG,
      beverageWeightG: recent.beverageWeightG,
      totalTimeSec: recent.totalTimeSec,
      tds: recent.tds,
      extractionMode: recent.extractionMode,
      steps: recent.steps.map((step) => ({ ...step, id: makeId('st') })),
      flavorNotes: [...recent.flavorNotes],
      title: '',
      memo: '',
      rating: undefined,
      isPublic: false,
      verified: false,
      replications: [],
    };
    onDraftChange(nextDraft);
    setFlavorInput(nextDraft.flavorNotes.join(', '));
    onNotify('최근 세팅을 불러왔습니다. 결과만 입력해 저장해 보세요.');
  };

  const handleApplyRecipePreset = (presetId: string) => {
    const preset = recipePresets.find((item) => item.id === presetId);
    if (!preset) return;
    const nextDraft: Recipe = {
      ...draftRecipe,
      ...preset,
      id: draftRecipe.id,
      title: '',
      memo: '',
      rating: undefined,
      isPublic: false,
      verified: false,
      replications: [],
      steps: preset.steps.map((step) => ({ ...step, id: makeId('st') })),
    };
    onDraftChange(nextDraft);
    setFlavorInput(nextDraft.flavorNotes.join(', '));
    setSelectedRecipePresetId(presetId);
    onNotify(`'${preset.name}' 프리셋을 적용했습니다.`);
  };

  const handleSaveRecipePreset = () => {
    const name = window.prompt('프리셋 이름을 입력해 주세요.', `${draftRecipe.brewer} 기본 세팅`);
    if (!name?.trim()) return;
    const preset: RecipePreset = {
      id: makeId('preset'),
      name: name.trim(),
      beanName: draftRecipe.beanName,
      roastery: draftRecipe.roastery,
      origin: draftRecipe.origin,
      process: draftRecipe.process,
      roastLevel: draftRecipe.roastLevel,
      brewer: draftRecipe.brewer,
      grinder: draftRecipe.grinder,
      grindSetting: draftRecipe.grindSetting,
      waterTempC: draftRecipe.waterTempC,
      doseG: draftRecipe.doseG,
      waterG: draftRecipe.waterG,
      beverageWeightG: draftRecipe.beverageWeightG,
      totalTimeSec: draftRecipe.totalTimeSec,
      extractionMode: draftRecipe.extractionMode,
      tds: draftRecipe.tds,
      steps: draftRecipe.steps.map((step) => ({ ...step, id: makeId('st') })),
      flavorNotes: [...draftRecipe.flavorNotes],
    };
    onSaveRecipePreset(preset);
    setSelectedRecipePresetId(preset.id);
    onNotify('프리셋을 저장했습니다. 다음 기록부터 바로 적용할 수 있습니다.');
  };

  const handleStartFromBean = (recipeId: string) => {
    const source = recipes.find((recipe) => recipe.id === recipeId);
    if (!source) return;

    const nextDraft: Recipe = {
      ...draftRecipe,
      beanName: source.beanName,
      roastery: source.roastery,
      origin: source.origin,
      process: source.process,
      roastLevel: source.roastLevel,
      flavorNotes: [...source.flavorNotes],
      title: '',
      memo: '',
      rating: undefined,
      isPublic: false,
      verified: false,
      replications: [],
    };
    onDraftChange(nextDraft);
    setFlavorInput(nextDraft.flavorNotes.join(', '));
    onSubTabChange('tool');
    onNotify('원두 정보가 입력된 새 레시피 기록을 시작합니다.');
  };

  const handleStartBeanAction = (action: 'recipe' | 'cupping' | 'roasting' | 'cost') => {
    if (!selectedBean) return;
    if (action === 'recipe') {
      handleStartFromBean(selectedBean.recipeId);
      return;
    }
    if (action === 'cupping') {
      onSubTabChange('tool');
      onNotify(`${selectedBean.beanName}으로 커핑 기록을 시작할 준비를 하세요.`);
      return;
    }
    onSubTabChange(action);
    onNotify(`${selectedBean.beanName} 관련 ${action === 'roasting' ? '로스팅 로그' : '원가 계산'}를 시작합니다.`);
  };

  const handleSaveCurrentDraft = () => {
    if (!draftRecipe.beanName.trim()) {
      onNotify('원두명을 입력해 주세요.', 'info');
      return;
    }
    const parsedNotes = flavorInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const today = new Date().toISOString().slice(0, 10);
    const toSave: Recipe = {
      ...draftRecipe,
      title: draftRecipe.title.trim() || `${draftRecipe.beanName.trim()} ${draftRecipe.brewer}`,
      flavorNotes: parsedNotes,
      authorName: profile.nickname,
      authorRank: currentRank,
      isMine: true,
      updatedAt: today,
      createdAt: draftRecipe.createdAt || today,
    };
    onSaveRecipe(toSave);
    onNotify(
      toSave.isPublic
        ? '공개 레시피로 저장했습니다. 길드 레시피에서 확인할 수 있습니다.'
        : '비공개 개인 기록으로 저장했습니다.'
    );
  };

  const handleAddStep = () => {
    const last = draftRecipe.steps[draftRecipe.steps.length - 1];
    const nextStep: ExtractionStep = {
      id: makeId('st'),
      timeSec: last ? last.timeSec + 30 : 0,
      waterG: last ? last.waterG + 50 : Math.min(draftRecipe.waterG, 50),
      note: '',
    };
    onDraftChange({ ...draftRecipe, steps: [...draftRecipe.steps, nextStep] });
  };

  const handleUpdateStep = (id: string, patch: Partial<ExtractionStep>) => {
    onDraftChange({
      ...draftRecipe,
      steps: draftRecipe.steps.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const handleRemoveStep = (id: string) => {
    onDraftChange({
      ...draftRecipe,
      steps: draftRecipe.steps.filter((s) => s.id !== id),
    });
  };

  const handleSubmitReplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecipe || !repComment.trim()) return;
    const tdsNum = repTds.trim() ? Number(repTds) : undefined;
    const yieldNum =
      tdsNum && tdsNum > 0
        ? calculateExtractionYield(tdsNum, selectedRecipe.beverageWeightG, selectedRecipe.doseG) ?? undefined
        : undefined;
    const log: ReplicationLog = {
      id: makeId('rep'),
      authorName: profile.nickname,
      authorRank: currentRank,
      createdAt: new Date().toISOString().slice(0, 10),
      grinder: repGrinder.trim() || '기타 그라인더',
      grindSetting: repGrindSetting.trim() || '미입력',
      tempC: repTemp,
      timeSec: repTime,
      tds: tdsNum,
      yieldPct: yieldNum,
      rating: repRating,
      comment: repComment.trim(),
      adjustedNote: repAdjust.trim() || undefined,
    };
    onAddReplication(selectedRecipe.id, log);
    setRepComment('');
    setRepAdjust('');
    onNotify('따라 해본 결과를 기록했습니다.');
  };

  return (
    <div className="space-y-6">
      {/* Workspace sub-navigation strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E6E3] pb-4">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-4">
        <div className="flex items-center gap-1 overflow-x-auto p-1 bg-[#F4F4F2] rounded-lg">
          {[
            { id: 'tool' as const, label: '기록 시작' },
            { id: 'explore' as const, label: `공개 레시피 (${recipes.filter((r) => r.isPublic).length})` },
            { id: 'beans' as const, label: `원두 허브 (${beanCards.length})` },
            { id: 'roasting' as const, label: '로스팅 기록' },
            { id: 'cost' as const, label: '원가 계산' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSubTabChange(tab.id)}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === tab.id
                  ? 'bg-[#FFFFFF] text-[#18181B] shadow-xs'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <WorkspaceStepBar current={subTab === 'tool' ? 'input' : subTab === 'explore' || subTab === 'beans' ? 'result' : 'input'} />
        </div>

        <p className="text-xs text-[#71717A] hidden sm:block">
          도구에서 기록하고, 공개한 레시피만 길드와 나눕니다.
        </p>
      </div>

      {/* TAB 1: EXTRACTION RECIPE NOTE TOOL */}
      {subTab === 'tool' && (
        <div className="space-y-6">
          {/* Calm compact visual lead */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] items-stretch bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl overflow-hidden">
            <div className="p-6 flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs text-[#71717A] mb-1.5">추출 레시피 노트 · 혼자 써도 남는 작업 도구</p>
                <h1 className="font-serif text-2xl sm:text-[26px] font-semibold text-[#18181B] tracking-tight text-balance">
                  수율과 비율을 바로 계산하고, 검증된 세팅으로 남기세요
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#52525B]">
                <span>
                  내 기록{' '}
                  <strong className="font-mono tabular-nums text-[#18181B]">
                    {recipes.filter((r) => r.isMine).length}
                  </strong>
                  건
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  공개됨{' '}
                  <strong className="font-mono tabular-nums text-[#2D4A3E]">
                    {recipes.filter((r) => r.isMine && r.isPublic).length}
                  </strong>
                  건
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onSubTabChange('explore')}
                  className="text-[#2D4A3E] underline underline-offset-4 hover:text-[#233B31] cursor-pointer"
                >
                  길드 레시피에서 불러오기
                </button>
              </div>
            </div>
            <div className="relative bg-[#F4F4F2] min-h-[140px] lg:min-h-[164px]">
              <img
                src={GUILD_IMAGES.pouroverHero}
                alt="핸드드립 추출 작업대"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* 2-Column Calculator & Live Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Form */}
            <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-6 space-y-6">
              {/* Top control row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6E6E3]">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#18181B]">빠른 기록</span>
                  <button
                    type="button"
                    onClick={() => setShowAdvancedEntry((current) => !current)}
                    className="text-xs text-[#2D4A3E] underline underline-offset-4 cursor-pointer"
                  >
                    {showAdvancedEntry ? '상세 설정 닫기' : '상세 설정 열기'}
                  </button>
                  <button
                    type="button"
                    onClick={handleUseRecentSettings}
                    className="text-xs text-[#2D4A3E] underline underline-offset-4 cursor-pointer"
                  >
                    최근 세팅 불러오기
                  </button>
                  <div className="flex items-center gap-1.5">
                    <Bookmark size={13} className="text-[#71717A]" />
                    <select
                      value={selectedRecipePresetId}
                      onChange={(event) => handleApplyRecipePreset(event.target.value)}
                      className="max-w-[150px] rounded-md border border-[#E6E6E3] bg-white px-2 py-1 text-xs text-[#52525B] outline-none"
                      aria-label="저장된 레시피 프리셋"
                    >
                      <option value="">프리셋 적용</option>
                      {recipePresets.map((preset) => (
                        <option key={preset.id} value={preset.id}>{preset.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleSaveRecipePreset}
                      className="text-xs text-[#2D4A3E] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                    >
                      저장
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#F4F4F2] rounded-lg">
                  {(['tds', 'ratio'] as ExtractionMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onDraftChange({ ...draftRecipe, extractionMode: mode })}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        draftRecipe.extractionMode === mode
                          ? 'bg-[#FFFFFF] text-[#18181B] shadow-xs'
                          : 'text-[#52525B] hover:text-[#18181B]'
                      }`}
                    >
                      {mode === 'tds' ? 'TDS 정밀 모드' : '비율 전용 모드'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDraftChange({ ...draftRecipe, isPublic: !draftRecipe.isPublic })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      draftRecipe.isPublic
                        ? 'border-[#2D4A3E]/40 bg-[#2D4A3E]/8 text-[#2D4A3E]'
                        : 'border-[#E6E6E3] bg-[#FAFAFA] text-[#52525B]'
                    }`}
                  >
                    {draftRecipe.isPublic ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>공개 기록</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>나만 보기</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onResetDraft}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F2] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>초기화</span>
                  </button>
                </div>
              </div>

              {/* Bean & Title */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className={`sm:col-span-2 block ${showAdvancedEntry ? '' : 'hidden'}`}>
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">레시피 제목</span>
                  <input
                    type="text"
                    value={draftRecipe.title}
                    onChange={(e) => onDraftChange({ ...draftRecipe, title: e.target.value })}
                    placeholder="예: 아침 오픈용 예가체프 클린 3분할"
                    className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">원두명</span>
                  <input
                    type="text"
                    value={draftRecipe.beanName}
                    onChange={(e) => onDraftChange({ ...draftRecipe, beanName: e.target.value })}
                    placeholder="예: 에티오피아 예가체프 아리차"
                    className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  />
                </label>

                <label className={`block ${showAdvancedEntry ? '' : 'hidden'}`}>
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">로스터리 / 출처</span>
                  <input
                    type="text"
                    value={draftRecipe.roastery}
                    onChange={(e) => onDraftChange({ ...draftRecipe, roastery: e.target.value })}
                    placeholder="예: 연남 로스터스"
                    className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  />
                </label>

                <label className={`block ${showAdvancedEntry ? '' : 'hidden'}`}>
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">산지 · 가공</span>
                  <input
                    type="text"
                    value={`${draftRecipe.origin}${draftRecipe.process ? ` / ${draftRecipe.process}` : ''}`}
                    onChange={(e) => {
                      const [org, proc] = e.target.value.split('/').map((s) => s.trim());
                      onDraftChange({
                        ...draftRecipe,
                        origin: org || '',
                        process: proc || '',
                      });
                    }}
                    placeholder="예: 에티오피아 / 워시드"
                    className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  />
                </label>

                <label className={`block ${showAdvancedEntry ? '' : 'hidden'}`}>
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">배전도</span>
                  <select
                    value={draftRecipe.roastLevel}
                    onChange={(e) =>
                      onDraftChange({ ...draftRecipe, roastLevel: e.target.value as RoastLevel })
                    }
                    className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  >
                    {ROAST_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Equipment */}
              <div className="pt-4 border-t border-[#E6E6E3] grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">추출 도구</span>
                  <select
                    value={draftRecipe.brewer}
                    onChange={(e) => {
                      const nextBrewer = e.target.value as BrewMethod;
                      const isEsp = nextBrewer === '에스프레소';
                      onDraftChange({
                        ...draftRecipe,
                        brewer: nextBrewer,
                        doseG: isEsp ? 19 : 16,
                        waterG: isEsp ? 40 : 260,
                        beverageWeightG: isEsp ? 40 : 224,
                        totalTimeSec: isEsp ? 28 : 155,
                        tds: isEsp ? 9.5 : 1.4,
                      });
                    }}
                    className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  >
                    {BREW_METHODS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={`${showAdvancedEntry ? '' : 'hidden'} block`}>
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">그라인더</span>
                  <input
                    type="text"
                    value={draftRecipe.grinder}
                    onChange={(e) => onDraftChange({ ...draftRecipe, grinder: e.target.value })}
                    placeholder="예: 코만단테 C40"
                    className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  />
                </label>

                <label className={`${showAdvancedEntry ? '' : 'hidden'} block`}>
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">분쇄도</span>
                  <input
                    type="text"
                    value={draftRecipe.grindSetting}
                    onChange={(e) => onDraftChange({ ...draftRecipe, grindSetting: e.target.value })}
                    placeholder="예: 24 클릭"
                    className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  />
                </label>
              </div>

              {!showAdvancedEntry && (
                <div className="pt-4 border-t border-[#E6E6E3] space-y-3">
                  <label className="block">
                    <span className="block text-xs font-medium text-[#52525B] mb-1.5">결과 한 줄</span>
                    <textarea
                      rows={3}
                      value={draftRecipe.memo}
                      onChange={(e) => onDraftChange({ ...draftRecipe, memo: e.target.value })}
                      placeholder="예: 단맛이 좋고 식으면서 자스민 향이 선명해짐"
                      className="w-full px-3 py-2.5 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg resize-y"
                    />
                  </label>
                  <div>
                    <span className="block text-xs font-medium text-[#52525B] mb-1.5">오늘의 만족도</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          key={score}
                          type="button"
                          onClick={() => onDraftChange({ ...draftRecipe, rating: score })}
                          aria-label={`${score}점`}
                          className={`w-9 h-9 rounded-md text-sm font-semibold cursor-pointer ${
                            (draftRecipe.rating ?? 0) >= score
                              ? 'bg-[#2D4A3E] text-white'
                              : 'bg-[#F4F4F2] text-[#71717A] hover:bg-[#E6E6E3]'
                          }`}
                        >
                          {score}
                        </button>
                      ))}
                      <span className="text-xs text-[#71717A] ml-2">{draftRecipe.rating ? `${draftRecipe.rating}/5` : '선택 사항'}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Numeric Extraction Parameters */}
              <div className="pt-4 border-t border-[#E6E6E3] grid grid-cols-2 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">원두 투입량 (g)</span>
                  <input
                    type="number"
                    min={1}
                    step={0.5}
                    value={draftRecipe.doseG}
                    onChange={(e) => onDraftChange({ ...draftRecipe, doseG: Number(e.target.value) || 0 })}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">총 물량 (g)</span>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={draftRecipe.waterG}
                    onChange={(e) => {
                      const nextW = Number(e.target.value) || 0;
                      const estBev =
                        draftRecipe.brewer === '에스프레소'
                          ? nextW
                          : Math.max(0, Math.round(nextW - draftRecipe.doseG * 2.1));
                      onDraftChange({
                        ...draftRecipe,
                        waterG: nextW,
                        beverageWeightG: estBev,
                      });
                    }}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  />
                </label>

                <label className={`${showAdvancedEntry ? '' : 'hidden'} block`}>
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">추출액 무게 (g)</span>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={draftRecipe.beverageWeightG}
                    onChange={(e) =>
                      onDraftChange({ ...draftRecipe, beverageWeightG: Number(e.target.value) || 0 })
                    }
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  />
                </label>

                <label className={`${showAdvancedEntry ? '' : 'hidden'} block`}>
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">물 온도 (°C)</span>
                  <input
                    type="number"
                    min={70}
                    max={100}
                    step={0.5}
                    value={draftRecipe.waterTempC}
                    onChange={(e) =>
                      onDraftChange({ ...draftRecipe, waterTempC: Number(e.target.value) || 0 })
                    }
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">총 추출 시간 (초)</span>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={draftRecipe.totalTimeSec}
                    onChange={(e) =>
                      onDraftChange({ ...draftRecipe, totalTimeSec: Number(e.target.value) || 0 })
                    }
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  />
                </label>

                <label className={`${showAdvancedEntry ? '' : 'hidden'} block`}>
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">
                    TDS (%) {draftRecipe.extractionMode === 'ratio' ? '(선택)' : ''}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    step={0.01}
                    disabled={draftRecipe.extractionMode === 'ratio'}
                    value={draftRecipe.tds ?? ''}
                    onChange={(e) =>
                      onDraftChange({
                        ...draftRecipe,
                        tds: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    placeholder={draftRecipe.brewer === '에스프레소' ? '9.50' : '1.40'}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B] disabled:opacity-45"
                  />
                </label>
              </div>

              {/* Pour Steps */}
              <div className={`${showAdvancedEntry ? '' : 'hidden'} pt-4 border-t border-[#E6E6E3] space-y-3`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#18181B]">단계별 붓기 / 추출 타임라인</h3>
                  <button
                    type="button"
                    onClick={handleAddStep}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2D4A3E] hover:text-[#233B31] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>단계 추가</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {draftRecipe.steps.map((step, idx) => (
                    <div
                      key={step.id}
                      className="grid grid-cols-[28px_72px_72px_1fr_32px] gap-2 items-center"
                    >
                      <span className="text-xs font-mono tabular-nums text-[#71717A] text-center">
                        {idx + 1}
                      </span>
                      <input
                        type="number"
                        min={0}
                        aria-label="시작 시간(초)"
                        value={step.timeSec}
                        onChange={(e) =>
                          handleUpdateStep(step.id, { timeSec: Number(e.target.value) || 0 })
                        }
                        className="h-9 px-2 text-xs font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-md text-[#18181B]"
                        placeholder="초"
                      />
                      <input
                        type="number"
                        min={0}
                        aria-label="누적 물량(g)"
                        value={step.waterG}
                        onChange={(e) =>
                          handleUpdateStep(step.id, { waterG: Number(e.target.value) || 0 })
                        }
                        className="h-9 px-2 text-xs font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-md text-[#18181B]"
                        placeholder="g"
                      />
                      <input
                        type="text"
                        value={step.note}
                        onChange={(e) => handleUpdateStep(step.id, { note: e.target.value })}
                        placeholder="뜸 들이기, 스월링 등 메모"
                        className="h-9 px-2.5 text-xs bg-[#FAFAFA] border border-[#E6E6E3] rounded-md text-[#18181B]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveStep(step.id)}
                        aria-label="단계 삭제"
                        className="p-1 text-[#71717A] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="grid grid-cols-[28px_72px_72px_1fr_32px] gap-2 text-[11px] text-[#71717A]">
                    <span />
                    <span>시간(초)</span>
                    <span>누적(g)</span>
                    <span>동작 메모</span>
                    <span />
                  </div>
                </div>
              </div>

              {/* Notes & Memo */}
              <div className="pt-4 border-t border-[#E6E6E3] space-y-4">
                <label className="block">
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">
                    향미 노트 (쉼표로 구분)
                  </span>
                  <input
                    type="text"
                    value={flavorInput}
                    onChange={(e) => setFlavorInput(e.target.value)}
                    placeholder="예: 재스민, 베르가못, 백도"
                    className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-[#52525B] mb-1.5">테이스팅 및 보정 메모</span>
                  <textarea
                    rows={3}
                    value={draftRecipe.memo}
                    onChange={(e) => onDraftChange({ ...draftRecipe, memo: e.target.value })}
                    placeholder="물빠짐, 다음 추출에서 바꿀 변수 등을 짧게 기록해 두세요."
                    className="w-full px-3 py-2.5 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg text-[#18181B] resize-y"
                  />
                </label>
              </div>
            </div>

            {/* Right Live Calculation Column */}
            <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
              {/* Calculated Summary Card */}
              <div className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-6 space-y-5">
                <div className="grid grid-cols-2 gap-4 pb-4 border-b border-[#E6E6E3]">
                  <div>
                    <p className="text-xs text-[#71717A] mb-1">
                      {draftRecipe.extractionMode === 'tds' ? '추출 수율 (EY)' : '추출 비율'}
                    </p>
                    <p className="font-mono tabular-nums text-3xl font-semibold text-[#18181B]">
                      {draftRecipe.extractionMode === 'tds' && draftYield !== null
                        ? `${draftYield.toFixed(2)}%`
                        : formatRatio(draftRecipe.doseG, draftRecipe.waterG)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#71717A] mb-1">판단 구간</p>
                    <p
                      className={`text-base font-semibold ${
                        draftAssessment.tone === 'ideal'
                          ? 'text-[#2D4A3E]'
                          : draftAssessment.tone === 'low' || draftAssessment.tone === 'high'
                          ? 'text-[#B45309]'
                          : 'text-[#52525B]'
                      }`}
                    >
                      {draftAssessment.label}
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#52525B]">{draftAssessment.hint}</p>

                {/* Formula proof line */}
                {draftRecipe.extractionMode === 'tds' && (
                  <div className="bg-[#F4F4F2] rounded-lg px-3.5 py-2.5 text-[11px] font-mono tabular-nums text-[#52525B]">
                    EY = {draftRecipe.tds ?? 0}% × {draftRecipe.beverageWeightG}g ÷ {draftRecipe.doseG}g
                  </div>
                )}

                <ExtractionChart
                  mode={draftRecipe.extractionMode}
                  brewer={draftRecipe.brewer}
                  yieldPct={draftYield}
                  tds={draftRecipe.tds}
                  ratio={draftRatio}
                />

                {/* Key metadata table */}
                <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs pt-2 border-t border-[#E6E6E3]">
                  <div className="flex justify-between">
                    <dt className="text-[#71717A]">비율</dt>
                    <dd className="font-mono tabular-nums text-[#18181B]">
                      {formatRatio(draftRecipe.doseG, draftRecipe.waterG)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#71717A]">추출 시간</dt>
                    <dd className="font-mono tabular-nums text-[#18181B]">
                      {formatTimeMMSS(draftRecipe.totalTimeSec)}
                    </dd>
                  </div>
                  <div className="flex justify-between col-span-2">
                    <dt className="text-[#71717A]">원두 흡수량(추정)</dt>
                    <dd className="font-mono tabular-nums text-[#18181B]">
                      {estimateWaterAbsorption(
                        draftRecipe.doseG,
                        draftRecipe.waterG,
                        draftRecipe.beverageWeightG,
                        draftRecipe.brewer
                      )}
                    </dd>
                  </div>
                </dl>

                {/* Primary Actions */}
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleSaveCurrentDraft}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#2D4A3E] text-white rounded-lg hover:bg-[#233B31] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-4 h-4" />
                    <span>{draftRecipe.isPublic ? '공개로 저장' : '내 노트에 저장'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(draftRecipe)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border border-[#E6E6E3] text-[#18181B] hover:bg-[#F4F4F2] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Link2 className="w-4 h-4" />
                    <span>링크 공유</span>
                  </button>
                </div>
              </div>

              {/* Compact Brew Timer */}
              <div className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#52525B]" />
                  <div>
                    <p className="text-[11px] text-[#71717A]">추출 타이머</p>
                    <p className="font-mono tabular-nums text-xl font-semibold text-[#18181B]">
                      {formatTimeMMSS(timerSec)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((v) => !v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#18181B] text-white rounded-md hover:bg-[#27272A] cursor-pointer whitespace-nowrap"
                  >
                    {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{timerRunning ? '일시정지' : '시작'}</span>
                  </button>
                  {timerSec > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setTimerRunning(false);
                          onDraftChange({ ...draftRecipe, totalTimeSec: timerSec });
                          onNotify(`추출 시간 ${formatTimeMMSS(timerSec)}을 입력란에 반영했습니다.`);
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#2D4A3E] bg-[#F4F4F2] rounded-md hover:bg-[#E6E6E3] cursor-pointer whitespace-nowrap"
                      >
                        반영
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTimerRunning(false);
                          setTimerSec(0);
                        }}
                        className="px-2 py-1.5 text-xs text-[#71717A] hover:text-[#18181B] cursor-pointer"
                      >
                        0
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GUILD RECIPES EXPLORE */}
      {subTab === 'explore' && (
        <div className="space-y-6">
          {/* Search & filter controls */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="원두명, 로스터리, 향미 노트 검색"
                  className="w-full h-10 pl-9 pr-3 text-sm bg-[#FFFFFF] border border-[#E6E6E3] rounded-lg text-[#18181B]"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#F4F4F2] rounded-lg self-start sm:self-auto">
                {[
                  { id: 'all_public' as const, label: '전체 공개' },
                  { id: 'verified' as const, label: '검증 레시피' },
                  { id: 'mine' as const, label: '내 기록' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setScopeFilter(s.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      scopeFilter === s.id
                        ? 'bg-[#FFFFFF] text-[#18181B] shadow-xs'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['전체', ...BREW_METHODS] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setBrewerFilter(method)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    brewerFilter === method
                      ? 'bg-[#18181B] border-[#18181B] text-white'
                      : 'bg-[#FFFFFF] border-[#E6E6E3] text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {method}
                </button>
              ))}
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
                aria-label="레시피 정렬"
                className="ml-auto h-8 px-2.5 text-xs bg-[#FFFFFF] border border-[#E6E6E3] rounded-md text-[#52525B]"
              >
                <option value="latest">최신순</option>
                <option value="replications">따라 해본 순</option>
                <option value="rating">만족도순</option>
              </select>
            </div>
          </div>

          {/* Recipe Grid + Detail Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className={selectedRecipe ? 'lg:col-span-6 space-y-3' : 'lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-4'}>
              {filteredRecipes.length === 0 ? (
                <div className="col-span-full bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-10 text-center space-y-3">
                  <p className="text-sm text-[#52525B]">조건에 맞는 레시피가 없습니다.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setBrewerFilter('전체');
                      setScopeFilter('all_public');
                    }}
                    className="px-4 py-2 text-xs font-medium bg-[#18181B] text-white rounded-lg cursor-pointer"
                  >
                    필터 초기화
                  </button>
                </div>
              ) : (
                filteredRecipes.map((recipe) => {
                  const ey = calculateExtractionYield(recipe.tds, recipe.beverageWeightG, recipe.doseG);
                  const active = selectedRecipe?.id === recipe.id;
                  return (
                    <article
                      key={recipe.id}
                      onClick={() => onSelectRecipeId(recipe.id)}
                      className={`group bg-[#FFFFFF] border rounded-xl overflow-hidden transition-colors cursor-pointer ${
                        active ? 'border-[#2D4A3E]' : 'border-[#E6E6E3] hover:border-[#D4D4CF]'
                      }`}
                    >
                      {!selectedRecipe && recipe.imageUrl && (
                        <div className="h-36 bg-[#F4F4F2] overflow-hidden">
                          <img
                            src={recipe.imageUrl}
                            alt={recipe.beanName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                          />
                        </div>
                      )}
                      <div className="p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#71717A]">
                          <span>
                            {recipe.brewer} · {recipe.roastLevel}
                            {recipe.verified ? ' · 검증됨' : ''}
                            {!recipe.isPublic ? ' · 나만 보기' : ''}
                          </span>
                          <span className="font-mono tabular-nums">{recipe.updatedAt}</span>
                        </div>

                        <div>
                          <h3 className="text-base font-semibold text-[#18181B] leading-snug">
                            {recipe.beanName}
                          </h3>
                          <p className="text-sm text-[#52525B] mt-0.5">{recipe.title}</p>
                        </div>

                        <div className="grid grid-cols-3 gap-3 py-2.5 border-y border-[#ECECE9] text-xs font-mono tabular-nums">
                          <div>
                            <span className="block text-[#71717A] font-sans text-[11px]">비율</span>
                            <span className="text-[#18181B] font-medium">
                              {formatRatio(recipe.doseG, recipe.waterG)}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[#71717A] font-sans text-[11px]">온도 · 시간</span>
                            <span className="text-[#18181B] font-medium">
                              {recipe.waterTempC}° · {formatTimeMMSS(recipe.totalTimeSec)}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[#71717A] font-sans text-[11px]">
                              {ey !== null ? '수율 / TDS' : '모드'}
                            </span>
                            <span className="text-[#2D4A3E] font-medium">
                              {ey !== null && recipe.tds ? `${ey}% / ${recipe.tds}%` : '비율 전용'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs text-[#52525B]">
                          <span>
                            {recipe.authorName} ({recipe.authorRank}) · {recipe.roastery}
                          </span>
                          <span className="font-mono tabular-nums text-[#71717A]">
                            따라하기 {recipe.replications.length}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            {/* Selected Recipe Detail Panel */}
            {selectedRecipe && (
              <div className="lg:col-span-6 bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-6 space-y-6 lg:sticky lg:top-20">
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E6E6E3]">
                  <div className="space-y-1">
                    <p className="text-xs text-[#71717A]">
                      {selectedRecipe.roastery} · {selectedRecipe.origin} · {selectedRecipe.process}
                    </p>
                    <h2 className="font-serif text-xl font-semibold text-[#18181B]">
                      {selectedRecipe.beanName}
                    </h2>
                    <p className="text-sm text-[#52525B]">{selectedRecipe.title}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectRecipeId(null)}
                    aria-label="상세 닫기"
                    className="p-1.5 text-[#71717A] hover:text-[#18181B] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleLoadIntoTool(selectedRecipe, true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#2D4A3E] text-white rounded-lg hover:bg-[#233B31] cursor-pointer whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>내 노트로 복제</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(selectedRecipe)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#E6E6E3] text-[#18181B] hover:bg-[#F4F4F2] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>링크 공유</span>
                  </button>
                  {selectedRecipe.isMine && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onToggleVisibility(selectedRecipe.id);
                          onNotify(
                            selectedRecipe.isPublic
                              ? '비공개 개인 기록으로 전환했습니다.'
                              : '길드에 공개했습니다.'
                          );
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E6E6E3] text-[#52525B] hover:text-[#18181B] rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        {selectedRecipe.isPublic ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{selectedRecipe.isPublic ? '비공개 전환' : '공개하기'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteRecipe(selectedRecipe.id);
                          onSelectRecipeId(null);
                          onNotify('레시피를 삭제했습니다.', 'info');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-[#71717A] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>

                <section className="rounded-2xl bg-[#241B17] p-4 text-white sm:p-5" aria-label="추출 결과 요약">
                  <div className="flex items-start justify-between gap-4"><div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7A06E]">Brew result</p><h3 className="mt-1 font-serif text-xl font-semibold">이 기록은 어떤가요?</h3></div><span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/70">저장된 기준</span></div>
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4"><div className="rounded-xl bg-white/8 p-3"><p className="text-[11px] text-white/50">추출 수율</p><p className="mt-1 font-mono text-lg text-[#D7A06E]">{selectedYield !== null ? `${selectedYield.toFixed(2)}%` : `${calculateBrewRatio(selectedRecipe.doseG, selectedRecipe.waterG).toFixed(1)} 비율`}</p></div><div className="rounded-xl bg-white/8 p-3"><p className="text-[11px] text-white/50">만족도</p><p className="mt-1 font-mono text-lg text-[#D7A06E]">{selectedRating ? `${selectedRating}/5` : '미입력'}</p></div><div className="rounded-xl bg-white/8 p-3"><p className="text-[11px] text-white/50">추출 시간</p><p className="mt-1 font-mono text-lg text-[#D7A06E]">{formatTimeMMSS(selectedRecipe.totalTimeSec)}</p></div><div className="rounded-xl bg-white/8 p-3"><p className="text-[11px] text-white/50">TDS</p><p className="mt-1 font-mono text-lg text-[#D7A06E]">{selectedRecipe.tds ? `${selectedRecipe.tds}%` : '미입력'}</p></div></div>
                  <p className="mt-4 text-sm leading-relaxed text-white/70">{resultInterpretation}</p>
                  <button type="button" onClick={() => onNotify('아래의 따라 해봤어요 영역에서 다음 결과를 남겨 주세요.')} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#D7A06E] hover:text-[#E5B887]">{nextAction} <ArrowRight className="h-4 w-4" /></button>
                </section>

                {/* Specs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F4F4F2] rounded-lg p-3.5 text-xs">
                  <div>
                    <span className="text-[#71717A] block">장비</span>
                    <span className="text-[#18181B] font-medium">{selectedRecipe.brewer}</span>
                  </div>
                  <div>
                    <span className="text-[#71717A] block">그라인더 · 분쇄</span>
                    <span className="text-[#18181B] font-medium">
                      {selectedRecipe.grinder} ({selectedRecipe.grindSetting})
                    </span>
                  </div>
                  <div>
                    <span className="text-[#71717A] block">원두 / 물 / 추출액</span>
                    <span className="font-mono tabular-nums text-[#18181B] font-medium">
                      {selectedRecipe.doseG}g / {selectedRecipe.waterG}g / {selectedRecipe.beverageWeightG}g
                    </span>
                  </div>
                  <div>
                    <span className="text-[#71717A] block">온도 · 시간</span>
                    <span className="font-mono tabular-nums text-[#18181B] font-medium">
                      {selectedRecipe.waterTempC}°C · {formatTimeMMSS(selectedRecipe.totalTimeSec)}
                    </span>
                  </div>
                </div>

                {/* Chart */}
                <ExtractionChart
                  mode={selectedRecipe.extractionMode}
                  brewer={selectedRecipe.brewer}
                  yieldPct={calculateExtractionYield(
                    selectedRecipe.tds,
                    selectedRecipe.beverageWeightG,
                    selectedRecipe.doseG
                  )}
                  tds={selectedRecipe.tds}
                  ratio={calculateBrewRatio(selectedRecipe.doseG, selectedRecipe.waterG)}
                />

                {/* Pour schedule */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-[#18181B]">추출 단계</h4>
                  <ol className="divide-y divide-[#ECECE9] border-t border-b border-[#ECECE9] text-sm">
                    {selectedRecipe.steps.map((s) => (
                      <li key={s.id} className="py-2 flex items-center gap-4">
                        <span className="font-mono tabular-nums text-xs text-[#71717A] w-12 shrink-0">
                          {formatTimeMMSS(s.timeSec)}
                        </span>
                        <span className="font-mono tabular-nums text-xs font-medium text-[#18181B] w-12 shrink-0">
                          {s.waterG}g
                        </span>
                        <span className="text-xs text-[#52525B]">{s.note}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {selectedRecipe.memo && (
                  <p className="text-sm text-[#52525B] leading-relaxed">
                    {selectedRecipe.memo}
                  </p>
                )}

                {selectedRecipe.flavorNotes.length > 0 && (
                  <p className="text-xs text-[#71717A]">
                    향미 노트: <span className="text-[#18181B]">{selectedRecipe.flavorNotes.join(' · ')}</span>
                  </p>
                )}

                {/* Replications ("따라 해봤어요") */}
                <div className="pt-4 border-t border-[#E6E6E3] space-y-4">
                  <h4 className="text-sm font-semibold text-[#18181B]">
                    따라 해봤어요 ({selectedRecipe.replications.length})
                  </h4>

                  {replicationSummary && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" aria-label="복제 결과 요약">
                      {[
                        ['평균 만족도', `${replicationSummary.avgRating.toFixed(1)}/5`],
                        ['평균 온도', `${replicationSummary.avgTemp.toFixed(1)}°C`],
                        ['평균 시간', formatTimeMMSS(Math.round(replicationSummary.avgTime))],
                        [
                          '평균 수율',
                          replicationSummary.avgYield !== null
                            ? `${replicationSummary.avgYield.toFixed(2)}%`
                            : 'TDS 미입력',
                        ],
                      ].map(([label, value]) => (
                        <div key={label} className="rounded-lg bg-[#F4F4F2] px-3 py-2">
                          <p className="text-[11px] text-[#71717A]">{label}</p>
                          <p className="mt-0.5 font-mono tabular-nums text-sm font-semibold text-[#18181B]">{value}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {replicationSummary && (
                    <p className="text-xs text-[#71717A]">
                      원본 대비 평균 변화 · 온도 {replicationSummary.tempDelta >= 0 ? '+' : ''}
                      {replicationSummary.tempDelta.toFixed(1)}°C · 시간 {replicationSummary.timeDelta >= 0 ? '+' : ''}
                      {Math.round(replicationSummary.timeDelta)}초
                      {replicationSummary.yieldDelta !== null && (
                        <>
                          {' '}
                          · 수율 {replicationSummary.yieldDelta >= 0 ? '+' : ''}
                          {replicationSummary.yieldDelta.toFixed(2)}%p
                        </>
                      )}
                    </p>
                  )}

                  <div className="space-y-3">
                    {selectedRecipe.replications.length === 0 ? (
                      <p className="text-xs text-[#71717A]">
                        아직 따라 해본 기록이 없습니다. 첫 결과를 덧붙여 주세요.
                      </p>
                    ) : (
                      selectedRecipe.replications.map((log) => (
                        <div key={log.id} className="bg-[#FAFAFA] rounded-lg p-3.5 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between text-[#71717A]">
                            <span className="font-medium text-[#18181B]">
                              {log.authorName} ({log.authorRank}) · 만족도 {log.rating}/5
                            </span>
                            <span className="font-mono tabular-nums">{log.createdAt}</span>
                          </div>
                          <p className="font-mono tabular-nums text-[#52525B]">
                            {log.grinder} {log.grindSetting} · {log.tempC}°C · {formatTimeMMSS(log.timeSec)}
                            {log.tds ? ` · TDS ${log.tds}%` : ''}
                            {log.yieldPct ? ` (EY ${log.yieldPct}%)` : ''}
                          </p>
                          <p className="text-[#18181B] leading-relaxed">{log.comment}</p>
                          {log.adjustedNote && (
                            <p className="text-[#2D4A3E]">조정 변수: {log.adjustedNote}</p>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Add replication form */}
                  <form onSubmit={handleSubmitReplication} className="space-y-3 pt-3 border-t border-[#ECECE9]">
                    <div className="flex items-center justify-between gap-3"><p className="text-xs font-medium text-[#18181B]">내 결과 덧붙이기</p><button type="button" onClick={() => setShowReplicationAdvanced((current) => !current)} className="text-xs text-[#2D4A3E] underline underline-offset-4">{showReplicationAdvanced ? '상세 정보 닫기' : '상세 정보 추가'}</button></div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <label className="text-[11px] text-[#71717A]">만족도<select value={repRating} onChange={(e) => setRepRating(Number(e.target.value))} className="mt-1 h-9 w-full px-2 text-xs bg-[#FAFAFA] border border-[#E6E6E3] rounded-md">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}/5</option>)}</select></label>
                      <label className="text-[11px] text-[#71717A]">추출 시간(초)<input type="number" value={repTime} onChange={(e) => setRepTime(Number(e.target.value) || 0)} className="mt-1 h-9 w-full px-2.5 text-xs font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-md" /></label>
                      <label className="text-[11px] text-[#71717A]">물 온도(°C)<input type="number" value={repTemp} onChange={(e) => setRepTemp(Number(e.target.value) || 0)} className="mt-1 h-9 w-full px-2.5 text-xs font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-md" /></label>
                    </div>
                    {showReplicationAdvanced && <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <input type="text" value={repGrinder} onChange={(e) => setRepGrinder(e.target.value)} placeholder="그라인더" className="h-9 px-2.5 text-xs bg-[#FAFAFA] border border-[#E6E6E3] rounded-md" />
                      <input type="text" value={repGrindSetting} onChange={(e) => setRepGrindSetting(e.target.value)} placeholder="분쇄도" className="h-9 px-2.5 text-xs bg-[#FAFAFA] border border-[#E6E6E3] rounded-md" />
                      <input type="text" value={repTds} onChange={(e) => setRepTds(e.target.value)} placeholder="TDS (선택)" className="h-9 px-2.5 text-xs font-mono tabular-nums bg-[#FAFAFA] border border-[#E6E6E3] rounded-md" />
                      <input type="text" value={repAdjust} onChange={(e) => setRepAdjust(e.target.value)} placeholder="바꾼 변수 (선택)" className="h-9 px-2.5 text-xs bg-[#FAFAFA] border border-[#E6E6E3] rounded-md sm:col-span-2" />
                    </div>}
                    <textarea
                      rows={2}
                      required
                      value={repComment}
                      onChange={(e) => setRepComment(e.target.value)}
                      placeholder="맛의 변화나 재현 후기를 남겨 주세요."
                      className="w-full px-3 py-2 text-xs bg-[#FAFAFA] border border-[#E6E6E3] rounded-md resize-none"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-medium bg-[#18181B] text-white rounded-lg hover:bg-[#27272A] cursor-pointer"
                    >
                      결과 남기기
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'beans' && (
        <div className="space-y-6">
          <div className="border-b border-[#E6E6E3] pb-5">
            <p className="text-xs text-[#71717A] mb-1.5">원두 카드 · 레시피와 커핑의 중심 정보</p>
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#18181B]">한 번 기록한 원두를 다시 꺼내 쓰세요</h1>
            <p className="text-sm text-[#52525B] mt-2">현재 레시피에 기록된 원두를 자동으로 묶어 산지·가공·향미와 연결된 레시피 수를 보여줍니다.</p>
          </div>
          {beanCards.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-10 text-center text-sm text-[#71717A]">
              레시피를 저장하면 원두 카드가 만들어집니다.
            </div>
          ) : (
            <div className="space-y-4">
              {selectedBean && (
                <section className="rounded-2xl bg-[#241B17] p-5 text-white shadow-[0_12px_30px_rgba(36,27,23,0.16)] sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7A06E]">Bean workspace</p><h2 className="mt-2 font-serif text-2xl font-semibold">{selectedBean.beanName}</h2><p className="mt-2 text-sm text-white/60">{selectedBean.roastery} · {selectedBean.origin} · {selectedBean.process} · {selectedBean.roastLevel}</p></div>
                    <button type="button" onClick={() => setSelectedBeanName(null)} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/70 hover:border-white/40 hover:text-white">목록으로</button>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4"><div className="rounded-xl bg-white/8 p-3"><p className="text-[11px] text-white/50">레시피</p><p className="mt-1 font-mono text-xl text-[#D7A06E]">{selectedBeanRecipes.length}</p></div><div className="rounded-xl bg-white/8 p-3"><p className="text-[11px] text-white/50">커핑</p><p className="mt-1 font-mono text-xl text-[#D7A06E]">{selectedBeanSessions.length}</p></div><div className="rounded-xl bg-white/8 p-3"><p className="text-[11px] text-white/50">로스팅</p><p className="mt-1 font-mono text-xl text-[#D7A06E]">{selectedBeanRoasts.length}</p></div><div className="rounded-xl bg-white/8 p-3"><p className="text-[11px] text-white/50">원가 메뉴</p><p className="mt-1 font-mono text-xl text-[#D7A06E]">{selectedBean.costCount}</p></div></div>
                  <div className="mt-5 flex flex-wrap gap-2"><button type="button" onClick={() => handleStartBeanAction('recipe')} className="inline-flex items-center gap-2 rounded-full bg-[#D7A06E] px-4 py-2 text-sm font-semibold text-[#241B17] hover:bg-[#E5B887]"><Coffee className="h-4 w-4" />레시피 만들기</button><button type="button" onClick={() => handleStartBeanAction('cupping')} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-white hover:border-[#D7A06E] hover:text-[#D7A06E]"><FlaskConical className="h-4 w-4" />커핑 시작</button><button type="button" onClick={() => handleStartBeanAction('roasting')} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-white hover:border-[#D7A06E] hover:text-[#D7A06E]"><Flame className="h-4 w-4" />로스팅 기록</button><button type="button" onClick={() => handleStartBeanAction('cost')} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-white hover:border-[#D7A06E] hover:text-[#D7A06E]"><Calculator className="h-4 w-4" />원가 계산</button></div>
                  <div className="mt-5 border-t border-white/10 pt-4"><p className="text-xs font-semibold text-white/70">최근 연결 기록</p><div className="mt-2 space-y-1.5">{selectedBeanRecipes.slice(0, 3).map((recipe) => <button key={recipe.id} type="button" onClick={() => { onSelectRecipeId(recipe.id); onSubTabChange('explore'); }} className="flex w-full items-center justify-between rounded-lg bg-white/6 px-3 py-2 text-left text-sm hover:bg-white/10"><span>{recipe.title || recipe.beanName}</span><ArrowRight className="h-4 w-4 text-[#D7A06E]" /></button>)}{selectedBeanRecipes.length === 0 && <p className="text-xs text-white/45">아직 연결된 레시피가 없습니다.</p>}</div></div>
                </section>
              )}
              {!selectedBean && <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {beanCards.map((bean) => (
                <article key={bean.beanName} className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-5 space-y-4">
                  <div>
                    <p className="text-xs text-[#71717A]">{bean.roastery} · {bean.origin}</p>
                    <h2 className="font-serif text-xl font-semibold text-[#18181B] mt-1">{bean.beanName}</h2>
                    <p className="text-xs text-[#52525B] mt-1">{bean.process} · {bean.roastLevel}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {bean.flavorNotes.length > 0 ? bean.flavorNotes.map((note) => (
                      <span key={note} className="px-2 py-1 rounded-full bg-[#F4F4F2] text-xs text-[#52525B]">{note}</span>
                    )) : <span className="text-xs text-[#71717A]">향미 노트 없음</span>}
                  </div>
                  <div className="flex items-center justify-between border-t border-[#ECECE9] pt-3 text-xs text-[#71717A]">
                    <span>연결 레시피 {bean.recipeCount}개</span>
                    <span>공개 {bean.publicCount}개 · 커핑 {bean.cuppingCount}회 · 로스팅 {bean.roastingCount}회</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBeanName(bean.beanName)}
                    className="w-full rounded-lg bg-[#2D4A3E] px-3 py-2.5 text-sm font-medium text-white hover:bg-[#223A31] transition-colors cursor-pointer"
                  >
                    원두 허브 열기
                  </button>
                </article>
              ))}
              </div>}
            </div>
          )}
        </div>
      )}

      {subTab === 'roasting' && <RoastingLogView logs={roastingLogs} onLogsChange={onRoastingLogsChange} initialLogId={selectedRoastLogId} />}

      {/* TAB 3: COST CALCULATOR */}
      {subTab === 'cost' && (
        <CostCalculator
          presets={costPresets}
          onSavePreset={onSaveCostPreset}
          onDeletePreset={onDeleteCostPreset}
          onNotify={onNotify}
          initialPresetId={selectedCostPresetId}
        />
      )}
    </div>
  );
}
