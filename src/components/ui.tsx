import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "soft" | "ghost" | "danger";
const styles: Record<Variant, string> = {
  primary: "bg-teal text-white hover:bg-teal/90",
  soft: "bg-mist text-teal hover:bg-mist/70",
  ghost: "bg-transparent text-teal hover:bg-mist",
  danger: "bg-transparent text-coral hover:bg-coral/10",
};

export function Button({ variant = "primary", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...p}
      className={`min-h-12 rounded-2xl px-5 font-semibold transition-colors active:scale-[0.98] disabled:opacity-50 focus-visible:outline focus-visible:outline-3 focus-visible:outline-orange ${styles[variant]} ${className}`}
    />
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 ${className}`}>{children}</div>;
}

export function Header({ title, onBack, backLabel, right }: { title: string; onBack?: () => void; backLabel: string; right?: ReactNode }) {
  return (
    <header className="mb-5 flex items-center gap-3">
      {onBack && (
        <Button variant="soft" onClick={onBack} aria-label={backLabel} className="px-4">
          ←
        </Button>
      )}
      <h1 className="flex-1 text-2xl font-bold text-teal">{title}</h1>
      {right}
    </header>
  );
}
