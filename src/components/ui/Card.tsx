import type { FC, HTMLAttributes, ReactNode } from "react";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  title?: string;
  actions?: ReactNode;
};

export const Card: FC<CardProps> = ({
  children,
  title,
  actions,
  className = "",
  ...rest
}) => (
  <section
    className={`overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm ${className}`}
    {...rest}
  >
    {(title || actions) && (
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        {title && (
          <h2 className="text-sm font-semibold tracking-tight text-slate-800">
            {title}
          </h2>
        )}
        {actions}
      </header>
    )}
    <div className="p-4">{children}</div>
  </section>
);
