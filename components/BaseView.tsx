import React, { useState } from 'react';
import { PlayerState, ShopItem, RankTier } from '../types';
import PixelButton from './PixelButton';
import { playAudio, generateTts, initializeAudio } from '../services/geminiService';

interface BaseViewProps {
  playerState: PlayerState;
  onStartLesson: () => void;
  onOpenShop: () => void;
  onUseItem: (itemId: string) => void;
  shopItems: ShopItem[];
}

// Simple Pixel Poro SVG Component
const PixelPoro: React.FC<{ level: number, mood: 'happy' | 'sad' | 'neutral', className?: string }> = ({ level, mood, className = "w-28 h-28" }) => {
    const isBaby = level < 3;
    const isNormal = level >= 3 && level < 6;
    const isGentleman = level >= 6 && level < 10;
    const isKing = level >= 10;

    // Colors
    const fur = "#f0f0f0";
    const horns = "#5d4037";
    const tongue = "#ff8a80";
    const eye = "#1a1c2c";

    return (
        <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" shapeRendering="crispEdges" className={className}>
            {/* Shadow */}
            <rect x="3" y="13" width="10" height="2" fill="rgba(0,0,0,0.3)" />

            {/* Body Base (Roundish) */}
            <rect x="3" y="5" width="10" height="8" fill={fur} />
            <rect x="2" y="6" width="12" height="6" fill={fur} />
            
            {/* Horns */}
            <rect x="2" y="3" width="1" height="3" fill={horns} />
            <rect x="3" y="2" width="2" height="1" fill={horns} />
            <rect x="13" y="3" width="1" height="3" fill={horns} />
            <rect x="11" y="2" width="2" height="1" fill={horns} />

            {/* Face Features */}
            {/* Eyes */}
            <rect x="5" y="7" width="1" height="1" fill={eye} />
            <rect x="10" y="7" width="1" height="1" fill={eye} />

            {/* Tongue */}
            {mood !== 'sad' && (
                <>
                    <rect x="7" y="9" width="2" height="1" fill={tongue} />
                    <rect x="7" y="10" width="2" height="1" fill={tongue} opacity="0.6" />
                </>
            )}
             {mood === 'sad' && (
                 <rect x="7" y="10" width="2" height="1" fill={eye} opacity="0.5" />
             )}

            {/* Accessories based on Level (Evolution) */}
            
            {/* Level 1-2: Egg Shell / Diaper look? Just small plain poro */}
            {isBaby && (
                 <rect x="4" y="11" width="8" height="2" fill="#e0e0e0" /> // Shadow/Diaper
            )}

            {/* Level 6-9: Gentleman Mustache */}
            {isGentleman && (
                <>
                    <rect x="5" y="8" width="2" height="1" fill={eye} />
                    <rect x="9" y="8" width="2" height="1" fill={eye} />
                    <rect x="7" y="9" width="2" height="0" fill={eye} /> {/* Hide tongue start */}
                </>
            )}

            {/* Level 10+: Crown */}
            {isKing && (
                 <>
                    <rect x="5" y="1" width="6" height="2" fill="#ffd700" />
                    <rect x="5" y="2" width="1" height="2" fill="#ffd700" />
                    <rect x="10" y="2" width="1" height="2" fill="#ffd700" />
                    <rect x="4" y="1" width="1" height="1" fill="#ffd700" />
                    <rect x="11" y="1" width="1" height="1" fill="#ffd700" />
                    <rect x="8" y="0" width="1" height="1" fill="#eab308" />
                    {/* Mustache too */}
                    <rect x="5" y="8" width="2" height="1" fill={eye} />
                    <rect x="9" y="8" width="2" height="1" fill={eye} />
                 </>
            )}

            {/* Mood Particles */}
            {mood === 'happy' && (
                <rect x="13" y="5" width="1" height="1" fill="#ff69b4" className="animate-bounce" />
            )}
        </svg>
    );
}

