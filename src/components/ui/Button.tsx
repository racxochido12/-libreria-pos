import type { ButtonHTMLAttributes, FC, ReactNode } from "react";

const variants = {
  primary:
    "bg-slate-800 text-white hover:bg-slate-900 focus-visible:ring-slate-500",
  success:
    "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-500",
  danger: "bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500",
  secondary:
    "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 focus-visible:ring-slate-400",
} as const;

type Variant = keyof typeof variants;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

export const Button: FC<ButtonProps> = ({
  variant = "primary",
  className = "",
  children,
  type = "button",
  ...rest
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 ${variants[variant]} ${className}`}
    {...rest}
  >
    {children}
  </button>
);
