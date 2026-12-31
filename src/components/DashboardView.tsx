import { ArrowRight, BookOpen, Coffee, FlaskConical, MessageCircle, Plus } from 'lucide-react';
import { GuildProfile, GuildRank, QuestionPost, Recipe, CuppingSession } from '../types/guild';

interface DashboardViewProps {
  profile: GuildProfile;
  rank: GuildRank;
  recipes: Recipe[];
  sessions: CuppingSession[];
  questions: QuestionPost[];
  onOpen: (target: 'recipe' | 'cupping' | 'questions' | 'wiki') => void;
}

export function DashboardView({ profile, rank, recipes, sessions, questions, onOpen }: DashboardViewProps) {
  const openQuestions = questions.filter((question) => !question.answers.some((answer) => answer.isAccepted)).length;
  const publicRecipes = recipes.filter((recipe) => recipe.isPublic).length;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-[#2D4A3E] text-white p-6 sm:p-8">
        <p className="text-xs text-white/65 mb-2">오늘의 커피길드</p>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight">{profile.nickname}님의 작업을 시작하세요</h1>
        <p className="text-sm text-white/75 mt-2 max-w-xl">도구로 기록하고, 필요한 기록만 나누고, 함께 검증한 결과를 지식으로 남깁니다.</p>
        <div className="flex flex-wrap gap-2 mt-6">
          <button type="button" onClick={() => onOpen('recipe')} className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-[#2D4A3E] rounded-lg text-sm font-medium cursor-pointer"><Plus className="w-4 h-4" />레시피 기록</button>
          <button type="button" onClick={() => onOpen('cupping')} className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 text-white border border-white/25 rounded-lg text-sm font-medium cursor-pointer"><FlaskConical className="w-4 h-4" />커핑 시작</button>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ['공개 레시피', publicRecipes, '기록이 지식이 됩니다'],
          ['내 레시피', recipes.filter((recipe) => recipe.isMine).length, '혼자 쓰는 작업 노트'],
          ['커핑 세션', sessions.length, '비교하고 검증하기'],
          ['답변 대기', openQuestions, '함께 해결할 문제'],
        ].map(([label, value, hint]) => <div key={String(label)} className="bg-white border border-[#E6E6E3] rounded-xl p-4"><p className="text-xs text-[#71717A]">{label}</p><p className="font-mono text-2xl font-semibold text-[#18181B] mt-1">{value}</p><p className="text-[11px] text-[#71717A] mt-1">{hint}</p></div>)}
      </section>

      <section>
        <div className="flex items-end justify-between mb-3"><div><p className="text-xs text-[#71717A]">빠른 시작</p><h2 className="font-serif text-xl font-semibold text-[#18181B] mt-1">무엇을 기록할까요?</h2></div><span className="text-xs text-[#71717A]">현재 등급 · {rank}</span></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { target: 'recipe' as const, icon: Coffee, title: '추출 레시피', body: '원두·장비·수치와 추출 단계를 기록합니다.' },
            { target: 'cupping' as const, icon: FlaskConical, title: '커핑룸', body: '같은 원두를 평가하고 팀의 차이를 비교합니다.' },
            { target: 'questions' as const, icon: MessageCircle, title: '질문하기', body: '신맛·채널링·로스팅 문제의 해법을 찾습니다.' },
          ].map(({ target, icon: Icon, title, body }) => <button key={target} type="button" onClick={() => onOpen(target)} className="text-left bg-white border border-[#E6E6E3] rounded-xl p-5 hover:border-[#2D4A3E] transition-colors cursor-pointer group"><Icon className="w-5 h-5 text-[#2D4A3E]" /><h3 className="font-medium text-[#18181B] mt-4">{title}</h3><p className="text-sm text-[#52525B] mt-1 leading-relaxed">{body}</p><span className="inline-flex items-center gap-1 text-xs text-[#2D4A3E] mt-4">열기 <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" /></span></button>)}
        </div>
      </section>

      <section className="bg-white border border-[#E6E6E3] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><div className="flex items-center gap-2"><BookOpen className="w-4 h-4 text-[#2D4A3E]" /><h2 className="font-medium text-[#18181B]">지식창고 둘러보기</h2></div><p className="text-sm text-[#52525B] mt-1">검증된 레시피와 채택 답변을 작업에 다시 활용하세요.</p></div><button type="button" onClick={() => onOpen('wiki')} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2D4A3E] cursor-pointer">문서 보기 <ArrowRight className="w-4 h-4" /></button></section>
    </div>
  );
}
