import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import BaseView from './components/BaseView';
import QuizView from './components/QuizView';
import Shop from './components/Shop';
import PixelButton from './components/PixelButton';
import { generateQuizContent, generateTts, getOfflineData } from './services/geminiService';
import { GameMode, PlayerState, QuizItem, ShopItem, RankTier } from './types';

// Define Consumable Items for the Poro
const SHOP_ITEMS: ShopItem[] = [
  { id: 'snack_s', name: '普羅餅乾', price: 20, emoji: '🍪', description: '基本的零食。(飽食+30)', type: 'FOOD', effectValue: 30 },
  { id: 'snack_l', name: '豪華套餐', price: 50, emoji: '🍔', description: '大餐一頓！(飽食+80)', type: 'FOOD', effectValue: 80 },
  { id: 'toy_ball', name: '毛線球', price: 30, emoji: '🧶', description: '普羅最愛的玩具。(心情+20)', type: 'TOY', effectValue: 20 },
  { id: 'toy_trophy', name: '迷你獎盃', price: 100, emoji: '🏆', description: '冠軍的感覺！(心情+50)', type: 'TOY', effectValue: 50 },
  { id: 'potion', name: '紅藥水', price: 150, emoji: '🧪', description: '完全恢復狀態！(全滿)', type: 'FOOD', effectValue: 100 },
];

// LCK Trivia Database
const LCK_TRIVIA = [
    "你知道嗎？Faker 是英雄聯盟史上唯一一位獲得 4 次世界冠軍的選手 (2013, 2015, 2016, 2023)。",
    "你知道嗎？Deft 的外號「羊駝」是因為他笑起來很像羊駝，而且他本人也承認這點。",
    "冷知識：ShowMaker 曾經說過「重鑄 LCK 榮光，我輩義不容辭」，這句話成為了經典名言。",
    "你知道嗎？Chovy 擁有恐怖的吃兵能力，經常在比賽 20 分鐘時就超越時間線的 CS 數。",
    "你知道嗎？BeryL 是著名的「原神哥」，他曾在奪冠後要求 Riot 製作類似愛莉希雅的造型。",
    "冷知識：Ambition 安掌門是從中路轉型打野最成功的案例之一，並在 SSG 奪下世界冠軍。",
    "你知道嗎？Peanut 因為外表可愛且打法兇悍，出道時被稱為「小花生」。",
    "冷知識：T1 的前身是 SKT T1，他們建立了英雄聯盟電競史上最強大的王朝。",
    "你知道嗎？Keria 以其深厚的角色池和輔助操作聞名，被粉絲稱為「歷天怪 (歷代級天才怪物)」。",
    "你知道嗎？LCK 的比賽風格通常以營運和視角控制著稱，與 LPL 的打架風格截然不同。"
];

const RANKS: RankTier[] = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];

