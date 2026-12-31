import { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Search } from 'lucide-react';
import { GuildProfile, GuildRank, WikiArticle, WikiEditProposal } from '../types/guild';
import { GUILD_IMAGES } from '../data/seedData';
import { makeId } from '../lib/coffeeMath';

interface KnowledgeWikiViewProps {
  articles: WikiArticle[];
  profile: GuildProfile;
  currentRank: GuildRank;
  onAddProposal: (articleId: string, proposal: WikiEditProposal) => void;
  onApproveProposal: (articleId: string, proposalId: string) => void;
  onJumpToRef: (type: '레시피' | '질문', refId: string) => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

export function KnowledgeWikiView({
  articles,
  profile,
  currentRank,
  onAddProposal,
  onApproveProposal,
  onJumpToRef,
  onNotify,
}: KnowledgeWikiViewProps) {
  const [selectedId, setSelectedId] = useState(articles[0]?.id || '');
  const [proposalSummary, setProposalSummary] = useState('');
  const [proposalText, setProposalText] = useState('');
  const [showProposalForm, setShowProposalForm] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('전체');

  const categories = useMemo(() => ['전체', ...Array.from(new Set(articles.map((article) => article.category)))], [articles]);
  const visibleArticles = useMemo(() => {
    const query = search.trim().toLowerCase();
    return articles.filter((article) => {
      if (categoryFilter !== '전체' && article.category !== categoryFilter) return false;
      if (!query) return true;
      return `${article.title} ${article.summary} ${article.sections.map((section) => section.body).join(' ')}`
        .toLowerCase()
        .includes(query);
    });
  }, [articles, search, categoryFilter]);

  const active = useMemo(
    () => visibleArticles.find((a) => a.id === selectedId) || visibleArticles[0] || null,
    [visibleArticles, selectedId]
  );

  const handleSubmitProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !proposalSummary.trim() || !proposalText.trim()) return;
    const prop: WikiEditProposal = {
      id: makeId('prop'),
      authorName: profile.nickname,
      authorRank: currentRank,
      summary: proposalSummary.trim(),
      proposedText: proposalText.trim(),
      status: '검토 대기',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onAddProposal(active.id, prop);
    setProposalSummary('');
    setProposalText('');
    setShowProposalForm(false);
    onNotify('편집 제안을 등록했습니다.');
  };

  if (!active) return null;

