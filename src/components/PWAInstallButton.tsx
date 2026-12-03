import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Language } from '../types';

interface PWAInstallButtonProps {
  lang?: Language;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ lang = 'en' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#4B5320] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#3A4118] whitespace-nowrap shrink-0 dark:bg-[#FF9933] dark:text-[#0A1D37] dark:hover:bg-[#e68626]"
      >
        <Download className="h-3.5 w-3.5" />
        <span>{lang === 'hi' ? 'ऐप इंस्टॉल करें' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#141B29]">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Smartphone className="h-5 w-5 text-[#4B5320] dark:text-[#FF9933]" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {isIOS
                    ? lang === 'hi'
                      ? 'iPhone / iPad पर इंस्टॉल करें'
                      : 'Install on iPhone / iPad'
                    : lang === 'hi'
                    ? 'फ़ोन में ऐप इंस्टॉल करें'
                    : 'Install Army Prep App'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-300">
                <li>Tap the <strong>Share</strong> button in your Safari toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to launch directly like a native app.</li>
              </ol>
            ) : (
              <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                <p>
                  {lang === 'hi'
                    ? 'यह ऐप अब ऑफ़लाइन सपोर्ट के साथ PWA के रूप में तैयार है:'
                    : 'This app is now configured as an installable Progressive Web App with offline caching:'}
                </p>
                <ol className="list-decimal space-y-1.5 pl-5 text-xs sm:text-sm">
                  <li>
                    Open your Shared App URL directly in <strong>Chrome</strong> (outside the preview frame).
                  </li>
                  <li>
                    Tap the browser <strong>Install App</strong> icon or menu (⋮) →{' '}
                    <strong>Add to Home screen / Install app</strong>.
                  </li>
                  <li>
                    To package as a Play Store <strong>.apk</strong>, paste the Shared App URL into{' '}
                    <strong>PWABuilder</strong>.
                  </li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#4B5320] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3A4118] dark:bg-[#FF9933] dark:text-[#0A1D37]"
            >
              {lang === 'hi' ? 'ठीक है' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