const App: React.FC = () => {
  const [mode, setMode] = useState<GameMode>(GameMode.HOME);
  const [loading, setLoading] = useState(false);
  const [loadingTip, setLoadingTip] = useState("");
  const [questions, setQuestions] = useState<QuizItem[]>([]);
  
  const [player, setPlayer] = useState<PlayerState>(() => {
    const saved = localStorage.getItem('nexus_player_v3_poro');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            // Migration: Ensure history exists
            if (!parsed.history) parsed.history = [];
            // Migration: Ensure rank exists
            if (!parsed.rankTier) {
                parsed.rankTier = 'IRON';
                parsed.lp = 0;
            }
            return parsed;
        } catch (e) {
            console.error("Save file corrupted, resetting");
        }
    }
    return {
      gold: 100, // Start with some gold
      level: 1,
      xp: 0,
      xpToNextLevel: 100,
      rankTier: 'IRON',
      lp: 0,
      inventory: {},
      streak: 1,
      pet: {
          hunger: 50,
          happiness: 50
      },
      history: []
    };
  });

  useEffect(() => {
    localStorage.setItem('nexus_player_v3_poro', JSON.stringify(player));
  }, [player]);

  const startLesson = async () => {
    try {
        setLoading(true);
        // Pick a random trivia
        setLoadingTip(LCK_TRIVIA[Math.floor(Math.random() * LCK_TRIVIA.length)]);
    
        setMode(GameMode.LEARNING);
        setQuestions([]);
        
        const topics: ('vocab' | 'stream' | 'social')[] = ['vocab', 'stream', 'social'];
        const randomTopic = topics[Math.floor(Math.random() * topics.length)];
        
        // 1. Generate Text Content
        let newQuestions = await generateQuizContent(randomTopic);

        // Emergency safety: if service returns empty, assume connection/logic failure and force offline data
        if (!newQuestions || newQuestions.length === 0) {
            console.warn("Received empty questions, forcing offline data");
            newQuestions = getOfflineData();
        }
        
        if (newQuestions.length > 0) {
            // 2. Pre-load Audio for ALL questions before showing the game
            // This ensures instant playback when the user clicks the button
            await Promise.all(newQuestions.map(async (q) => {
                try {
                    const audioData = await generateTts(q.koreanText);
                    if (audioData) {
                        q.audioData = audioData;
                    }
                } catch (e) {
                    console.warn(`Failed to preload audio for ${q.koreanText}`);
                }
            }));
    
            setQuestions(newQuestions);
        }
    } catch (e) {
        console.error("Critical error starting lesson", e);
        // Absolute last resort
        setQuestions(getOfflineData());
    } finally {
        setLoading(false);
    }
  };

  const handleCancelLoading = () => {
      setLoading(false);
      setMode(GameMode.HOME);
  };

  const handleLessonComplete = (correctCount: number) => {
    const totalQuestions = questions.length || 3;
    const isPerfect = correctCount === totalQuestions;
    
    const xpGained = correctCount * 20;
    const goldGained = correctCount * 15 + 10; 

    // Rank / LP Logic
    let lpGained = 0;
    if (correctCount > 0) {
        lpGained = correctCount * 15; // Base LP
        if (isPerfect) lpGained += 10; // Perfect bonus
    } else {
        lpGained = -10; // Loss for 0 correct
    }

    // Add learned words to history (deduplicate based on korean text)
    const newLearnedWords = questions.map(q => ({
        id: q.id,
        korean: q.koreanText,
        pronunciation: q.pronunciation,
        meaning: q.correctAnswer, // Use translation
        timestamp: Date.now()
    }));

    setPlayer(prev => {
      // 1. Handle Poro XP & Level
      let newXp = prev.xp + xpGained;
      let newLevel = prev.level;
      let newXpToNext = prev.xpToNextLevel;

      if (newXp >= prev.xpToNextLevel) {
        newXp -= prev.xpToNextLevel;
        newLevel += 1;
        newXpToNext = Math.floor(prev.xpToNextLevel * 1.5);
      }

      // 2. Handle Summoner Rank (LP)
      let currentRankIndex = RANKS.indexOf(prev.rankTier);
      let newLp = prev.lp + lpGained;
      let newRank = prev.rankTier;

      // Promotion
      if (newLp >= 100) {
          if (currentRankIndex < RANKS.length - 1) {
              newRank = RANKS[currentRankIndex + 1];
              newLp = newLp - 100; // Carry over surplus? Or reset to 0? Let's carry over slightly or set to 0.
              // Common practice: start at 0 or small amount
              newLp = 0; 
          } else {
              // Cap at 100 for Challenger if we want, or let it stack. Let's cap at 999 for challenger.
              if (newRank === 'CHALLENGER') newLp = Math.min(999, newLp);
              else newLp = 100; // Cap max LP for non-challenger if stuck
          }
      } 
      // Demotion protection (simple)
      else if (newLp < 0) {
          if (currentRankIndex > 0) {
              newRank = RANKS[currentRankIndex - 1];
              newLp = 75; // Demoted to 75 LP of previous tier
          } else {
              newLp = 0; // Bottom of Iron
          }
      }

      // 3. Pet Status
      const newHunger = Math.max(0, prev.pet.hunger - 10);
      const newHappiness = Math.max(0, prev.pet.happiness - 5);
      
      // 4. Merge history
      const combinedHistory = [...(prev.history || []), ...newLearnedWords];
      const uniqueHistory = Array.from(new Map(combinedHistory.map(item => [item.korean, item])).values());

      return {
        ...prev,
        gold: prev.gold + goldGained,
        xp: newXp,
        level: newLevel,
        xpToNextLevel: newXpToNext,
        rankTier: newRank,
        lp: newLp,
        pet: {
            ...prev.pet,
            hunger: newHunger,
            happiness: newHappiness
        },
        history: uniqueHistory
      };
    });

    setMode(GameMode.HOME);
  };

  const buyItem = (item: ShopItem) => {
    if (player.gold >= item.price) {
      setPlayer(prev => ({
        ...prev,
        gold: prev.gold - item.price,
        inventory: {
            ...prev.inventory,
            [item.id]: (prev.inventory[item.id] || 0) + 1
        }
      }));
    }
  };

  const useItem = (itemId: string) => {
      setPlayer(prev => {
          const currentCount = prev.inventory[itemId] || 0;
          if (currentCount <= 0) return prev;

          const itemDef = SHOP_ITEMS.find(i => i.id === itemId);
          if (!itemDef) return prev;

          let newHunger = prev.pet.hunger;
          let newHappiness = prev.pet.happiness;

          if (itemId === 'potion') {
              newHunger = 100;
              newHappiness = 100;
          } else {
              if (itemDef.type === 'FOOD') {
                  newHunger = Math.min(100, newHunger + itemDef.effectValue);
              }
              if (itemDef.type === 'TOY') {
                  newHappiness = Math.min(100, newHappiness + itemDef.effectValue);
              }
          }

          const newInventory = { ...prev.inventory };
          newInventory[itemId] = currentCount - 1;
          if (newInventory[itemId] === 0) delete newInventory[itemId];

          return {
              ...prev,
              inventory: newInventory,
              pet: {
                  hunger: newHunger,
                  happiness: newHappiness
              }
          }
      });
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-full min-h-[400px] animate-fade-in p-4 text-center">
          <div className="text-6xl animate-spin mb-6">🌀</div>
          <p className="text-xl text-lck-blue animate-pulse font-bold mb-2">正在傳送至召喚峽谷...</p>
          <p className="text-sm text-gray-400 mb-8">正在下載語音包與分析對手數據...</p>
          
          {/* Trivia Section */}
          <div className="bg-lck-card border-2 border-lck-gold p-4 rounded max-w-xs mb-8 shadow-pixel">
              <p className="text-lck-gold text-sm font-bold mb-2 uppercase tracking-wider">Did you know?</p>
              <p className="text-white text-base leading-relaxed">
                  {loadingTip}
              </p>
          </div>

          <PixelButton onClick={handleCancelLoading} variant="danger" className="text-base">
             ❌ 中斷傳送
          </PixelButton>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="LCK 입문 완전 정복">
      
      {mode === GameMode.HOME && (
        <BaseView 
          playerState={player} 
          onStartLesson={startLesson} 
          onOpenShop={() => setMode(GameMode.SHOP)}
          onUseItem={useItem}
          shopItems={SHOP_ITEMS}
        />
      )}

      {mode === GameMode.LEARNING && questions.length > 0 && (
        <QuizView 
          questions={questions} 
          onComplete={handleLessonComplete} 
          onExit={() => setMode(GameMode.HOME)} 
        />
      )}

      {/* Legacy Error UI - Should theoretically never be reached now due to forced fallback */}
      {mode === GameMode.LEARNING && questions.length === 0 && !loading && (
        <div className="text-center p-6 border-2 border-red-500 bg-gray-900 animate-fade-in">
            <p className="mb-4 text-white text-lg">連線失敗。</p>
            <p className="mb-4 text-gray-400 text-sm">Nexus is destroying... please try again.</p>
            <PixelButton onClick={() => setMode(GameMode.HOME)} variant="neutral">返回基地</PixelButton>
        </div>
      )}

      {mode === GameMode.SHOP && (
        <Shop 
          items={SHOP_ITEMS} 
          playerState={player} 
          onBuy={buyItem} 
          onBack={() => setMode(GameMode.HOME)} 
        />
      )}

    </Layout>
  );
};

export default App;
