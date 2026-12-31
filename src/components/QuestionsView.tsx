import { useMemo, useState } from 'react';
import { Check, Plus, Search, ThumbsUp, X } from 'lucide-react';
import { GuildProfile, GuildRank, QuestionAnswer, QuestionPost, Recipe } from '../types/guild';
import { QUESTION_TAGS } from '../data/seedData';
import { makeId } from '../lib/coffeeMath';

interface QuestionsViewProps {
  questions: QuestionPost[];
  recipes: Recipe[];
  profile: GuildProfile;
  currentRank: GuildRank;
  selectedQuestionId: string | null;
  onSelectQuestionId: (id: string | null) => void;
  onCreateQuestion: (q: QuestionPost) => void;
  onAddAnswer: (questionId: string, answer: QuestionAnswer) => void;
  onAcceptAnswer: (questionId: string, answerId: string) => void;
  onToggleHelpful: (questionId: string, answerId: string) => void;
  onJumpToRecipe: (recipeId: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

export function QuestionsView({
  questions,
  recipes,
  profile,
  currentRank,
  selectedQuestionId,
  onSelectQuestionId,
  onCreateQuestion,
  onAddAnswer,
  onAcceptAnswer,
  onToggleHelpful,
  onJumpToRecipe,
  onNotify,
}: QuestionsViewProps) {
  const [search, setSearch] = useState('');
  const [activeTag, setActiveTag] = useState<string>('전체');
  const [statusFilter, setStatusFilter] = useState<'all' | 'solved' | 'open'>('all');
  const [showAskModal, setShowAskModal] = useState(false);

  // Ask form
  const [askTitle, setAskTitle] = useState('');
  const [askBody, setAskBody] = useState('');
  const [askTags, setAskTags] = useState<string[]>(['신맛']);
  const [askBrewer, setAskBrewer] = useState('');
  const [askBean, setAskBean] = useState('');
  const [askRatio, setAskRatio] = useState('');

  // Answer form
  const [answerBody, setAnswerBody] = useState('');
  const [linkedRecipeId, setLinkedRecipeId] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      const isSolved = item.answers.some((a) => a.isAccepted);
      if (statusFilter === 'solved' && !isSolved) return false;
      if (statusFilter === 'open' && isSolved) return false;
      if (activeTag !== '전체' && !item.tags.includes(activeTag)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [questions, search, activeTag, statusFilter]);

  const selected = useMemo(
    () => questions.find((q) => q.id === selectedQuestionId) || filtered[0] || null,
    [questions, selectedQuestionId, filtered]
  );

  const handleCreateQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!askTitle.trim() || !askBody.trim()) return;
    const post: QuestionPost = {
      id: makeId('q'),
      title: askTitle.trim(),
      body: askBody.trim(),
      tags: askTags.length > 0 ? askTags : ['신맛'],
      authorName: profile.nickname,
      authorRank: currentRank,
      isMine: true,
      createdAt: new Date().toISOString().slice(0, 10),
      brewContext:
        askBrewer.trim() || askBean.trim()
          ? {
              brewer: askBrewer.trim() || '미입력',
              bean: askBean.trim() || '미입력',
              ratio: askRatio.trim() || '—',
              timeLabel: '—',
            }
          : undefined,
      answers: [],
    };
    onCreateQuestion(post);
    onSelectQuestionId(post.id);
    setShowAskModal(false);
    setAskTitle('');
    setAskBody('');
    setAskBrewer('');
    setAskBean('');
    setAskRatio('');
    onNotify('질문을 등록했습니다.');
  };

