export type GuildRank = '견습' | '직인' | '마스터';

export type NavSection = 'dashboard' | 'recipes' | 'cupping' | 'questions' | 'wiki' | 'shop';

export type RecipeSubTab = 'tool' | 'explore' | 'beans' | 'roasting' | 'cost';

export type ExtractionMode = 'tds' | 'ratio';

export type BrewMethod =
  | 'V60'
  | '칼리타 웨이브'
  | '에어로프레스'
  | '에스프레소'
  | '오리가미'
  | '하리오 스위치'
  | '클레버';

export type RoastLevel = '라이트' | '미디엄 라이트' | '미디엄' | '미디엄 다크' | '다크';

export interface ExtractionStep {
  id: string;
  timeSec: number;
  waterG: number;
  note: string;
}

export interface ReplicationLog {
  id: string;
  authorName: string;
  authorRank: GuildRank;
  createdAt: string;
  grinder: string;
  grindSetting: string;
  tempC: number;
  timeSec: number;
  tds?: number;
  yieldPct?: number;
  rating: number;
  comment: string;
  adjustedNote?: string;
}

export interface Recipe {
  id: string;
  title: string;
  beanName: string;
  roastery: string;
  origin: string;
  process: string;
  roastLevel: RoastLevel;
  brewer: BrewMethod;
  grinder: string;
  grindSetting: string;
  waterTempC: number;
  doseG: number;
  waterG: number;
  beverageWeightG: number;
  totalTimeSec: number;
  extractionMode: ExtractionMode;
  tds?: number;
  steps: ExtractionStep[];
  flavorNotes: string[];
  memo: string;
  rating?: number;
  isPublic: boolean;
  isStandard?: boolean;
  isMine: boolean;
  verified: boolean;
  authorName: string;
  authorRank: GuildRank;
  teamTag?: string;
  sourceLabel?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
  replications: ReplicationLog[];
}

export interface RecipePreset {
  id: string;
  name: string;
  beanName: string;
  roastery: string;
  origin: string;
  process: string;
  roastLevel: RoastLevel;
  brewer: BrewMethod;
  grinder: string;
  grindSetting: string;
  waterTempC: number;
  doseG: number;
  waterG: number;
  beverageWeightG: number;
  totalTimeSec: number;
  extractionMode: ExtractionMode;
  tds?: number;
  steps: ExtractionStep[];
  flavorNotes: string[];
}

export interface RoastLog {
  id: string;
  beanName: string;
  batchDate: string;
  chargeWeightG: number;
  dropWeightG: number;
  firstCrackSec: number;
  roastTimeSec: number;
  dropTempC: number;
  note: string;
}

export interface CuppingScoreSet {
  fragranceAroma: number;
  flavor: number;
  aftertaste: number;
  acidity: number;
  body: number;
  balance: number;
  uniformity: number;
  cleanCup: number;
  sweetness: number;
  overall: number;
}

export interface CuppingEntry {
  id: string;
  evaluatorName: string;
  evaluatorRank: GuildRank;
  isMine: boolean;
  scores: CuppingScoreSet;
  flavorTags: string[];
  note: string;
  createdAt: string;
}

export interface CuppingSession {
  id: string;
  title: string;
  blindCode: string;
  revealedName: string;
  roastery: string;
  origin: string;
  process: string;
  roastLevel: RoastLevel;
  scheduleLabel: string;
  locationLabel: string;
  hostName: string;
  hostRank: GuildRank;
  isBlind: boolean;
  isRevealed: boolean;
  entries: CuppingEntry[];
}

export interface QuestionAnswer {
  id: string;
  authorName: string;
  authorRank: GuildRank;
  isMine: boolean;
  body: string;
  createdAt: string;
  isAccepted: boolean;
  helpfulCount: number;
  helpfulByMe?: boolean;
  linkedRecipeId?: string;
}

export interface QuestionPost {
  id: string;
  title: string;
  body: string;
  tags: string[];
  authorName: string;
  authorRank: GuildRank;
  isMine: boolean;
  createdAt: string;
  brewContext?: {
    brewer: string;
    bean: string;
    ratio: string;
    timeLabel: string;
  };
  answers: QuestionAnswer[];
}

export interface WikiEditProposal {
  id: string;
  authorName: string;
  authorRank: GuildRank;
  summary: string;
  proposedText: string;
  status: '검토 대기' | '승인됨';
  createdAt: string;
}

export interface WikiSourceRef {
  label: string;
  type: '레시피' | '질문';
  refId: string;
}

export interface WikiArticle {
  id: string;
  category: string;
  title: string;
  summary: string;
  sections: { heading: string; body: string }[];
  formula?: { label: string; expression: string; note: string };
  updatedAt: string;
  updatedBy: string;
  sourceRefs: WikiSourceRef[];
  proposals: WikiEditProposal[];
}

export interface CostPreset {
  id: string;
  name: string;
  beanType: '생두 로스팅' | '원두 구매';
  basePricePerKg: number;
  roastLossPct: number;
  doseG: number;
  milkCost: number;
  syrupOrIceCost: number;
  cupPackagingCost: number;
  sellingPrice: number;
  includeVat: boolean;
  updatedAt: string;
}

export interface GuildProfile {
  nickname: string;
  roleTitle: '바리스타' | '로스터' | '카페 사장' | '홈카페';
  shopName: string;
  masterRecommended: boolean;
}
