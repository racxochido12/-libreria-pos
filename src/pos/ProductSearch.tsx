import { useState } from "react";
import type { FC } from "react";

interface ProductSearchProps {
  onSearch(value: string): void;
  onScan(codigo: string): void;
  disabled?: boolean;
}

export const ProductSearch: FC<ProductSearchProps> = ({
  onSearch,
  onScan,
  disabled = false,
}) => {
  const [value, setValue] = useState("");

  const handleChange = (text: string) => {
    setValue(text);
    onSearch(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && value.trim() !== "") {
      onScan(value.trim());
      setValue("");
      onSearch("");
    }
  };

  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </span>
      <input
        type="text"
        placeholder="Buscar por título, autor, ISBN o código…"
        value={value}
        disabled={disabled}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={handleKeyDown}
        className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30 disabled:bg-slate-100"
        autoComplete="off"
        autoCapitalize="off"
      />
    </div>
  );
};