  const handleAddAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !answerBody.trim()) return;
    const ans: QuestionAnswer = {
      id: makeId('ans'),
      authorName: profile.nickname,
      authorRank: currentRank,
      isMine: true,
      body: answerBody.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
      isAccepted: false,
      helpfulCount: 0,
      linkedRecipeId: linkedRecipeId || undefined,
    };
    onAddAnswer(selected.id, ans);
    setAnswerBody('');
    setLinkedRecipeId('');
    onNotify('답변을 등록했습니다.');
  };

  const toggleAskTag = (tag: string) => {
    setAskTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag].slice(0, 3)
    );
  };

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E6E6E3]">
        <div>
          <p className="text-xs text-[#71717A] mb-1.5">문제 해결 Q&amp;A</p>
          <h1 className="font-serif text-2xl sm:text-[26px] font-semibold text-[#18181B] tracking-tight">
            추출·로스팅 질문과 채택된 해법
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAskModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-[#2D4A3E] text-white rounded-lg hover:bg-[#233B31] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>질문 올리기</span>
        </button>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="증상, 장비, 키워드 검색"
              className="w-full h-10 pl-9 pr-3 text-sm bg-[#FFFFFF] border border-[#E6E6E3] rounded-lg"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F4F4F2] rounded-lg self-start sm:self-auto">
            {[
              { id: 'all' as const, label: '전체' },
              { id: 'solved' as const, label: '채택 완료' },
              { id: 'open' as const, label: '답변 대기' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatusFilter(s.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === s.id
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
          {['전체', ...QUESTION_TAGS].map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(tag)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTag === tag
                  ? 'bg-[#18181B] border-[#18181B] text-white'
                  : 'bg-[#FFFFFF] border-[#E6E6E3] text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Split List & Thread Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* List */}
        <div className="lg:col-span-5 divide-y divide-[#E6E6E3] bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#71717A]">
              해당 조건의 질문이 없습니다.
            </div>
          ) : (
            filtered.map((q) => {
              const solved = q.answers.some((a) => a.isAccepted);
              const isSelected = selected?.id === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectQuestionId(q.id)}
                  className={`w-full text-left p-5 transition-colors cursor-pointer block ${
                    isSelected ? 'bg-[#F4F4F2]' : 'hover:bg-[#FAFAFA]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-[#71717A] mb-1.5">
                    <span>
                      {q.tags.join(' · ')}
                    </span>
                    <span className={solved ? 'text-[#2D4A3E] font-medium' : ''}>
                      {solved ? '채택됨' : `답변 ${q.answers.length}`}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#18181B] leading-snug">
                    {q.title}
                  </h3>
                  <p className="text-xs text-[#71717A] mt-2">
                    {q.authorName} ({q.authorRank}) · <span className="font-mono tabular-nums">{q.createdAt}</span>
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Detail Thread */}
        {selected && (
          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-6 space-y-6">
            <div className="space-y-3 pb-5 border-b border-[#E6E6E3]">
              <p className="text-xs text-[#71717A]">
                {selected.tags.join(' · ')} · {selected.createdAt}
              </p>
              <h2 className="font-serif text-xl font-semibold text-[#18181B] leading-snug">
                {selected.title}
              </h2>
              <p className="text-xs text-[#52525B]">
                작성자: {selected.authorName} ({selected.authorRank})
              </p>

              {selected.brewContext && (
                <div className="bg-[#F4F4F2] rounded-lg px-4 py-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-[#71717A] block">도구</span>
                    <span className="text-[#18181B] font-medium">{selected.brewContext.brewer}</span>
                  </div>
                  <div>
                    <span className="text-[#71717A] block">원두</span>
                    <span className="text-[#18181B] font-medium">{selected.brewContext.bean}</span>
                  </div>
                  <div>
                    <span className="text-[#71717A] block">비율</span>
                    <span className="font-mono tabular-nums text-[#18181B] font-medium">
                      {selected.brewContext.ratio}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#71717A] block">시간</span>
                    <span className="font-mono tabular-nums text-[#18181B] font-medium">
                      {selected.brewContext.timeLabel}
                    </span>
                  </div>
                </div>
              )}

              <p className="text-sm text-[#18181B] leading-relaxed whitespace-pre-line">
                {selected.body}
              </p>
            </div>

            {/* Answers */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[#18181B]">
                답변 {selected.answers.length}개
              </h3>

              {selected.answers.length === 0 ? (
                <p className="text-xs text-[#71717A]">
                  아직 답변이 없습니다. 경험이나 확인한 변수를 공유해 주세요.
                </p>
              ) : (
                <div className="space-y-4">
                  {selected.answers.map((ans) => {
                    const linkedRecipe = ans.linkedRecipeId
                      ? recipes.find((r) => r.id === ans.linkedRecipeId)
                      : null;
                    return (
                      <div
                        key={ans.id}
                        className={`rounded-xl p-5 border space-y-3 ${
                          ans.isAccepted
                            ? 'bg-[#2D4A3E]/[0.04] border-[#2D4A3E]/35'
                            : 'bg-[#FAFAFA] border-[#E6E6E3]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-[#18181B]">
                            {ans.authorName} ({ans.authorRank})
                            {ans.isAccepted && (
                              <span className="ml-2 text-[#2D4A3E] font-semibold">· 채택된 답변</span>
                            )}
                          </span>
                          <span className="font-mono tabular-nums text-[#71717A]">{ans.createdAt}</span>
                        </div>

                        <p className="text-sm text-[#18181B] leading-relaxed whitespace-pre-line">
                          {ans.body}
                        </p>

                        {linkedRecipe && (
                          <button
                            type="button"
                            onClick={() => onJumpToRecipe(linkedRecipe.id)}
                            className="inline-flex items-center text-xs text-[#2D4A3E] underline underline-offset-4 hover:text-[#233B31] cursor-pointer"
                          >
                            연결 레시피 보기: {linkedRecipe.beanName} ({linkedRecipe.brewer})
                          </button>
                        )}

                        <div className="flex items-center gap-4 pt-1">
                          <button
                            type="button"
                            onClick={() => onToggleHelpful(selected.id, ans.id)}
                            className={`inline-flex items-center gap-1.5 text-xs cursor-pointer ${
                              ans.helpfulByMe ? 'text-[#2D4A3E] font-medium' : 'text-[#52525B] hover:text-[#18181B]'
                            }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                            <span className="font-mono tabular-nums">도움됨 {ans.helpfulCount}</span>
                          </button>

                          {!ans.isAccepted && (
                            <button
                              type="button"
                              onClick={() => {
                                onAcceptAnswer(selected.id, ans.id);
                                onNotify('답변을 채택했습니다. 직인 등급 기준에 반영됩니다.');
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#2D4A3E] hover:text-[#233B31] cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>답변 채택</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Answer Composer */}
            <form onSubmit={handleAddAnswer} className="pt-4 border-t border-[#E6E6E3] space-y-3">
              <label className="block">
                <span className="block text-xs font-semibold text-[#18181B] mb-2">답변 남기기</span>
                <textarea
                  rows={3}
                  required
                  value={answerBody}
                  onChange={(e) => setAnswerBody(e.target.value)}
                  placeholder="원인 가설과 먼저 조정해 볼 변수 하나를 짚어 주세요."
                  className="w-full px-3 py-2.5 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg resize-y"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <select
                  value={linkedRecipeId}
                  onChange={(e) => setLinkedRecipeId(e.target.value)}
                  className="h-9 px-3 text-xs bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg max-w-[260px]"
                >
                  <option value="">관련 레시피 연결 (선택)</option>
                  {recipes
                    .filter((r) => r.isPublic || r.isMine)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.beanName} · {r.brewer}
                      </option>
                    ))}
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#18181B] text-white rounded-lg hover:bg-[#27272A] cursor-pointer"
                >
                  답변 등록
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Ask Modal */}
      {showAskModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setShowAskModal(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl w-full max-w-lg p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#18181B]">질문 올리기</h3>
              <button
                type="button"
                onClick={() => setShowAskModal(false)}
                className="p-1 text-[#71717A] hover:text-[#18181B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateQuestion} className="space-y-3.5">
              <input
                type="text"
                required
                value={askTitle}
                onChange={(e) => setAskTitle(e.target.value)}
                placeholder="질문 제목 (증상을 구체적으로 적어 주세요)"
                className="w-full h-10 px-3 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
              />
              <div>
                <span className="block text-xs text-[#52525B] mb-1.5">태그 선택 (최대 3개)</span>
                <div className="flex flex-wrap gap-1.5">
                  {QUESTION_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleAskTag(tag)}
                      className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                        askTags.includes(tag)
                          ? 'bg-[#2D4A3E] border-[#2D4A3E] text-white'
                          : 'bg-[#FFFFFF] border-[#E6E6E3] text-[#52525B]'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={askBrewer}
                  onChange={(e) => setAskBrewer(e.target.value)}
                  placeholder="도구 (선택)"
                  className="h-9 px-2.5 text-xs bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
                />
                <input
                  type="text"
                  value={askBean}
                  onChange={(e) => setAskBean(e.target.value)}
                  placeholder="원두 (선택)"
                  className="h-9 px-2.5 text-xs bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
                />
                <input
                  type="text"
                  value={askRatio}
                  onChange={(e) => setAskRatio(e.target.value)}
                  placeholder="비율 (선택)"
                  className="h-9 px-2.5 text-xs bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg"
                />
              </div>
              <textarea
                rows={4}
                required
                value={askBody}
                onChange={(e) => setAskBody(e.target.value)}
                placeholder="어떤 세팅에서 어떤 맛·문제가 나왔는지 적어 주세요."
                className="w-full px-3 py-2.5 text-sm bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg resize-y"
              />
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-medium bg-[#2D4A3E] text-white rounded-lg hover:bg-[#233B31] cursor-pointer"
              >
                질문 등록하기
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
