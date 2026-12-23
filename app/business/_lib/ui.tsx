"use client";

import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import { FiX } from "react-icons/fi";
import type { Urgency } from "./model";

export const inputClass =
  "w-full rounded-lg border border-[#C9D2DF] bg-white px-3 py-2.5 text-[15px] text-[#14213D] outline-none placeholder:text-[#8A96A8] focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/20";

const variants = {
  primary: "bg-[#0066FF] text-white hover:bg-[#0052CC]",
  secondary: "border border-[#C9D2DF] bg-white text-[#14213D] hover:bg-[#F4F6F9]",
  danger: "text-[#C4221A] hover:bg-[#FDECEA]",
};

export function Button({ variant = "primary", className = "", ...props }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants }) {
  return (
    <button type="button" {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`} />
  );
}

/** ქართული სანომრე ნიშანი: პარკში მანქანას ნომრით ცნობენ და არა მოდელით */
export function Plate({ value }: { value: string }) {
  const text = /^[A-Z]{2}\d{3}[A-Z]{2}$/.test(value)
    ? `${value.slice(0, 2)}-${value.slice(2, 5)}-${value.slice(5)}` : value;
  return (
    <span className="inline-flex h-7 w-fit shrink-0 overflow-hidden rounded-[5px] border-[1.5px] border-[#14213D] bg-white align-middle">
      <span className="flex w-4 items-end justify-center bg-[#0B3FA8] pb-0.5 text-[8px] font-bold text-white" aria-hidden>GE</span>
      <span className="font-plate px-2 text-[17px] font-semibold leading-[25px] tracking-wide text-[#14213D] whitespace-nowrap">{text}</span>
    </span>
  );
}

const tones: Record<Urgency | "ok", string> = {
  late: "bg-[#FDECEA] text-[#A81C15]", soon: "bg-[#FFF3DC] text-[#8A4B00]",
  later: "bg-[#EDF1F6] text-[#46536A]", ok: "bg-[#E3F5EA] text-[#0B6B3A]",
};
export function Badge({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-block rounded-md px-2 py-0.5 text-[13px] font-semibold whitespace-nowrap ${tones[tone]}`}>{children}</span>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-[#14213D]">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[13px] text-[#5B687D]">{hint}</span>}
    </label>
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  return children ? <p role="alert" className="rounded-lg bg-[#FDECEA] px-3 py-2 text-sm text-[#A81C15]">{children}</p> : null;
}

export function PageHead({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[26px] font-bold leading-tight">{title}</h1>
        {note && <p className="mt-1 text-[15px] text-[#5B687D]">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[#B8C4D4] px-6 py-12 text-center">
      <p className="text-lg font-semibold">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-[15px] text-[#5B687D]">{text}</p>
      {children && <div className="mt-5 flex justify-center gap-2">{children}</div>}
    </div>
  );
}

/** ფორმა დიალოგში: onSubmit-ის შეცდომა ფორმაშივე ჩანს და შევსებული არ იკარგება */
export function FormDialog({ title, submit, onClose, onSubmit, footer, children }: {
  title: string; submit: string; onClose: () => void;
  onSubmit: (values: Record<string, string>) => Promise<void>;
  footer?: ReactNode; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(
      [...new FormData(event.currentTarget)].map(([k, v]) => [k, String(v).trim()]),
    );
    setBusy(true); setError("");
    try { await onSubmit(values); onClose(); }
    catch (e) { setError(e instanceof Error ? e.message : "შენახვა ვერ მოხერხდა"); setBusy(false); }
  }
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title}
      className="font-business m-auto w-[min(560px,calc(100vw-24px))] rounded-2xl p-0 text-[#14213D] backdrop:bg-[#14213D]/45">
      <form onSubmit={save} className="flex max-h-[88vh] flex-col">
        <div className="flex items-center justify-between border-b border-[#DDE3EC] px-5 py-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="დახურვა" className="grid size-11 place-items-center rounded-lg hover:bg-[#F4F6F9]"><FiX size={20} /></button>
        </div>
        <div className="space-y-4 overflow-y-auto px-5 py-5">{children}<ErrorText>{error}</ErrorText></div>
        <div className="flex items-center justify-between gap-2 border-t border-[#DDE3EC] px-5 py-3">
          <div>{footer}</div>
          <Button type="submit" disabled={busy}>{busy ? "ინახება..." : submit}</Button>
        </div>
      </form>
    </dialog>
  );
}

export const optionalNumber = (value?: string) => (value ? Number(value.replace(",", ".")) : undefined);