const RankIcon: React.FC<{ tier: RankTier }> = ({ tier }) => {
    // Colors per tier
    const colors: Record<string, { main: string, light: string, dark: string }> = {
        IRON: { main: '#575757', light: '#787878', dark: '#3d3d3d' },
        BRONZE: { main: '#8c5134', light: '#a66342', dark: '#633722' },
        SILVER: { main: '#8ca5af', light: '#aabdc4', dark: '#5e7078' },
        GOLD: { main: '#e0c048', light: '#f2d974', dark: '#9c8326' },
        PLATINUM: { main: '#26a59a', light: '#4db6ac', dark: '#00796b' },
        EMERALD: { main: '#10b981', light: '#34d399', dark: '#059669' },
        DIAMOND: { main: '#3b82f6', light: '#60a5fa', dark: '#1d4ed8' },
        MASTER: { main: '#9333ea', light: '#a855f7', dark: '#6b21a8' },
        GRANDMASTER: { main: '#ef4444', light: '#f87171', dark: '#b91c1c' },
        CHALLENGER: { main: '#facc15', light: '#fde047', dark: '#b45309' }, // Blue/Gold mix usually, simplified here
    };

    const c = colors[tier] || colors.IRON;

    return (
        <svg width="64" height="64" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" shapeRendering="crispEdges">
             {/* Shield Base */}
             <rect x="4" y="2" width="8" height="1" fill={c.dark} />
             <rect x="3" y="3" width="10" height="6" fill={c.main} />
             <rect x="4" y="9" width="8" height="2" fill={c.main} />
             <rect x="5" y="11" width="6" height="2" fill={c.main} />
             <rect x="6" y="13" width="4" height="1" fill={c.main} />

             {/* Highlight */}
             <rect x="4" y="3" width="2" height="2" fill={c.light} opacity="0.5" />
             
             {/* Center Gem/Emblem */}
             <rect x="7" y="5" width="2" height="2" fill={c.light} />
             <rect x="7" y="7" width="2" height="1" fill={c.dark} />

             {/* Border */}
             <rect x="3" y="2" width="1" height="8" fill={c.dark} opacity="0.5" />
             <rect x="12" y="2" width="1" height="8" fill={c.dark} opacity="0.5" />
             <rect x="4" y="10" width="1" height="2" fill={c.dark} opacity="0.5" />
             <rect x="11" y="10" width="1" height="2" fill={c.dark} opacity="0.5" />
        </svg>
    )
}

