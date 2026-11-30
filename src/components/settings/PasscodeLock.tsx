import React, { useState } from 'react';

interface Props {
  onUnlock: () => void;
}

export const PasscodeLock: React.FC<Props> = ({ onUnlock }) => {
  const [code, setCode] = useState('');

  const handlePress = (digit: string) => {
    const newCode = code + digit;
    setCode(newCode);
    if (newCode.length === 4) {
      if (newCode === '1234') onUnlock();
      else setCode('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-surface">
      <h2 className="text-2xl font-bold mb-8">Enter Passcode</h2>
      <div className="flex gap-4 mb-8">
        {[...Array(4)].map((_, i) => (
          <div key={i} className={`w-4 h-4 rounded-full ${i < code.length ? 'bg-accent' : 'bg-border'}`} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => (
          <button key={d} onClick={() => handlePress(d.toString())} className="w-16 h-16 rounded-full bg-surface-raised text-xl font-bold">
            {d}
          </button>
        ))}
      </div>
    </div>
  );
};
