import { Loader2 } from 'lucide-react';

const Spinner = ({ size = 'md', label = '' }) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-7 w-7',
    lg: 'h-10 w-10',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-2.5">
      <Loader2
        className={`animate-spin text-indigo-600 ${sizeClasses[size] || sizeClasses.md}`}
      />
      {label && <p className="text-sm font-medium text-slate-500">{label}</p>}
    </div>
  );
};

export default Spinner;
