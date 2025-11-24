import { GoogleGenAI, Type, Modality } from "@google/genai";
import { QuizItem, QuizType } from "../types";

// Helper for audio decoding
const decode = (base64: string) => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

// Global context to prevent garbage collection
let globalAudioCtx: AudioContext | null = null;

const getAudioContext = () => {
  if (!globalAudioCtx) {
    globalAudioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  }
  return globalAudioCtx;
};

// EXPORTED HELPER: Call this immediately on button click
// CRITICAL: This must return the context so the UI knows it's ready
export const initializeAudio = async () => {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch (e) {
      console.warn("AudioContext resume failed", e);
    }
  }
  return ctx;
};

const decodeAudioData = async (
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> => {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
};

export const playAudio = async (base64Audio: string): Promise<void> => {
  if (!base64Audio) return;
  
  // Ensure context is ready. Even if initialized before, we check again.
  const ctx = await initializeAudio();

  try {
    const audioBuffer = await decodeAudioData(
      decode(base64Audio),
      ctx,
      24000,
      1
    );

    const source = ctx.createBufferSource();
    const outputNode = ctx.createGain();
    
    // Slightly boost volume
    outputNode.gain.value = 1.5;
    
    source.buffer = audioBuffer;
    source.connect(outputNode);
    outputNode.connect(ctx.destination);
    
    source.start(0);
    
    // Return a promise that resolves when audio finishes (optional, but good for UI)
    return new Promise((resolve) => {
      source.onended = () => resolve();
    });
    
  } catch (e) {
    console.error("Error playing audio", e);
    // If context is dead, kill it so it regenerates next time
    globalAudioCtx = null;
  }
};

// New function for on-demand TTS
export const generateTts = async (text: string): Promise<string | undefined> => {
  if (!process.env.API_KEY) return undefined;
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const ttsResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, 
          },
        },
      },
    });
    return ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) {
    console.warn("TTS Generation failed (using offline fallback later):", error);
    return undefined;
  }
};

