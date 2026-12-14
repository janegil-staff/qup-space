// apps/web/src/components/PageHeader.js
export function PageHeader({ title, subtitle, actions, children }) {
  return (
    <header className="border-b border-line bg-panel px-6 py-5 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          {children}
          <h1 className="truncate text-xl font-semibold tracking-tight text-fg">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-fg-3">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