  return (
      <div className="space-y-6">
      {/* Calm editorial header */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] items-stretch bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl overflow-hidden">
        <div className="p-6 flex flex-col justify-center">
          <p className="text-xs text-[#71717A] mb-1.5">지식창고 · 검증된 레시피와 채택 답변의 정리본</p>
          <h1 className="font-serif text-2xl sm:text-[26px] font-semibold text-[#18181B] tracking-tight text-balance">
            흩어진 경험을 다시 꺼내 쓰는 길드 문서
          </h1>
          <p className="text-sm text-[#52525B] mt-2 leading-relaxed max-w-2xl">
            직인 등급부터 편집을 제안하고, 마스터가 검토·승인해 최신 기준으로 유지합니다. 모든 문서는 원본 레시피와 질문으로 연결됩니다.
          </p>
        </div>
        <div className="relative bg-[#F4F4F2] min-h-[140px] lg:min-h-[164px]">
          <img
            src={GUILD_IMAGES.notebook}
            alt="커핑 노트북과 커피 잔"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="지식창고 문서 검색"
            aria-label="지식창고 문서 검색"
            className="w-full h-10 pl-9 pr-3 text-sm bg-[#FFFFFF] border border-[#E6E6E3] rounded-lg"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="지식창고 카테고리"
          className="h-10 px-3 text-sm bg-[#FFFFFF] border border-[#E6E6E3] rounded-lg text-[#52525B]"
        >
          {categories.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
        <span className="text-xs text-[#71717A] whitespace-nowrap">{visibleArticles.length}개 문서</span>
      </div>

      {/* Article index + Long-form reader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-4 space-y-2">
          {visibleArticles.map((art) => {
            const isActive = art.id === active.id;
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => {
                  setSelectedId(art.id);
                  setShowProposalForm(false);
                }}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer block ${
                  isActive
                    ? 'bg-[#FFFFFF] border-[#2D4A3E]'
                    : 'bg-[#FFFFFF] border-[#E6E6E3] hover:border-[#D4D4CF]'
                }`}
              >
                <p className="text-[11px] text-[#71717A] mb-1">
                  {art.category} · {art.updatedAt}
                </p>
                <h3 className="text-sm font-semibold text-[#18181B] leading-snug">
                  {art.title}
                </h3>
                {art.proposals.some((p) => p.status === '검토 대기') && (
                  <p className="text-[11px] text-[#B45309] mt-1.5">편집 제안 대기 중</p>
                )}
              </button>
            );
          })}
        </aside>

        <article className="lg:col-span-8 bg-[#FFFFFF] border border-[#E6E6E3] rounded-xl p-7 sm:p-9 space-y-7">
          <header className="space-y-2 pb-5 border-b border-[#E6E6E3]">
            <p className="text-xs text-[#71717A]">
              {active.category} · 최종 편집 {active.updatedBy} · <span className="font-mono tabular-nums">{active.updatedAt}</span>
            </p>
            <h2 className="font-serif text-2xl font-semibold text-[#18181B] tracking-tight">
              {active.title}
            </h2>
            <p className="text-sm text-[#52525B] leading-relaxed">{active.summary}</p>
          </header>

          {active.sections.length > 1 && (
            <nav aria-label="문서 목차" className="bg-[#F4F4F2] rounded-lg p-4">
              <p className="text-xs font-semibold text-[#18181B] mb-2">이 문서의 목차</p>
              <ol className="space-y-1.5">
                {active.sections.map((section, index) => (
                  <li key={section.heading}>
                    <a href={`#wiki-section-${index}`} className="text-xs text-[#2D4A3E] hover:underline">
                      {section.heading}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          {active.formula && (
            <div className="bg-[#F4F4F2] rounded-lg p-5 space-y-1.5">
              <p className="text-xs font-medium text-[#52525B]">{active.formula.label}</p>
              <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-[#18181B]">
                {active.formula.expression}
              </p>
              <p className="text-xs text-[#71717A]">{active.formula.note}</p>
            </div>
          )}

          <div className="space-y-6 max-w-[68ch]">
            {active.sections.map((sec, index) => (
              <section id={`wiki-section-${index}`} key={sec.heading} className="space-y-2 scroll-mt-24">
                <h3 className="text-base font-semibold text-[#18181B]">{sec.heading}</h3>
                <p className="text-[15px] text-[#3F3F46] leading-[1.75]">{sec.body}</p>
              </section>
            ))}
          </div>

          {/* Linked Source References */}
          {active.sourceRefs.length > 0 && (
            <div className="pt-5 border-t border-[#E6E6E3] space-y-2.5">
              <h4 className="text-xs font-semibold text-[#18181B]">근거 기록 바로가기</h4>
              <div className="divide-y divide-[#ECECE9]">
                {active.sourceRefs.map((ref) => (
                  <button
                    key={ref.refId}
                    type="button"
                    onClick={() => onJumpToRef(ref.type, ref.refId)}
                    className="w-full py-2.5 flex items-center justify-between text-left text-sm text-[#2D4A3E] hover:text-[#233B31] cursor-pointer"
                  >
                    <span>
                      <span className="text-xs text-[#71717A] mr-2">{ref.type}</span>
                      {ref.label}
                    </span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Edit proposals */}
          <div className="pt-5 border-t border-[#E6E6E3] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-[#18181B]">
                  편집 제안 ({active.proposals.length})
                </h4>
                <p className="text-xs text-[#71717A] mt-0.5">
                  직인 등급 제안 기준 (현재 내 등급: {currentRank} · 로컬 체험에서는 바로 제안 가능)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowProposalForm((v) => !v)}
                className="px-3.5 py-2 text-xs font-medium border border-[#E6E6E3] text-[#18181B] hover:bg-[#F4F4F2] rounded-lg cursor-pointer whitespace-nowrap"
              >
                {showProposalForm ? '닫기' : '편집 제안하기'}
              </button>
            </div>

            {showProposalForm && (
              <form onSubmit={handleSubmitProposal} className="bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg p-4 space-y-3">
                <input
                  type="text"
                  required
                  value={proposalSummary}
                  onChange={(e) => setProposalSummary(e.target.value)}
                  placeholder="수정 요약 (예: 워시드/내추럴 수율 차이 사례 추가)"
                  className="w-full h-10 px-3 text-sm bg-[#FFFFFF] border border-[#E6E6E3] rounded-lg"
                />
                <textarea
                  rows={3}
                  required
                  value={proposalText}
                  onChange={(e) => setProposalText(e.target.value)}
                  placeholder="문서에 덧붙이거나 보정할 내용을 적어 주세요."
                  className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#E6E6E3] rounded-lg resize-y"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#2D4A3E] text-white rounded-lg hover:bg-[#233B31] cursor-pointer"
                >
                  제안 등록
                </button>
              </form>
            )}

            {active.proposals.length > 0 && (
              <div className="space-y-3">
                {active.proposals.map((prop) => (
                  <div
                    key={prop.id}
                    className="bg-[#FAFAFA] border border-[#E6E6E3] rounded-lg p-4 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between text-[#71717A]">
                      <span className="font-medium text-[#18181B]">
                        {prop.authorName} ({prop.authorRank}) · {prop.summary}
                      </span>
                      <span className={prop.status === '승인됨' ? 'text-[#2D4A3E] font-medium' : 'text-[#B45309]'}>
                        {prop.status}
                      </span>
                    </div>
                    <p className="text-[#52525B] leading-relaxed">{prop.proposedText}</p>
                    {prop.status === '검토 대기' && (
                      <button
                        type="button"
                        onClick={() => {
                          onApproveProposal(active.id, prop.id);
                          onNotify('편집 제안을 본문에 반영했습니다.');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#2D4A3E] hover:text-[#233B31] cursor-pointer pt-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>승인 및 문서 반영 (마스터 검토)</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
