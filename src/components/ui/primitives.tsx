import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Button({ className, variant = "primary", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  const variants = { primary: "bg-[#b4e4df] text-[#09232a] hover:bg-[#d1f2ed]", secondary: "border border-[#46616c] bg-[#18313b] text-[#e6f0ef] hover:bg-[#24424c]", danger: "bg-red-600 text-white hover:bg-red-500", ghost: "bg-transparent text-[#d0e0e1] hover:bg-[#19313b]" };
  return <button className={cn("inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50", variants[variant], className)} {...props} />;
}
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) { return <div className={cn("rounded-xl border border-[#34515b] bg-[#102630] p-5", className)} {...props} />; }
export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) { return <input className={cn("w-full rounded-lg border border-[#46616c] bg-[#0a1d26] px-3 py-2 text-sm text-white outline-none placeholder:text-[#849fa7] focus:border-[#b4e4df]", className)} {...props} />; }
export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) { return <select className={cn("w-full rounded-lg border border-[#46616c] bg-[#0a1d26] px-3 py-2 text-sm text-white outline-none focus:border-[#b4e4df]", className)} {...props}>{children}</select>; }
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea className={cn("w-full rounded-lg border border-[#46616c] bg-[#0a1d26] px-3 py-2 text-sm text-white outline-none placeholder:text-[#849fa7] focus:border-[#b4e4df]", className)} {...props} />; }
export function Badge({ children, tone = "slate", className }: { children: ReactNode; tone?: "slate" | "green" | "yellow" | "red" | "blue"; className?: string }) {
  const tones = { slate: "bg-slate-700/70 text-slate-200", green: "bg-emerald-500/20 text-emerald-300", yellow: "bg-amber-500/20 text-amber-300", red: "bg-red-500/20 text-red-300", blue: "bg-blue-500/20 text-blue-300" };
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold", tones[tone], className)}>{children}</span>;
}
export function Table({ children }: { children: ReactNode }) { return <div className="overflow-x-auto"><table className="min-w-full text-left text-sm [&_td]:border-t [&_td]:border-slate-700/60 [&_td]:px-3 [&_td]:py-3 [&_th]:px-3 [&_th]:py-3 [&_th]:font-semibold [&_th]:text-slate-400">{children}</table></div>; }
