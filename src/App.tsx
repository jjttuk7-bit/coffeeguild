import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CostPreset,
  CuppingEntry,
  CuppingSession,
  GuildProfile,
  NavSection,
  QuestionAnswer,
  QuestionPost,
  Recipe,
  RecipePreset,
  RecipeSubTab,
  RoastLog,
  ReplicationLog,
  WikiArticle,
  WikiEditProposal,
} from './types/guild';
import {
  INITIAL_COST_PRESETS,
  INITIAL_CUPPING_SESSIONS,
  INITIAL_PROFILE,
  INITIAL_QUESTIONS,
  INITIAL_RECIPES,
  INITIAL_WIKI_ARTICLES,
} from './data/seedData';
import { computeGuildRank, decodeRecipeFromHash, makeId } from './lib/coffeeMath';
import { RecipeWorkspace } from './components/RecipeWorkspace';
import { CuppingRoomView } from './components/CuppingRoomView';
import { QuestionsView } from './components/QuestionsView';
import { KnowledgeWikiView } from './components/KnowledgeWikiView';
import { GuildProfileDrawer } from './components/GuildProfileDrawer';
import { Toast } from './components/Toast';
import { DashboardView } from './components/DashboardView';
import { ShopWorkspaceView } from './components/ShopWorkspaceView';

const STORAGE_KEYS = {
  profile: 'coffee_guild_profile_v1',
  recipes: 'coffee_guild_recipes_v1',
  cupping: 'coffee_guild_cupping_v1',
  questions: 'coffee_guild_questions_v1',
  wiki: 'coffee_guild_wiki_v1',
  cost: 'coffee_guild_cost_v1',
  recipePresets: 'coffee_guild_recipe_presets_v1',
  roastingLogs: 'coffee_guild_roasting_logs_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function createFreshDraft(profile: GuildProfile): Recipe {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: makeId('rec'),
    title: '',
    beanName: '에티오피아 예가체프 아리차 G1',
    roastery: '연남 로스터스',
    origin: '에티오피아',
    process: '워시드',
    roastLevel: '라이트',
    brewer: 'V60',
    grinder: '코만단테 C40',
    grindSetting: '24 클릭',
    waterTempC: 93,
    doseG: 16,
    waterG: 260,
    beverageWeightG: 224,
    totalTimeSec: 155,
    extractionMode: 'tds',
    tds: 1.41,
    steps: [
      { id: makeId('st'), timeSec: 0, waterG: 45, note: '뜸 들이기 (스월링 2회)' },
      { id: makeId('st'), timeSec: 40, waterG: 135, note: '1차 중앙 나선형 붓기' },
      { id: makeId('st'), timeSec: 80, waterG: 205, note: '2차 미분 정리' },
      { id: makeId('st'), timeSec: 110, waterG: 260, note: '3차 마무리' },
    ],
    flavorNotes: ['재스민', '베르가못', '백도'],
    memo: '',
    isPublic: false,
    isMine: true,
    verified: false,
    authorName: profile.nickname,
    authorRank: '견습',
    createdAt: today,
    updatedAt: today,
    replications: [],
  };
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'dashboard', label: '대시보드' },
  { id: 'recipes', label: '레시피' },
  { id: 'cupping', label: '커핑룸' },
  { id: 'questions', label: '질문' },
  { id: 'wiki', label: '지식창고' },
  { id: 'shop', label: '매장 운영' },
];

const NAV_GROUPS: { label: string; items: NavSection[] }[] = [
  { label: '작업 시작', items: ['recipes', 'cupping'] },
  { label: '길드', items: ['questions', 'wiki'] },
  { label: '내 기록', items: ['dashboard'] },
  { label: '매장', items: ['shop'] },
];