// EXPANDED OFFLINE BACKUP DATA
const OFFLINE_DATA: QuizItem[] = [
  {
    id: 'off_1',
    type: QuizType.VOCAB,
    koreanText: '탑',
    pronunciation: 'Tap',
    translation: '上路',
    options: ['上路', '中路', '打野', '輔助'],
    correctAnswer: '上路',
    context: '召喚峽谷地圖最上方的一條路，通常由坦克或鬥士英雄擔任。'
  },
  {
    id: 'off_2',
    type: QuizType.VOCAB,
    koreanText: '미드',
    pronunciation: 'Mi-deu',
    translation: '中路',
    options: ['中路', '上路', '下路', '主堡'],
    correctAnswer: '中路',
    context: '地圖中間的路，兵線最短，通常是法師或刺客英雄與打野連動的關鍵位置。'
  },
  {
    id: 'off_3',
    type: QuizType.VOCAB,
    koreanText: '바론',
    pronunciation: 'Ba-ron',
    translation: '巴龍',
    options: ['巴龍', '小龍', '啾吉', '預示者'],
    correctAnswer: '巴龍',
    context: '納什男爵 (Baron Nashor)，擊殺後會給予全隊強大的 Buff，是逆轉遊戲的關鍵。'
  },
  {
    id: 'off_4',
    type: QuizType.VOCAB,
    koreanText: '한타',
    pronunciation: 'Han-ta',
    translation: '團戰',
    options: ['團戰', '對線', '回城', '插眼'],
    correctAnswer: '團戰',
    context: '韓文「一打 (One Hit)」的縮寫，指的是雙方隊伍的大規模 5v5 戰鬥。'
  },
  {
    id: 'off_5',
    type: QuizType.READING,
    koreanText: '나이스',
    pronunciation: 'Na-i-seu',
    translation: '漂亮 (Nice)',
    options: ['漂亮 (Nice)', '糟糕', '快逃', '小心'],
    correctAnswer: '漂亮 (Nice)',
    context: '隊友擊殺敵人或做出好操作時，韓國玩家最常喊的稱讚詞。'
  },
  {
    id: 'off_6',
    type: QuizType.LISTENING,
    koreanText: '펜타킬',
    pronunciation: 'Pen-ta-kil',
    translation: '五連殺',
    options: ['五連殺', '四連殺', '三連殺', '首殺'],
    correctAnswer: '五連殺',
    context: '一名玩家在短時間內連續擊殺敵方 5 名英雄，是遊戲中最高的榮耀。'
  },
  {
    id: 'off_7',
    type: QuizType.VOCAB,
    koreanText: '정글',
    pronunciation: 'Jeong-geul',
    translation: '打野',
    options: ['打野', '中路', '上路', '輔助'],
    correctAnswer: '打野',
    context: '穿梭於野區，負責控制地圖資源與支援各路的關鍵角色。'
  },
  {
    id: 'off_8',
    type: QuizType.VOCAB,
    koreanText: '원딜',
    pronunciation: 'Won-dil',
    translation: 'AD Carry (遠程輸出)',
    options: ['AD Carry', '輔助', '坦克', '法師'],
    correctAnswer: 'AD Carry',
    context: '原本是 One Deal (唯一的輸出) 的縮寫，現在指下路射手位。'
  },
  {
    id: 'off_9',
    type: QuizType.VOCAB,
    koreanText: '서폿',
    pronunciation: 'Seo-pot',
    translation: '輔助',
    options: ['輔助', '上路', '打野', '中路'],
    correctAnswer: '輔助',
    context: 'Support 的縮寫，負責保護隊友與提供視野。'
  },
  {
    id: 'off_10',
    type: QuizType.READING,
    koreanText: '갱',
    pronunciation: 'Gaeng',
    translation: 'Gank (突襲)',
    options: ['Gank (突襲)', '吃兵', '回城', '插眼'],
    correctAnswer: 'Gank (突襲)',
    context: 'Ganking 的簡稱，指打野介入線上攻擊敵人的行為。'
  },
  {
    id: 'off_11',
    type: QuizType.VOCAB,
    koreanText: '용',
    pronunciation: 'Yong',
    translation: '小龍',
    options: ['小龍', '巴龍', '野怪', '預示者'],
    correctAnswer: '小龍',
    context: '元素飛龍 (Dragon)，擊殺可獲得永久屬性加成。'
  },
  {
    id: 'off_12',
    type: QuizType.READING,
    koreanText: '캐리',
    pronunciation: 'Kae-ri',
    translation: 'Carry (凱瑞)',
    options: ['Carry (凱瑞)', '送頭', '掛機', '斷線'],
    correctAnswer: 'Carry (凱瑞)',
    context: '指某位玩家表現極佳，帶領隊伍獲得勝利。'
  },
  {
    id: 'off_13',
    type: QuizType.READING,
    koreanText: '트롤',
    pronunciation: 'Teu-rol',
    translation: 'Troll (戳/來亂的)',
    options: ['Troll (戳/來亂的)', '高手', '隊長', '教練'],
    correctAnswer: 'Troll (戳/來亂的)',
    context: '指故意送頭、干擾隊友遊戲體驗的惡意玩家。'
  },
  {
    id: 'off_14',
    type: QuizType.LISTENING,
    koreanText: '대박',
    pronunciation: 'Dae-bak',
    translation: '大發 (厲害/讚)',
    options: ['大發 (厲害/讚)', '完蛋', '可惜', '無聊'],
    correctAnswer: '大發 (厲害/讚)',
    context: '發生令人驚訝的好事或看到精彩操作時的感嘆詞。'
  },
  {
    id: 'off_15',
    type: QuizType.VOCAB,
    koreanText: '블루',
    pronunciation: 'Beul-lu',
    translation: '藍 Buff',
    options: ['藍 Buff', '紅 Buff', '河蟹', '啾吉'],
    correctAnswer: '藍 Buff',
    context: '藍色石像怪，擊殺後可獲得回魔與技能冷卻縮減。'
  }
];

// Helper: Get robust offline data without mutation side effects
export const getOfflineData = () => {
    return [...OFFLINE_DATA].sort(() => 0.5 - Math.random()).slice(0, 3);
};

