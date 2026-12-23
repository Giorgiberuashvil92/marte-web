"use client";

import Image from "next/image";
import { FormEvent, ReactNode, useState } from "react";
import { api } from "./model";
import { useFleet } from "./store";
import { Button, ErrorText, Field, inputClass, Plate } from "./ui";

function Frame({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center gap-2 text-lg font-bold"><Image src="/logo.png" alt="" width={48} height={27} className="h-7 w-12 object-contain" />MARTE ბიზნესისთვის</div>
        <div className="my-auto w-full max-w-sm py-10">
          <h1 className="text-[28px] font-bold leading-tight">{title}</h1>
          <p className="mt-2 mb-7 text-[15px] text-[#5B687D]">{text}</p>
          {children}
        </div>
      </div>
      <div aria-hidden className="hidden flex-col justify-center gap-5 bg-[#0B3FA8] p-14 text-white lg:flex">
        {[["TB245KA", "ზეთის შეცვლა", "დარჩა 600 კმ"], ["GG718LM", "დაზღვევის ვადა", "9 დღეში"], ["RV032NA", "2 გადასახდელი ჯარიმა", "150 ₾"]].map(([plate, title, detail]) => (
          <div key={plate} className="flex items-center gap-5 border-b border-white/20 pb-5 text-lg">
            <Plate value={plate} /><span className="flex-1">{title}</span><span className="font-semibold">{detail}</span>
          </div>
        ))}
        <p className="mt-4 max-w-md text-2xl font-semibold leading-snug">მთელი ავტოპარკი ერთ გვერდზე: ჯარიმები, ხარჯები და რა როდის არის გასაკეთებელი.</p>
      </div>
    </div>
  );
}

function useSubmit(action: (values: Record<string, string>) => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(event.currentTarget)].map(([k, v]) => [k, String(v).trim()]));
    setBusy(true); setError("");
    try { await action(values); }
    catch (e) { setError(e instanceof Error ? e.message : "სცადეთ თავიდან"); }
    finally { setBusy(false); }
  };
  return { busy, error, submit };
}

function SignIn() {
  const { refresh } = useFleet();
  const [otp, setOtp] = useState<{ id: string; phone: string; mockCode?: string } | null>(null);
  const phone = useSubmit(async (v) => {
    const result = await api<{ id: string; mockCode?: string }>("/api/business-auth/start", "POST", { phone: v.phone });
    setOtp({ ...result, phone: v.phone });
  });
  const code = useSubmit(async (v) => {
    await api("/api/business-auth/verify", "POST", { otpId: otp?.id, code: v.code });
    await refresh();
  });
  if (!otp)
    return (
      <Frame title="შესვლა" text="შეიყვანეთ ტელეფონის ნომერი. კოდს SMS-ით გამოგიგზავნით.">
        <form key="phone" onSubmit={phone.submit} className="space-y-4">
          <Field label="ტელეფონი"><input name="phone" type="tel" required autoFocus autoComplete="tel" placeholder="5XX XX XX XX" className={inputClass} /></Field>
          <ErrorText>{phone.error}</ErrorText>
          <Button type="submit" disabled={phone.busy} className="w-full">კოდის მიღება</Button>
        </form>
      </Frame>
    );
  return (
    <Frame title="შეიყვანეთ კოდი" text={`კოდი გაიგზავნა ნომერზე ${otp.phone}. მოქმედებს 2 წუთი.`}>
      <form key="code" onSubmit={code.submit} className="space-y-4">
        <Field label="4-ციფრიანი კოდი"><input name="code" inputMode="numeric" autoComplete="one-time-code" required autoFocus maxLength={4} defaultValue={otp.mockCode} className={`${inputClass} text-xl tracking-[0.4em]`} /></Field>
        <ErrorText>{code.error}</ErrorText>
        <Button type="submit" disabled={code.busy} className="w-full">შესვლა</Button>
        <Button variant="secondary" onClick={() => setOtp(null)} className="w-full">სხვა ნომერი</Button>
      </form>
    </Frame>
  );
}

function CompanySetup() {
  const { refresh } = useFleet();
  const { busy, error, submit } = useSubmit(async (v) => {
    await api("company", "POST", { name: v.name, taxId: v.taxId });
    await refresh();
  });
  return (
    <Frame title="თქვენი კომპანია" text="ამის შემდეგ მანქანების დამატებას შეძლებთ.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="კომპანიის დასახელება"><input name="name" required maxLength={120} autoFocus className={inputClass} /></Field>
        <Field label="საიდენტიფიკაციო კოდი" hint="სავალდებულო არ არის"><input name="taxId" inputMode="numeric" className={inputClass} /></Field>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy} className="w-full">გაგრძელება</Button>
      </form>
    </Frame>
  );
}

export function Gate({ children }: { children: ReactNode }) {
  const { status, error, refresh } = useFleet();
  if (status === "loading") return <p role="status" className="grid min-h-dvh place-items-center text-[#5B687D]">იტვირთება...</p>;
  if (status === "signedOut") return <SignIn />;
  if (status === "noCompany") return <CompanySetup />;
  if (status === "error")
    return <div className="grid min-h-dvh place-content-center gap-4 px-6 text-center"><p>{error}</p><Button onClick={() => void refresh()}>თავიდან ცდა</Button></div>;
  return children;
}
