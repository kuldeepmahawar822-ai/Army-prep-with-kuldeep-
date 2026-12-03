import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { Language } from '../types';

export const OfflineIndicator: React.FC<{ lang?: Language }> = ({ lang = 'en' }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="no-print fixed bottom-16 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-600 px-3 py-2 text-xs font-semibold text-white shadow-lg md:bottom-4">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>
        {lang === 'hi'
          ? 'ऑफ़लाइन मोड — सेव किया गया डेटा उपयोग हो रहा है'
          : 'Offline Mode — Cached study data is active'}
      </span>
    </div>
  );
};