export const generateQuizContent = async (topic: 'stream' | 'social' | 'vocab'): Promise<QuizItem[]> => {
  // If no API key, immediately fallback
  if (!process.env.API_KEY) {
    console.warn("No API Key found, using offline data.");
    return getOfflineData();
  }

  const modelId = "gemini-2.5-flash";

  let prompt = "";
  let type = QuizType.VOCAB;

  const baseInstruction = `
    You are an LCK Korean tutor for Taiwanese users (Traditional Chinese). 
    Target audience: Beginners who only know Romanization.
    
    CRITICAL RULES:
    1. 'koreanText' MUST be Hangul.
    2. 'pronunciation' MUST be Romanization.
    3. 'translation', 'wrong1', 'wrong2', 'wrong3' MUST BE TRADITIONAL CHINESE (繁體中文).
    4. DO NOT use Korean in the options/answers.
    5. 'context' MUST BE TRADITIONAL CHINESE explanation.
  `;

  if (topic === 'vocab') {
    prompt = `${baseInstruction}
    Generate 3 BASIC League of Legends terms used in Korea.
    Examples: Top (탑), Mid (미드), Blue (블루), Baron (바론).
    
    Return JSON array.`;
    type = QuizType.VOCAB;
  } else if (topic === 'social') {
    prompt = `${baseInstruction}
    Generate 3 SHORT (2-5 chars) slang words for LCK fans.
    Examples: Fighting (화이팅), Nice (나이스), GG (지지), Carry (캐리).
    
    Return JSON array.`;
    type = QuizType.READING;
  } else if (topic === 'stream') {
    prompt = `${baseInstruction}
    Generate 3 ONE-WORD exclamations used by gamers/streamers.
    Examples: Wow (와), Hull (헐), No (아니), Real? (진짜).
    
    Return JSON array.`;
    type = QuizType.LISTENING;
  }

  // Retry logic wrapper
  const fetchWithRetry = async (retries: number) => {
    for (let i = 0; i <= retries; i++) {
        try {
            // Re-initialize client inside try block to handle config errors safely
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            const response = await ai.models.generateContent({
                model: modelId,
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    // Set safety settings to BLOCK_NONE to prevent game terms like "kill" being flagged
                    safetySettings: [
                        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
                        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
                        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
                        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
                    ],
                    responseSchema: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                koreanText: { type: Type.STRING },
                                pronunciation: { type: Type.STRING, description: "Romanized pronunciation" },
                                translation: { type: Type.STRING, description: "Meaning in Traditional Chinese" },
                                wrong1: { type: Type.STRING, description: "Wrong meaning" },
                                wrong2: { type: Type.STRING, description: "Wrong meaning" },
                                wrong3: { type: Type.STRING, description: "Wrong meaning" },
                                context: { type: Type.STRING, description: "Brief explanation in Traditional Chinese" }
                            },
                            required: ["koreanText", "pronunciation", "translation", "wrong1", "wrong2", "wrong3", "context"]
                        }
                    }
                }
            });

            const data = JSON.parse(response.text || "[]");
            
            const quizItems = data.map((item: any) => ({
                id: Math.random().toString(36).substring(7),
                type: type,
                koreanText: item.koreanText,
                pronunciation: item.pronunciation,
                translation: item.translation,
                correctAnswer: item.translation,
                options: [item.translation, item.wrong1, item.wrong2, item.wrong3].sort(() => Math.random() - 0.5),
                context: item.context,
                audioData: undefined 
            }));

            if (!quizItems || quizItems.length === 0) {
                throw new Error("Gemini returned empty or invalid quiz items");
            }

            return quizItems;
        } catch (e) {
            if (i === retries) throw e;
            console.warn(`Attempt ${i + 1} failed, retrying...`);
            await new Promise(r => setTimeout(r, 1000)); // wait 1s before retry
        }
    }
  };

  try {
    const items = await fetchWithRetry(1); // Try twice total
    return items || getOfflineData();
  } catch (error) {
    console.warn("Gemini API Error (using fallback):", error);
    return getOfflineData();
  }
};
