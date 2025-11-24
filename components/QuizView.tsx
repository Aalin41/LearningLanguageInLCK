import React, { useState, useEffect } from 'react';
import { QuizItem, QuizType } from '../types';
import PixelButton from './PixelButton';
import { playAudio, generateTts } from '../services/geminiService';

interface QuizViewProps {
  questions: QuizItem[];
  onComplete: (correctCount: number) => void;
  onExit: () => void;
}

type Phase = 'STUDY' | 'QUIZ';

const QuizView: React.FC<QuizViewProps> = ({ questions, onComplete, onExit }) => {
  const [phase, setPhase] = useState<Phase>('STUDY');
  
  // Study Phase
  const [studyIndex, setStudyIndex] = useState(0);

  // Quiz Phase
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  
  // Audio State
  const [audioCache, setAudioCache] = useState<Record<string, string>>({});
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false); 

  // --- Audio Logic ---
  const handlePlayAudio = async (item: QuizItem) => {
    if (isLoadingAudio || isPlaying) return;
    
    // Visual feedback immediately
    setIsPlaying(true);

    try {
        // 1. Use pre-existing audio (if any)
        if (item.audioData) {
            await playAudio(item.audioData);
        }
        // 2. Use cached audio
        else if (audioCache[item.id]) {
            await playAudio(audioCache[item.id]);
        }
        // 3. Fetch new audio
        else {
            setIsLoadingAudio(true);
            const base64 = await generateTts(item.koreanText);
            if (base64) {
                setAudioCache(prev => ({...prev, [item.id]: base64}));
                await playAudio(base64);
            } else {
                // 4. FALLBACK: Browser Native TTS
                console.log("Using browser TTS fallback");
                window.speechSynthesis.cancel(); // Clear any existing speech
                const utterance = new SpeechSynthesisUtterance(item.koreanText);
                utterance.lang = 'ko-KR'; // Korean
                utterance.rate = 0.8; // Slightly slower
                
                // Wrap in promise to handle isPlaying state
                await new Promise<void>((resolve) => {
                    utterance.onend = () => resolve();
                    utterance.onerror = () => resolve();
                    window.speechSynthesis.speak(utterance);
                });
            }
            setIsLoadingAudio(false);
        }
    } catch (e) {
        console.error("Failed to load audio", e);
        setIsLoadingAudio(false);
    } finally {
        setIsPlaying(false);
    }
  };

  // --- Study Phase Logic ---
  const currentStudyItem = questions[studyIndex];

  const handleNextStudy = () => {
    if (studyIndex < questions.length - 1) {
      setStudyIndex(prev => prev + 1);
    } else {
      setPhase('QUIZ');
    }
  };

  // --- Quiz Phase Logic ---
  const currentQuestion = questions[quizIndex];

  const handleOptionClick = (option: string) => {
    if (isAnswered) return;
    
    setSelectedOption(option);
    setIsAnswered(true);
    
    if (option === currentQuestion.correctAnswer) {
      setScore(prev => prev + 1);
    }
  };

  const handleNextQuiz = () => {
    if (quizIndex < questions.length - 1) {
      setQuizIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      onComplete(score + (selectedOption === currentQuestion.correctAnswer ? 0 : 0)); 
    }
  };

  const handleFinish = () => {
    onComplete(score);
  }

  const getHeaderTitle = (type: QuizType) => {
    switch (type) {
      case QuizType.VOCAB: return "🧠 基礎單字";
      case QuizType.READING: return "📱 社群短語";
      case QuizType.LISTENING: return "🎧 聽力測驗";
      default: return "題目";
    }
  };

  // Render helper for Audio Button
  const renderAudioButton = (item: QuizItem, label: string = "聽發音", variant: 'neutral' | 'primary' = 'neutral') => {
    const isBusy = isLoadingAudio || isPlaying;
    return (
        <PixelButton 
            onClick={(e) => {
                e.stopPropagation();
                handlePlayAudio(item);
            }} 
            variant={variant}
            className={`py-4 px-8 text-lg rounded-full flex items-center gap-3 ${isBusy ? 'opacity-80 cursor-wait' : ''}`}
            disabled={isBusy}
        >
            {isLoadingAudio ? '⌛ 載入中...' : isPlaying ? '🔊 播放中...' : `🔊 ${label}`}
        </PixelButton>
    );
  };

  // --- Render: Study Mode ---
  if (phase === 'STUDY') {
      return (
        <div className="w-full max-w-md animate-fade-in">
            <div className="text-center mb-10">
                <h2 className="text-4xl text-lck-gold mb-3">英雄選擇 (BP)</h2>
                <p className="text-gray-400 text-lg">進度: {studyIndex + 1} / {questions.length}</p>
            </div>

            <div className="bg-lck-card border-4 border-lck-blue p-10 mb-10 shadow-pixel relative">
                <div className="absolute -top-5 left-1/2 transform -translate-x-1/2 bg-lck-dark border border-lck-blue px-8 py-2 text-lg text-lck-blue uppercase tracking-wider">
                    {getHeaderTitle(currentStudyItem.type)}
                </div>

                <div className="flex flex-col items-center gap-8 mt-6">
                    <h3 className="text-7xl text-white font-bold text-center leading-relaxed tracking-wider">
                        {currentStudyItem.koreanText}
                    </h3>

                    <p className="text-3xl text-lck-gold font-mono bg-gray-900 px-6 py-2 rounded border border-gray-700">
                        {currentStudyItem.pronunciation}
                    </p>

                    {renderAudioButton(currentStudyItem)}

                    <div className="w-full border-t border-gray-600 my-6"></div>

                    <div className="text-center">
                        <p className="text-gray-400 text-lg mb-3">意思是...</p>
                        <p className="text-4xl text-lck-win font-bold">{currentStudyItem.correctAnswer}</p>
                    </div>

                    <div className="bg-gray-800 p-6 rounded w-full text-lg text-gray-300 mt-6 border border-gray-600 leading-relaxed">
                        <span className="text-lck-blue font-bold block mb-3 text-xl">💡 新手筆記:</span>
                        {currentStudyItem.context}
                    </div>
                </div>
            </div>

            <PixelButton onClick={handleNextStudy} variant="primary" className="w-full text-2xl py-5">
                {studyIndex < questions.length - 1 ? "鎖定，下一位 >>" : "進入召喚峽谷 (測驗) ⚔️"}
            </PixelButton>
        </div>
      );
  }

  // --- Render: Quiz Mode ---
  return (
    <div className="w-full max-w-md animate-fade-in">
      <div className="flex justify-between items-center mb-8 text-lg text-gray-400">
        <span>Q: {quizIndex + 1} / {questions.length}</span>
        <span>Score: {score}</span>
      </div>

      <div className="bg-lck-card border-4 border-white p-10 mb-8 shadow-pixel relative min-h-[250px] flex flex-col justify-center items-center">
        <div className="absolute -top-5 left-6 bg-lck-blue px-4 py-1 text-base text-white uppercase tracking-wider">
          {getHeaderTitle(currentQuestion.type)}
        </div>

        <div className="text-center w-full">
            {currentQuestion.type === QuizType.LISTENING ? (
                 <div className="flex flex-col items-center gap-6">
                     <div 
                        className={`text-8xl cursor-pointer transition-all duration-200 ${isPlaying ? 'scale-110 text-lck-gold' : 'hover:scale-105'} ${isLoadingAudio ? 'animate-spin opacity-50' : ''}`} 
                        onClick={() => handlePlayAudio(currentQuestion)}
                     >
                        {isLoadingAudio ? '⌛' : isPlaying ? '🔊' : '🔇'}
                     </div>
                     <p className="text-base text-gray-400">{isPlaying ? '正在播放...' : '點擊圖示播放語音'}</p>
                     
                     <div className="mt-8 transition-opacity duration-500">
                        {isAnswered ? (
                            <div className="animate-fade-in">
                                <p className="text-5xl text-white mb-2">{currentQuestion.koreanText}</p>
                                <p className="text-2xl text-lck-gold font-mono">{currentQuestion.pronunciation}</p>
                            </div>
                        ) : (
                            <p className="text-3xl text-gray-500">???</p>
                        )}
                     </div>
                 </div>
            ) : (
                <div className="flex flex-col items-center">
                    <h3 className="text-6xl text-white leading-relaxed font-bold mb-6">
                        {currentQuestion.koreanText}
                    </h3>
                    <p className="text-3xl text-lck-gold font-mono bg-gray-900 px-5 py-2 rounded opacity-80">
                        {currentQuestion.pronunciation}
                    </p>
                </div>
            )}
        </div>
      </div>

      <div className="grid gap-5">
        {currentQuestion.options.map((option, idx) => {
          let variant: 'neutral' | 'success' | 'danger' = 'neutral';
          
          if (isAnswered) {
            if (option === currentQuestion.correctAnswer) variant = 'success';
            else if (option === selectedOption) variant = 'danger';
          }

          return (
            <PixelButton
              key={idx}
              onClick={() => handleOptionClick(option)}
              disabled={isAnswered}
              variant={variant}
              className={`text-left normal-case py-5 text-2xl ${isAnswered && option !== currentQuestion.correctAnswer && option !== selectedOption ? 'opacity-50' : ''}`}
            >
              {option}
            </PixelButton>
          );
        })}
      </div>

      {isAnswered && (
        <div className="mt-10 animate-fade-in">
          {currentQuestion.type !== QuizType.LISTENING && (
               <div className="flex justify-center mb-6">
                   {renderAudioButton(currentQuestion, "再聽一次", "neutral")}
               </div>
          )}

          <div className="bg-gray-800 p-6 border-l-4 border-lck-gold text-lg text-gray-300 mb-8 leading-relaxed">
             <span className="text-lck-gold font-bold block mb-3 text-xl">💡 教練講評:</span>
             {currentQuestion.context}
          </div>
          
          <PixelButton 
            onClick={quizIndex === questions.length - 1 ? handleFinish : handleNextQuiz} 
            variant="primary" 
            className="w-full text-2xl py-5"
          >
            {quizIndex === questions.length - 1 ? "查看結算畫面" : "下一題 >>"}
          </PixelButton>
        </div>
      )}
    </div>
  );
};

export default QuizView;