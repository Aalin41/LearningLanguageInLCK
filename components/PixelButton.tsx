import React from 'react';

interface PixelButtonProps {
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  children: React.ReactNode;
  variant?: 'primary' | 'danger' | 'success' | 'neutral' | 'gold';
  disabled?: boolean;
  className?: string;
}

const PixelButton: React.FC<PixelButtonProps> = ({ onClick, children, variant = 'primary', disabled = false, className = '' }) => {
  const baseStyles = "relative px-6 py-3 font-pixel text-2xl uppercase transition-all transform active:translate-y-1 active:shadow-none border-2 border-black";
  
  const variants = {
    primary: "bg-lck-blue text-white shadow-[4px_4px_0px_0px_#0f172a] hover:bg-blue-400",
    danger: "bg-lck-loss text-white shadow-[4px_4px_0px_0px_#7f1d1d] hover:bg-red-400",
    success: "bg-lck-win text-white shadow-[4px_4px_0px_0px_#064e3b] hover:bg-emerald-400",
    neutral: "bg-gray-200 text-gray-800 shadow-[4px_4px_0px_0px_#4b5563] hover:bg-white",
    gold: "bg-lck-gold text-yellow-900 shadow-[4px_4px_0px_0px_#b45309] hover:bg-yellow-300",
  };

  const disabledStyles = "bg-gray-500 text-gray-300 shadow-none cursor-not-allowed translate-y-1";

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyles} ${disabled ? disabledStyles : variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

export default PixelButton;