const BaseView: React.FC<BaseViewProps> = ({ playerState, onStartLesson, onOpenShop, onUseItem, shopItems }) => {
  const [showHistory, setShowHistory] = useState(false);
  const [showEvolutionGuide, setShowEvolutionGuide] = useState(false);
  const [showRankGuide, setShowRankGuide] = useState(false);
  const [showInventoryHelp, setShowInventoryHelp] = useState(false);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);

  // Get unique items from inventory for display
  const inventoryCounts = playerState.inventory;
  const ownedItemIds = Object.keys(inventoryCounts);

  const getBarColor = (value: number) => {
    if (value > 70) return 'bg-emerald-500';
    if (value > 30) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getPoroMoodState = (): 'happy' | 'sad' | 'neutral' => {
    const avg = (playerState.pet.hunger + playerState.pet.happiness) / 2;
    if (playerState.pet.hunger < 20) return 'sad';
    if (avg > 80) return 'happy';
    return 'neutral';
  };

  const getEvolutionTitle = (level: number) => {
      if (level < 3) return "菜鳥普羅 (Baby)";
      if (level < 6) return "戰隊普羅 (Poro)";
      if (level < 10) return "紳士普羅 (Gentleman)";
      return "普羅王 (Poro King)";
  };

  const handlePlayHistoryAudio = async (text: string, id: string) => {
    if (loadingAudioId) return;
    
    // 1. CRITICAL: Initialize audio context SYNCHRONOUSLY in the click handler.
    const ctx = await initializeAudio();
    
    setLoadingAudioId(id);

    try {
        // 2. Then fetch the data (asynchronously)
        const audioBase64 = await generateTts(text);
        
        // 3. Play audio or fallback
        if (audioBase64) {
            await playAudio(audioBase64);
        } else {
             // Fallback: Browser Native TTS
             window.speechSynthesis.cancel(); // Clear any pending speech
             const utterance = new SpeechSynthesisUtterance(text);
             utterance.lang = 'ko-KR';
             window.speechSynthesis.speak(utterance);
        }
    } catch (e) {
        console.error("History Audio Error", e);
    } finally {
        setLoadingAudioId(null);
    }
  };

  return (
    <div className="space-y-8 pb-8 relative">
      {/* Evolution Guide Modal */}
      {showEvolutionGuide && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setShowEvolutionGuide(false)}>
            <div className="bg-lck-dark border-4 border-lck-gold p-6 w-full max-w-sm rounded-lg shadow-pixel max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6 border-b border-gray-700 pb-3">
                    <h4 className="text-lck-gold font-bold text-3xl">普羅進化圖鑑</h4>
                    <button onClick={() => setShowEvolutionGuide(false)} className="text-gray-400 hover:text-white text-2xl">✕</button>
                </div>
                <div className="space-y-6">
                    <div className="flex items-center gap-4 p-4 bg-gray-800 rounded border border-gray-700">
                        <div className="w-20 h-20 flex items-center justify-center bg-black/30 rounded">
                             <PixelPoro level={1} mood="neutral" className="w-full h-full" />
                        </div>
                        <div>
                            <div className="text-white font-bold text-xl">Lv 1-2 菜鳥普羅</div>
                            <div className="text-base text-gray-400">還在包尿布，需要細心照顧。</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-gray-800 rounded border border-gray-700">
                        <div className="w-20 h-20 flex items-center justify-center bg-black/30 rounded">
                             <PixelPoro level={4} mood="happy" className="w-full h-full" />
                        </div>
                        <div>
                            <div className="text-white font-bold text-xl">Lv 3-5 戰隊普羅</div>
                            <div className="text-base text-gray-400">可以上場比賽了！</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-gray-800 rounded border border-gray-700">
                        <div className="w-20 h-20 flex items-center justify-center bg-black/30 rounded">
                             <PixelPoro level={7} mood="neutral" className="w-full h-full" />
                        </div>
                        <div>
                            <div className="text-white font-bold text-xl">Lv 6-9 紳士普羅</div>
                            <div className="text-base text-gray-400">長出了紳士鬍，變得優雅。</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-gray-800 rounded border border-lck-gold bg-gradient-to-r from-gray-800 to-yellow-900/20">
                        <div className="w-20 h-20 flex items-center justify-center bg-black/30 rounded">
                             <PixelPoro level={11} mood="happy" className="w-full h-full" />
                        </div>
                        <div>
                            <div className="text-lck-gold font-bold text-xl">Lv 10+ 普羅王</div>
                            <div className="text-base text-yellow-200">傳說中的存在！</div>
                        </div>
                    </div>
                </div>
                <p className="text-center text-sm text-gray-500 mt-8">持續對戰獲取經驗值來進化！</p>
            </div>
         </div>
      )}

      {/* Rank Guide Modal */}
      {showRankGuide && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setShowRankGuide(false)}>
            <div className="bg-lck-dark border-4 border-lck-blue p-6 w-full max-w-sm rounded-lg shadow-pixel max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6 border-b border-gray-700 pb-3">
                    <h4 className="text-lck-blue font-bold text-3xl">召喚師牌位規則</h4>
                    <button onClick={() => setShowRankGuide(false)} className="text-gray-400 hover:text-white text-2xl">✕</button>
                </div>
                <div className="space-y-6 text-lg text-gray-300">
                    <div className="p-5 bg-gray-800 rounded border border-gray-700">
                        <h5 className="text-white font-bold mb-3 border-l-4 border-lck-win pl-3 text-xl">計分方式 (LP)</h5>
                        <ul className="space-y-2 list-disc list-inside text-base">
                            <li>每答對一題：<span className="text-lck-win">+15 LP</span></li>
                            <li>全部答對 (Perfect)：<span className="text-lck-gold">+10 Bonus LP</span></li>
                            <li>一題都沒對：<span className="text-lck-loss">-10 LP</span></li>
                        </ul>
                    </div>

                    <div className="p-5 bg-gray-800 rounded border border-gray-700">
                        <h5 className="text-white font-bold mb-3 border-l-4 border-lck-gold pl-3 text-xl">升階與降階</h5>
                        <div className="text-base space-y-3">
                            <p>當你的 LP 累積超過 <span className="text-white font-bold">100</span> 時，將會晉升到下一個牌位！</p>
                            <p>若 LP 歸零且持續落敗，將會掉落到上一個牌位。</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm text-center opacity-80 font-bold">
                        <span className="bg-gray-700 rounded p-2">IRON 鐵牌</span>
                        <span className="bg-gray-700 rounded p-2 text-orange-300">BRONZE 銅牌</span>
                        <span className="bg-gray-700 rounded p-2 text-gray-300">SILVER 銀牌</span>
                        <span className="bg-gray-700 rounded p-2 text-yellow-400">GOLD 金牌</span>
                        <span className="bg-gray-700 rounded p-2 text-teal-400">PLATINUM 白金</span>
                        <span className="bg-gray-700 rounded p-2 text-emerald-500">EMERALD 翡翠</span>
                        <span className="bg-gray-700 rounded p-2 text-blue-400">DIAMOND 鑽石</span>
                        <span className="bg-gray-700 rounded p-2 text-purple-400">MASTER 大師</span>
                    </div>
                </div>
            </div>
         </div>
      )}

      {/* Inventory Help Modal */}
      {showInventoryHelp && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setShowInventoryHelp(false)}>
            <div className="bg-lck-dark border-4 border-gray-500 p-6 w-full max-w-sm rounded-lg shadow-pixel" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6 border-b border-gray-700 pb-3">
                    <h4 className="text-white font-bold text-3xl">道具使用說明</h4>
                    <button onClick={() => setShowInventoryHelp(false)} className="text-gray-400 hover:text-white text-2xl">✕</button>
                </div>
                <div className="space-y-6 text-lg text-gray-300">
                    <p className="leading-relaxed">
                        在背包欄位中，<span className="text-lck-gold font-bold">直接點擊物品圖示</span> 即可餵食或與普羅玩耍。
                    </p>
                    <div className="flex gap-4 justify-center py-4">
                        <div className="text-center">
                            <div className="text-4xl mb-2">🍪</div>
                            <div className="text-green-400 text-sm">增加飽食度</div>
                        </div>
                         <div className="text-center">
                            <div className="text-4xl mb-2">🧶</div>
                            <div className="text-pink-400 text-sm">增加心情值</div>
                        </div>
                    </div>
                    <p className="text-base text-gray-500 text-center">讓普羅保持最佳狀態，快去試試看吧！</p>
                </div>
            </div>
         </div>
      )}

      {/* Stats Bar (Rank & Gold) */}
      <div className="flex justify-between items-center bg-lck-card border-4 border-gray-600 p-4 px-6 shadow-pixel">
        {/* Left: Rank */}
        <div className="flex items-center gap-4">
            <RankIcon tier={playerState.rankTier} />
            <div className="flex flex-col">
                <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-400 uppercase tracking-wider font-bold">Rank</span>
                    <button 
                        onClick={() => setShowRankGuide(true)}
                        className="w-5 h-5 bg-gray-700 hover:bg-lck-blue text-sm text-white rounded-full flex items-center justify-center border border-gray-500 transition-colors"
                    >
                        ?
                    </button>
                </div>
                <span className="text-2xl font-bold text-white leading-none mt-1">{playerState.rankTier}</span>
                <span className="text-sm text-lck-blue mt-1">{playerState.lp} LP</span>
            </div>
        </div>

        {/* Right: Gold */}
        <div className="flex flex-col items-end">
          <span className="text-sm text-gray-400 uppercase font-bold">Gold</span>
          <span className="text-4xl text-lck-gold flex items-center gap-2 leading-none mt-1">
            {playerState.gold} <span className="text-xl">G</span>
          </span>
        </div>
      </div>

      {/* Pet Room (Level & Status) */}
      <div className="bg-[#2d3342] p-8 border-4 border-gray-600 rounded-sm shadow-pixel relative overflow-hidden min-h-[380px] flex flex-col justify-between">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#000_2px,transparent_2px)] [background-size:20px_20px]"></div>
        
        {/* Poro Area */}
        <div className="relative z-10 flex flex-col items-center justify-center flex-grow mt-4">
             {/* Evolution Title Badge */}
             <div className="flex items-center gap-3 mb-8">
                 <div className="bg-lck-dark border-2 border-lck-gold px-5 py-2 rounded-full text-base text-lck-gold shadow-sm uppercase tracking-wider flex items-center gap-3">
                    <span className="font-bold">Lv.{playerState.level}</span>
                    <span className="opacity-50">|</span>
                    <span>{getEvolutionTitle(playerState.level)}</span>
                 </div>
                 <button 
                    onClick={() => setShowEvolutionGuide(true)}
                    className="bg-gray-700 text-white text-base w-7 h-7 rounded-full flex items-center justify-center border border-gray-500 hover:bg-lck-blue transition-colors"
                 >
                    ?
                 </button>
             </div>

            <div className="transform scale-150 hover:scale-125 transition-transform duration-300 cursor-pointer active:scale-110">
                <PixelPoro level={playerState.level} mood={getPoroMoodState()} className="w-32 h-32" />
            </div>
        </div>
        
        {/* Poro Stats */}
        <div className="relative z-10 mt-8 w-full space-y-5 max-w-[320px] mx-auto bg-black/20 p-5 rounded border border-black/10">
             {/* XP Bar */}
             <div>
                <div className="flex justify-between text-sm text-lck-blue mb-2 uppercase font-bold tracking-wider">
                    <span>Poro XP</span>
                    <span>{playerState.xp} / {playerState.xpToNextLevel}</span>
                </div>
                <div className="h-4 bg-gray-900 border border-gray-600">
                    <div className="h-full bg-lck-blue transition-all duration-500" style={{ width: `${Math.min(100, (playerState.xp / playerState.xpToNextLevel) * 100)}%` }}></div>
                </div>
             </div>

             <div className="grid grid-cols-2 gap-6">
                <div>
                    <div className="flex justify-between text-sm text-gray-300 mb-2">
                        <span>飽食度 <span className="text-white font-bold">{playerState.pet.hunger}%</span></span>
                    </div>
                    <div className="h-3 bg-gray-900 border border-gray-600">
                        <div className={`h-full transition-all duration-500 ${getBarColor(playerState.pet.hunger)}`} style={{ width: `${playerState.pet.hunger}%` }}></div>
                    </div>
                </div>
                <div>
                    <div className="flex justify-between text-sm text-gray-300 mb-2">
                        <span>心情 <span className="text-white font-bold">{playerState.pet.happiness}%</span></span>
                    </div>
                    <div className="h-3 bg-gray-900 border border-gray-600">
                        <div className={`h-full transition-all duration-500 ${getBarColor(playerState.pet.happiness)}`} style={{ width: `${playerState.pet.happiness}%` }}></div>
                    </div>
                </div>
             </div>
        </div>
      </div>

      {/* Inventory Quick Bar */}
      <div className="bg-lck-card p-6 border-4 border-gray-600">
        <div className="flex items-center gap-3 mb-4">
            <p className="text-base text-gray-400">背包物品</p>
            <button 
                onClick={() => setShowInventoryHelp(true)}
                className="w-6 h-6 bg-gray-700 hover:bg-lck-gold hover:text-black text-sm text-white rounded-full flex items-center justify-center border border-gray-500 transition-colors"
            >
                ?
            </button>
        </div>
        
        <div className="flex gap-4 overflow-x-auto pb-2 min-h-[80px]">
            {ownedItemIds.length === 0 && <span className="text-gray-500 text-lg italic pt-2 pl-2">空空如也...去溫泉商店逛逛？</span>}
            
            {ownedItemIds.map(id => {
                const itemDef = shopItems.find(i => i.id === id);
                if (!itemDef) return null;
                return (
                    <button 
                        key={id}
                        onClick={() => onUseItem(id)}
                        className="relative flex flex-col items-center justify-center bg-lck-dark border-2 border-gray-500 p-4 min-w-[80px] h-[80px] active:scale-95 transition-transform hover:border-lck-gold"
                    >
                        <span className="text-4xl">{itemDef.emoji}</span>
                        <span className="absolute bottom-0 right-0 bg-lck-gold text-black text-xs px-2 py-0.5 font-bold leading-tight rounded-tl-sm">
                            x{inventoryCounts[id]}
                        </span>
                    </button>
                )
            })}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-6 mt-4">
        <PixelButton onClick={onStartLesson} variant="primary" className="flex-1 py-6 border-lck-blue">
          <div className="flex flex-col items-center gap-2">
            <span className="text-2xl font-bold drop-shadow-md">⚔️ 積分對戰</span>
            <span className="text-base opacity-80">Ranked Game</span>
          </div>
        </PixelButton>
        
        <PixelButton onClick={onOpenShop} variant="gold" className="flex-1 border-yellow-700">
          <div className="flex flex-col items-center gap-2">
             <span className="text-2xl font-bold drop-shadow-md">💰 溫泉商店</span>
             <span className="text-base opacity-80 opacity-80">Base Shop</span>
          </div>
        </PixelButton>
      </div>

      {/* History / Notebook Section */}
      <div className="mt-10">
        <button 
            onClick={() => setShowHistory(!showHistory)}
            className="w-full bg-gray-800 border-2 border-gray-600 p-5 text-left flex justify-between items-center hover:bg-gray-700 active:translate-y-1 transition-all"
        >
            <span className="text-gray-200 font-bold text-xl">📘 歷史戰績 (已學單字)</span>
            <span className="text-lck-gold text-xl">{showHistory ? '▲ 收起' : '▼ 展開'}</span>
        </button>
        
        {showHistory && (
            <div className="bg-lck-card border-x-2 border-b-2 border-gray-600 p-4 max-h-[500px] overflow-y-auto custom-scrollbar">
                {playerState.history && playerState.history.length > 0 ? (
                    <div className="space-y-4">
                        {[...playerState.history].reverse().map((item) => (
                            <div key={item.id} className="bg-lck-dark p-5 border border-gray-700 flex justify-between items-center">
                                <div>
                                    <div className="flex items-baseline gap-4 mb-2">
                                        <span className="text-2xl text-white font-bold">{item.korean}</span>
                                        <span className="text-base text-lck-blue font-mono">{item.pronunciation}</span>
                                    </div>
                                    <p className="text-lg text-gray-400">{item.meaning}</p>
                                </div>
                                <button 
                                    onClick={() => handlePlayHistoryAudio(item.korean, item.id)}
                                    disabled={loadingAudioId === item.id}
                                    className="w-14 h-14 bg-gray-800 rounded-full border border-gray-600 flex items-center justify-center hover:bg-lck-blue hover:text-white text-lck-gold transition-colors active:scale-95 text-2xl"
                                >
                                    {loadingAudioId === item.id ? '⌛' : '🔊'}
                                </button>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center text-gray-500 py-10 text-lg">
                        尚未有對戰紀錄。<br/>快去打一場積分對戰吧！
                    </div>
                )}
            </div>
        )}
      </div>
    </div>
  );
};

export default BaseView;