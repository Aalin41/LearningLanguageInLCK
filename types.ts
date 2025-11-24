export enum GameMode {
  HOME = 'HOME',
  LEARNING = 'LEARNING',
  SHOP = 'SHOP',
}

export enum QuizType {
  VOCAB = 'VOCAB', // Simple word/slang matching
  LISTENING = 'LISTENING', // Audio clip of a "Streamer"
  READING = 'READING', // Social media post interpretation
}

export type RankTier = 'IRON' | 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'EMERALD' | 'DIAMOND' | 'MASTER' | 'GRANDMASTER' | 'CHALLENGER';

export interface QuizItem {
  id: string;
  type: QuizType;
  koreanText: string; // The word, sentence, or post
  pronunciation: string; // Romanization for beginners
  translation: string;
  options: string[]; // Multiple choice answers
  correctAnswer: string;
  audioData?: string; // Base64 audio for listening tasks
  context?: string; // e.g., "Used when a player misses a skillshot"
}

export interface LearnedWord {
  id: string;
  korean: string;
  pronunciation: string;
  meaning: string;
  timestamp: number;
}

export interface PlayerState {
  gold: number;
  // Poro Level (XP based)
  level: number;
  xp: number;
  xpToNextLevel: number;
  
  // Summoner Rank (Skill based)
  rankTier: RankTier;
  lp: number; // 0-100, promotes on overflow

  inventory: Record<string, number>; // Item ID -> Quantity
  streak: number;
  pet: {
    hunger: number; // 0-100 (100 is full)
    happiness: number; // 0-100 (100 is happy)
  };
  history: LearnedWord[]; // List of words encountered
}

export interface ShopItem {
  id: string;
  name: string;
  price: number;
  emoji: string;
  description: string;
  type: 'FOOD' | 'TOY';
  effectValue: number;
}