import React from 'react';

interface WarmButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'icon';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

export const WarmButton: React.FC<WarmButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  children,
  className = '',
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[0.98] select-none cursor-pointer';

  const variants = {
    primary: 'bg-[#F5A623] hover:bg-[#EAA023] active:bg-[#D98200] text-[#2D261E] shadow-sm hover:shadow warm-glow-hover rounded-xl',
    secondary: 'bg-[#F2EDE4] hover:bg-[#E8E0D2] active:bg-[#DED4C4] text-[#2D261E] rounded-xl',
    outline: 'border border-[#EBE4D8] hover:border-[#D8CEBF] bg-white hover:bg-[#FAF6F0] text-[#2D261E] rounded-xl',
    ghost: 'hover:bg-[#F2EDE4]/60 text-[#2D261E] rounded-xl',
    icon: 'p-2 text-[#6E6559] hover:text-[#2D261E] hover:bg-[#F2EDE4]/60 rounded-full',
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5 gap-1.5',
    md: 'text-sm px-4 py-2.5 gap-2',
    lg: 'text-base px-6 py-3.5 gap-2.5 rounded-2xl',
  };

  const sizeClass = variant === 'icon' ? '' : sizes[size];

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizeClass} ${className}`}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </button>
  );
};

