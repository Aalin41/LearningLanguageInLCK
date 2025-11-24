import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
}

const Layout: React.FC<LayoutProps> = ({ children, title }) => {
  return (
    <div className="min-h-screen bg-[#1a1c2c] text-white font-pixel flex flex-col items-center p-4">
      <div className="w-full max-w-md">
        {/* Header / Nexus Status */}
        <header className="mb-8 border-b-4 border-lck-blue pb-6">
          <h1 className="text-4xl text-center text-lck-gold drop-shadow-[3px_3px_0_#000] tracking-wide leading-tight">
             {title || "LCK 입문 완전 정복"}
          </h1>
          <div className="text-center text-lck-blue text-2xl mt-3 animate-pulse font-bold tracking-widest">
             第一次追 LCK 就上手
          </div>
        </header>
        
        <main className="relative">
          {children}
        </main>

        {/* Footer Decorative */}
        <footer className="mt-16 text-center text-gray-500 text-base">
          <p>Powered by Gemini 2.5</p>
          <p>非 Riot Games 官方產品</p>
        </footer>
      </div>
    </div>
  );
};

export default Layout;