import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-10 border-t border-slate-200/80 bg-white/70 py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-1 px-4 sm:px-6">
        <p>© 2026 Ashutosh Mishra. All rights reserved.</p>
        <p>
          Portfolio:{' '}
          <a
            href="https://ashutosh-m.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-rose-600 underline-offset-2 hover:underline dark:text-rose-400"
          >
            https://ashutosh-m.vercel.app/
          </a>
        </p>
      </div>
    </footer>
  );
};
