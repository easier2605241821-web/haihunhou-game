export type ShardType = 'artifact' | 'history' | 'contradiction' | 'decoy';

export interface ShardTypeInfo {
  name: string;
  icon: string;
  color: string;
}

export interface Shard {
  id: number;
  text: string;
  type: ShardType;
  credibility: 'solid' | 'plausible' | 'decoy';
  profile?: {
    empathy?: number;
    skepticism?: number;
    literacy?: number;
    power?: number;
    openness?: number;
  };
}

export interface IdentityPair {
  identity: string;
  fact: string;
}

export interface MatchPair {
  left: string;
  right: string;
}

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface SortItem {
  id: string;
  name: string;
}

export interface FillBlank {
  before: string;
  after: string;
  answer: string;
  options: string[];
}

export interface Level {
  num: number;
  icon: string;
  title: string;
  artifact: string;
  artifactFull: string;
  location: string;
  intro: string;
  story: string;
  storyA?: string;
  storyB?: string;
  
  // Game setup
  puzzleType:
    | 'identity_connect'
    | 'match'
    | 'knowledge_quiz'
    | 'assemble_choice'
    | 'device_order'
    | 'ritual_quiz'
    | 'zhouchen_quiz'
    | 'gold_origin_quiz'
    | 'disciple_fill'
    | 'translation_task'
    | 'text_comparison';
  puzzleTitle: string;
  puzzleDesc: string;
  puzzleHint: string | null;
  
  // Special puzzle parameters
  identityPairs?: IdentityPair[];
  matchPairs?: MatchPair[];
  quizQuestions?: QuizQuestion[];
  sortItems?: SortItem[];
  correctOrder?: string[];
  ritualQuestions?: QuizQuestion[];
  zhouchenQuestions?: QuizQuestion[];
  goldOriginQuestions?: QuizQuestion[];
  disciplePairs?: { name: string; trait: string }[];
  fillBlanks?: FillBlank[];
  textCompQuestions?: QuizQuestion[];
  translationData?: {
    original: string;
    referenceTranslation: string;
    referenceCoreIdea: string;
  };

  // Shards Setup
  minKeep: number;
  maxKeep: number;
  shards: Shard[];
  
  // Pre-configured AI responses fallback as preset pathways
  aiBranches: {
    [key: string]: string[];
  };
  nextHint: string | null;
}

export interface GameProfile {
  empathy: number;
  skepticism: number;
  literacy: number;
  power: number;
  openness: number;
}

export interface GameState {
  currentLevel: number; // -1 for prologue/start, 0-8 for levels, 9 for finale
  phase: 'prologue' | 'discover' | 'info' | 'puzzle' | 'shards' | 'chat' | 'finale' | 'loading' | 'ending';
  profile: GameProfile;
  keptShards: { [levelIndex: number]: number[] }; // level index mapped to array of shard ids
  chatHistory: { [levelIndex: number]: { role: 'user' | 'assistant'; text: string }[] };
  hintCount: number;
  selectedFinalVerdict: 'guilty' | 'innocent' | 'doubt' | 'power' | null;
  selfieImage: string | null; // Raw or AI styled selfie
  customSelfieStyle: string; // 'none' | 'generating' | 'styled'
  aiCustomVerdict: string | null; // Streamed or fetched verdict text from Gemini
  aiVerdictLoading: boolean;
}