export default function App() {
  const [nav, setNav] = useState<NavSection>('dashboard');
  const [recipeSubTab, setRecipeSubTab] = useState<RecipeSubTab>('tool');

  const [profile, setProfile] = useState<GuildProfile>(() =>
    loadJson(STORAGE_KEYS.profile, INITIAL_PROFILE)
  );
  const [recipes, setRecipes] = useState<Recipe[]>(() =>
    loadJson(STORAGE_KEYS.recipes, INITIAL_RECIPES)
  );
  const [cuppingSessions, setCuppingSessions] = useState<CuppingSession[]>(() =>
    loadJson(STORAGE_KEYS.cupping, INITIAL_CUPPING_SESSIONS)
  );
  const [questions, setQuestions] = useState<QuestionPost[]>(() =>
    loadJson(STORAGE_KEYS.questions, INITIAL_QUESTIONS)
  );
  const [wikiArticles, setWikiArticles] = useState<WikiArticle[]>(() =>
    loadJson(STORAGE_KEYS.wiki, INITIAL_WIKI_ARTICLES)
  );
  const [costPresets, setCostPresets] = useState<CostPreset[]>(() =>
    loadJson(STORAGE_KEYS.cost, INITIAL_COST_PRESETS)
  );
  const [recipePresets, setRecipePresets] = useState<RecipePreset[]>(() =>
    loadJson(STORAGE_KEYS.recipePresets, [])
  );
  const [roastingLogs, setRoastingLogs] = useState<RoastLog[]>(() =>
    loadJson(STORAGE_KEYS.roastingLogs, [])
  );

  const [draftRecipe, setDraftRecipe] = useState<Recipe>(() => createFreshDraft(profile));
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [selectedCostPresetId, setSelectedCostPresetId] = useState<string | null>(null);
  const [selectedRoastLogId, setSelectedRoastLogId] = useState<string | null>(null);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(
    INITIAL_QUESTIONS[0]?.id ?? null
  );
  const [selectedCuppingSessionId, setSelectedCuppingSessionId] = useState<string | null>(null);
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false);

  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'info' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string, tone: 'success' | 'info' = 'success') => {
    setToast({ message, tone });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
  }, [profile]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.recipes, JSON.stringify(recipes));
  }, [recipes]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.cupping, JSON.stringify(cuppingSessions));
  }, [cuppingSessions]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.questions, JSON.stringify(questions));
  }, [questions]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.wiki, JSON.stringify(wikiArticles));
  }, [wikiArticles]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.cost, JSON.stringify(costPresets));
  }, [costPresets]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.recipePresets, JSON.stringify(recipePresets));
  }, [recipePresets]);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.roastingLogs, JSON.stringify(roastingLogs));
  }, [roastingLogs]);

  // Decode shared recipe hash on initial load
  useEffect(() => {
    const shared = decodeRecipeFromHash();
    if (shared) {
      const today = new Date().toISOString().slice(0, 10);
      setDraftRecipe((prev) => ({
        ...prev,
        ...shared,
        id: makeId('rec'),
        isMine: true,
        isPublic: false,
        verified: false,
        createdAt: today,
        updatedAt: today,
        replications: [],
      }));
      setNav('recipes');
      setRecipeSubTab('tool');
      notify('공유받은 레시피를 노트에 불러왔습니다.', 'info');
    }
  }, [notify]);

  // Live guild rank calculation
  const rankInfo = useMemo(() => {
    const publicRecordsCount = recipes.filter((r) => r.isMine && r.isPublic).length;
    const myAcceptedAnswers = questions.reduce(
      (sum, q) => sum + q.answers.filter((a) => a.isMine && a.isAccepted).length,
      0
    );
    return computeGuildRank(publicRecordsCount, myAcceptedAnswers, profile.masterRecommended);
  }, [recipes, questions, profile.masterRecommended]);

  // Recipe handlers
  const handleSaveRecipe = (recipe: Recipe) => {
    setRecipes((prev) => {
      const idx = prev.findIndex((r) => r.id === recipe.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = recipe;
        return next;
      }
      return [recipe, ...prev];
    });
    setDraftRecipe(createFreshDraft(profile));
    if (recipe.isPublic) {
      setRecipeSubTab('explore');
      setSelectedRecipeId(recipe.id);
    }
  };

  const handleToggleVisibility = (id: string) => {
    setRecipes((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, isPublic: !r.isPublic, updatedAt: new Date().toISOString().slice(0, 10) }
          : r
      )
    );
  };

  const handleToggleStandard = (id: string) => {
    setRecipes((prev) => prev.map((recipe) => recipe.id === id ? { ...recipe, isStandard: !recipe.isStandard } : recipe));
  };

  const handleDeleteRecipe = (id: string) => {
    setRecipes((prev) => prev.filter((r) => r.id !== id));
  };

  const handleAddReplication = (recipeId: string, log: ReplicationLog) => {
    setRecipes((prev) =>
      prev.map((r) =>
        r.id === recipeId ? { ...r, replications: [log, ...r.replications] } : r
      )
    );
  };

  // Cost preset handlers
  const handleSaveCostPreset = (preset: CostPreset) => {
    setCostPresets((prev) => [preset, ...prev]);
  };
  const handleDeleteCostPreset = (id: string) => {
    setCostPresets((prev) => prev.filter((p) => p.id !== id));
  };

  // Cupping handlers
  const handleAddCuppingEntry = (sessionId: string, entry: CuppingEntry) => {
    setCuppingSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const others = s.entries.filter((e) => !e.isMine);
        return { ...s, entries: [entry, ...others] };
      })
    );
  };

  const handleToggleReveal = (sessionId: string) => {
    setCuppingSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, isRevealed: !s.isRevealed } : s))
    );
  };

  const handleCreateSession = (session: CuppingSession) => {
    setCuppingSessions((prev) => [session, ...prev]);
  };

  // Q&A handlers
  const handleCreateQuestion = (q: QuestionPost) => {
    setQuestions((prev) => [q, ...prev]);
  };

  const handleAddAnswer = (questionId: string, answer: QuestionAnswer) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, answers: [...q.answers, answer] } : q))
    );
  };

  const handleAcceptAnswer = (questionId: string, answerId: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId
          ? {
              ...q,
              answers: q.answers.map((a) => ({ ...a, isAccepted: a.id === answerId })),
            }
          : q
      )
    );
  };

  const handleToggleHelpful = (questionId: string, answerId: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId
          ? {
              ...q,
              answers: q.answers.map((a) => {
                if (a.id !== answerId) return a;
                const next = !a.helpfulByMe;
                return {
                  ...a,
                  helpfulByMe: next,
                  helpfulCount: a.helpfulCount + (next ? 1 : -1),
                };
              }),
            }
          : q
      )
    );
  };

  // Wiki handlers
  const handleAddProposal = (articleId: string, proposal: WikiEditProposal) => {
    setWikiArticles((prev) =>
      prev.map((art) =>
        art.id === articleId ? { ...art, proposals: [proposal, ...art.proposals] } : art
      )
    );
  };

  const handleApproveProposal = (articleId: string, proposalId: string) => {
    setWikiArticles((prev) =>
      prev.map((art) => {
        if (art.id !== articleId) return art;
        const target = art.proposals.find((p) => p.id === proposalId);
        if (!target) return art;
        return {
          ...art,
          updatedAt: new Date().toISOString().slice(0, 10),
          updatedBy: `${profile.nickname} (${rankInfo.rank})`,
          sections: [
            ...art.sections,
            { heading: `추가 보정: ${target.summary}`, body: target.proposedText },
          ],
          proposals: art.proposals.map((p) =>
            p.id === proposalId ? { ...p, status: '승인됨' } : p
          ),
        };
      })
    );
  };

  // Cross-section jump handlers
  const jumpToRecipe = (recipeId: string) => {
    setNav('recipes');
    setRecipeSubTab('explore');
    setSelectedRecipeId(recipeId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToRef = (type: '레시피' | '질문', refId: string) => {
    if (type === '레시피') {
      jumpToRecipe(refId);
    } else {
      setNav('questions');
      setSelectedQuestionId(refId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Backup Export / Import / Reset
  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      recipes,
      cuppingSessions,
      questions,
      wikiArticles,
      costPresets,
      recipePresets,
      roastingLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `coffee-guild-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('백업 JSON 파일을 저장했습니다.');
  };

  const handleImportData = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText);
      if (parsed.profile) setProfile(parsed.profile);
      if (Array.isArray(parsed.recipes)) setRecipes(parsed.recipes);
      if (Array.isArray(parsed.cuppingSessions)) setCuppingSessions(parsed.cuppingSessions);
      if (Array.isArray(parsed.questions)) setQuestions(parsed.questions);
      if (Array.isArray(parsed.wikiArticles)) setWikiArticles(parsed.wikiArticles);
      if (Array.isArray(parsed.costPresets)) setCostPresets(parsed.costPresets);
      if (Array.isArray(parsed.recipePresets)) setRecipePresets(parsed.recipePresets);
      if (Array.isArray(parsed.roastingLogs)) setRoastingLogs(parsed.roastingLogs);
      notify('백업 데이터를 불러왔습니다.');
    } catch {
      notify('올바른 JSON 백업 파일이 아닙니다.', 'info');
    }
  };

  const handleResetAllData = () => {
    setProfile(INITIAL_PROFILE);
    setRecipes(INITIAL_RECIPES);
    setCuppingSessions(INITIAL_CUPPING_SESSIONS);
    setQuestions(INITIAL_QUESTIONS);
    setWikiArticles(INITIAL_WIKI_ARTICLES);
    setCostPresets(INITIAL_COST_PRESETS);
    setRecipePresets([]);
    setRoastingLogs([]);
    setDraftRecipe(createFreshDraft(INITIAL_PROFILE));
    setSelectedRecipeId(null);
    setSelectedQuestionId(INITIAL_QUESTIONS[0]?.id ?? null);
    window.location.hash = '';
    notify('초기 예시 데이터로 복원했습니다.', 'info');
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[#18181B]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#241B17]/95 text-white backdrop-blur-xl border-b border-white/10 shadow-[0_8px_30px_rgba(36,27,23,0.08)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setNav('recipes');
              setRecipeSubTab('tool');
            }}
            className="font-serif text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
              <span className="font-serif text-lg font-bold tracking-[0.08em] text-white">
              COFFEE<span className="text-[#D7A06E]">GUILD</span>
            </span>
          </button>

          {/* Zone 2: Purpose-based navigation */}
          <nav
            aria-label="주요 메뉴"
            className="hidden md:flex items-center gap-5 text-sm font-medium"
          >
            {NAV_GROUPS.map((group) => <div key={group.label} className="flex items-center gap-3 border-l border-white/10 pl-4 first:border-l-0 first:pl-0"><span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/35">{group.label}</span>{group.items.map((id) => { const item = NAV_ITEMS.find((entry) => entry.id === id); if (!item) return null; const active = nav === item.id; return <button key={item.id} type="button" onClick={() => setNav(item.id)} className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${active ? 'text-white border-[#D7A06E]' : 'text-white/60 border-transparent hover:text-white'}`}>{item.label}</button>; })}</div>)}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setDraftRecipe(createFreshDraft(profile));
                setNav('recipes');
                setRecipeSubTab('tool');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-[#241B17] bg-[#D7A06E] rounded-full hover:bg-[#E5B887] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              + 기록하기
            </button>
          </div>
        </div>

        {/* Compact mobile nav bar (keeps sticky header well under 15% of mobile viewport) */}
        <nav
          aria-label="모바일 메뉴"
          className="md:hidden border-t border-[#ECECE9] px-4 flex items-center justify-between"
        >
          {NAV_ITEMS.map((item) => {
            const active = nav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setNav(item.id)}
                className={`py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  active
                    ? 'text-[#18181B] border-[#2D4A3E]'
                    : 'text-[#52525B] border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Quiet contextual guild bar (rank progress & local save indicator) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#71717A]">
          <p>
            커피인이 쓰는 도구에 기록이 쌓이고, 그 기록이 길드의 지식이 됩니다.
          </p>
          <button
            type="button"
            onClick={() => setProfileDrawerOpen(true)}
            className="text-[#18181B] hover:text-[#2D4A3E] underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            {profile.nickname} ({rankInfo.rank}) · 공개 기록 {rankInfo.publicRecordsCount}/10
          </button>
        </div>

        {nav === 'dashboard' && (
          <DashboardView
            profile={profile}
            rank={rankInfo.rank}
            recipes={recipes}
            sessions={cuppingSessions}
            questions={questions}
            costPresets={costPresets}
            roastingLogs={roastingLogs}
            onOpen={(target, nextRecipeSubTab, itemId) => {
              setNav(target === 'recipe' ? 'recipes' : target);
              if (target === 'recipe') {
                setRecipeSubTab(nextRecipeSubTab ?? 'tool');
                if (nextRecipeSubTab === 'cost') {
                  if (itemId) setSelectedCostPresetId(itemId);
                } else if (nextRecipeSubTab === 'roasting') {
                  if (itemId) setSelectedRoastLogId(itemId);
                } else if (itemId) setSelectedRecipeId(itemId);
              } else if (target === 'questions' && itemId) {
                setSelectedQuestionId(itemId);
              } else if (target === 'cupping' && itemId) {
                setSelectedCuppingSessionId(itemId);
              }
            }}
          />
        )}

        {nav === 'shop' && (
          <ShopWorkspaceView
            profile={profile}
            recipes={recipes}
            costPresets={costPresets}
            onToggleStandard={handleToggleStandard}
            onOpenRecipe={(id) => {
              setNav('recipes');
              setRecipeSubTab('explore');
              setSelectedRecipeId(id);
            }}
          />
        )}

        {nav === 'recipes' && (
          <RecipeWorkspace
            subTab={recipeSubTab}
            onSubTabChange={setRecipeSubTab}
            recipes={recipes}
            cuppingSessions={cuppingSessions}
            profile={profile}
            currentRank={rankInfo.rank}
            draftRecipe={draftRecipe}
            onDraftChange={setDraftRecipe}
            onSaveRecipe={handleSaveRecipe}
            onToggleVisibility={handleToggleVisibility}
            onDeleteRecipe={handleDeleteRecipe}
            onAddReplication={handleAddReplication}
            selectedRecipeId={selectedRecipeId}
            onSelectRecipeId={setSelectedRecipeId}
            costPresets={costPresets}
            selectedCostPresetId={selectedCostPresetId}
            selectedRoastLogId={selectedRoastLogId}
            roastingLogs={roastingLogs}
            onRoastingLogsChange={setRoastingLogs}
            onSaveCostPreset={handleSaveCostPreset}
            onDeleteCostPreset={handleDeleteCostPreset}
            recipePresets={recipePresets}
            onSaveRecipePreset={(preset) => setRecipePresets((prev) => [preset, ...prev])}
            onDeleteRecipePreset={(id) => setRecipePresets((prev) => prev.filter((preset) => preset.id !== id))}
            onResetDraft={() => {
              setDraftRecipe(createFreshDraft(profile));
              notify('작성 중인 노트를 초기화했습니다.', 'info');
            }}
            onNotify={notify}
          />
        )}

        {nav === 'cupping' && (
          <CuppingRoomView
            sessions={cuppingSessions}
            profile={profile}
            currentRank={rankInfo.rank}
            onAddEntry={handleAddCuppingEntry}
            onToggleReveal={handleToggleReveal}
            onCreateSession={handleCreateSession}
            onNotify={notify}
            initialSessionId={selectedCuppingSessionId}
          />
        )}

        {nav === 'questions' && (
          <QuestionsView
            questions={questions}
            recipes={recipes}
            profile={profile}
            currentRank={rankInfo.rank}
            selectedQuestionId={selectedQuestionId}
            onSelectQuestionId={setSelectedQuestionId}
            onCreateQuestion={handleCreateQuestion}
            onAddAnswer={handleAddAnswer}
            onAcceptAnswer={handleAcceptAnswer}
            onToggleHelpful={handleToggleHelpful}
            onJumpToRecipe={jumpToRecipe}
            onNotify={notify}
          />
        )}

        {nav === 'wiki' && (
          <KnowledgeWikiView
            articles={wikiArticles}
            profile={profile}
            currentRank={rankInfo.rank}
            onAddProposal={handleAddProposal}
            onApproveProposal={handleApproveProposal}
            onJumpToRef={jumpToRef}
            onNotify={notify}
          />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-[#E6E6E3] bg-[#FFFFFF] mt-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#71717A]">
          <div className="space-y-1">
            <p className="font-serif font-semibold text-[#18181B]">커피길드</p>
            <p>
              본 서비스의 등급(견습·직인·마스터)은 길드 활동 표시이며 SCA(Specialty Coffee Association) 등 공인 자격과 공식 관계가 없습니다.
            </p>
          </div>
          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => setProfileDrawerOpen(true)}
              className="hover:text-[#18181B] cursor-pointer whitespace-nowrap"
            >
              등급 · 데이터 백업
            </button>
            <button
              type="button"
              onClick={() => {
                setNav('recipes');
                setRecipeSubTab('cost');
              }}
              className="hover:text-[#18181B] cursor-pointer whitespace-nowrap"
            >
              원가 계산기
            </button>
          </div>
        </div>
      </footer>

      <GuildProfileDrawer
        open={profileDrawerOpen}
        onClose={() => setProfileDrawerOpen(false)}
        profile={profile}
        onProfileChange={setProfile}
        rankInfo={rankInfo}
        onExportData={handleExportData}
        onImportData={handleImportData}
        onResetAllData={handleResetAllData}
      />

      <Toast message={toast?.message ?? null} tone={toast?.tone} />
    </div>
  );
}
