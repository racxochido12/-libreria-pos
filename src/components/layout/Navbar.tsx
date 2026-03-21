import type { FC } from "react";

interface NavbarProps {
  title?: string;
}

export const Navbar: FC<NavbarProps> = ({ title = "Librería POS" }) => {
  return (
    <header className="flex shrink-0 items-center justify-between border-b border-slate-900/50 bg-gradient-to-r from-slate-900 to-slate-800 px-4 py-3 text-white shadow-md">
      <div className="flex items-center gap-2">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-sm font-bold"
          aria-hidden
        >
          B
        </span>
        <h1 className="text-base font-semibold tracking-tight md:text-lg">
          {title}
        </h1>
      </div>
      <div className="text-xs font-medium text-slate-300">
        Caja principal
      </div>
    </header>
  );
};

