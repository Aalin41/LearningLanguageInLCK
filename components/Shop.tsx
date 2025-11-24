import React from 'react';
import { ShopItem, PlayerState } from '../types';
import PixelButton from './PixelButton';

interface ShopProps {
  items: ShopItem[];
  playerState: PlayerState;
  onBuy: (item: ShopItem) => void;
  onBack: () => void;
}

const Shop: React.FC<ShopProps> = ({ items, playerState, onBuy, onBack }) => {
  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-4xl text-lck-gold">普羅補給站</h2>
        <div className="text-3xl text-white bg-lck-card px-4 py-2 border border-gray-500">
          {playerState.gold} G
        </div>
      </div>

      <p className="text-base text-gray-400 mb-6">購買食物和玩具來照顧你的戰隊普羅！</p>

      <div className="grid gap-6 overflow-y-auto custom-scrollbar flex-grow">
        {items.map(item => {
          const canAfford = playerState.gold >= item.price;
          
          return (
            <div key={item.id} className="flex items-center bg-lck-card p-5 border-2 border-gray-600 shadow-pixel-sm">
              <div className="w-20 h-20 bg-lck-dark border-2 border-gray-700 flex items-center justify-center text-5xl mr-5 shrink-0">
                {item.emoji}
              </div>
              <div className="flex-grow">
                <h3 className="text-2xl text-lck-blue leading-none mb-3 font-bold">{item.name}</h3>
                <p className="text-base text-gray-400 leading-tight mb-3">{item.description}</p>
                <span className={`text-sm px-2 py-0.5 rounded ${item.type === 'FOOD' ? 'bg-green-900 text-green-300' : 'bg-pink-900 text-pink-300'}`}>
                    {item.type === 'FOOD' ? `飽食 +${item.effectValue}` : `心情 +${item.effectValue}`}
                </span>
              </div>
              <div className="ml-4 shrink-0">
                  <PixelButton 
                    onClick={() => onBuy(item)} 
                    disabled={!canAfford}
                    variant={canAfford ? 'gold' : 'neutral'}
                    className="px-5 py-4 text-lg"
                  >
                    {item.price}G
                  </PixelButton>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-auto pt-8">
        <PixelButton onClick={onBack} variant="neutral" className="w-full py-5 text-2xl">
          返回基地
        </PixelButton>
      </div>
    </div>
  );
};

export default Shop;