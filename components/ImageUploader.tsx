
import React, { useRef } from 'react';

interface ImageUploaderProps {
  id: string;
  label: string;
  value: string | null;
  onUpload: (url: string) => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ id, label, value, onUpload }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        onUpload(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  return (
    <div 
      className={`relative group h-96 rounded-[2rem] border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center overflow-hidden shadow-inner
        ${value ? 'border-indigo-500/50 bg-dark-900' : 'border-gray-800 bg-dark-900/50 hover:border-indigo-500/50 hover:bg-dark-800/80'}
      `}
      onClick={handleClick}
    >
      <input 
        type="file" 
        ref={inputRef} 
        id={id} 
        className="hidden" 
        accept="image/*" 
        onChange={handleChange} 
      />
      
      {value ? (
        <>
          <img src={value} alt="Preview" className="w-full h-full object-contain p-4" />
          <div className="absolute inset-0 bg-dark-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
            <span className="text-white font-black text-xs uppercase tracking-widest bg-indigo-600 px-6 py-3 rounded-full border border-indigo-400 shadow-xl">
              Replace Image
            </span>
          </div>
        </>
      ) : (
        <div className="text-center p-8 space-y-4">
          <div className="w-20 h-20 mx-auto bg-dark-800 rounded-[1.5rem] shadow-xl border border-gray-700 flex items-center justify-center text-gray-500 group-hover:text-indigo-400 group-hover:scale-110 transition-all">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="space-y-1">
            <p className="text-gray-100 font-black tracking-tight">{label}</p>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">Drop PNG, JPG or SVG</p>
          </div>
        </div>
      )}
    </div>
  );
};
