"use client";

import { useState } from "react";
import { api, ApiError, Car, CATEGORIES, Category, Task, today } from "./model";
import { useFleet } from "./store";
import { Button, Field, FormDialog, inputClass, optionalNumber } from "./ui";

function CarOptions() {
  const { cars } = useFleet();
  return cars.map((car) => (
    <option key={car._id} value={car._id}>{car.plate} {car.make} {car.model}{car.driverName ? `, ${car.driverName}` : ""}</option>
  ));
}
const CategoryOptions = () =>
  Object.entries(CATEGORIES).map(([value, label]) => <option key={value} value={value}>{label}</option>);

export function CarForm({ car, onClose }: { car?: Car; onClose: () => void }) {
  const { refresh } = useFleet();
  const [confirming, setConfirming] = useState(false);
  const [removeError, setRemoveError] = useState("");
  async function remove() {
    if (!confirming) return setConfirming(true);
    try { await api(`cars/${car!._id}`, "DELETE"); onClose(); await refresh(); }
    catch (e) { setRemoveError(e instanceof Error ? e.message : "წაშლა ვერ მოხერხდა"); }
  }
  return (
    <FormDialog title={car ? "მანქანის რედაქტირება" : "მანქანის დამატება"} submit={car ? "შენახვა" : "დამატება"} onClose={onClose}
      footer={car && <Button variant="danger" onClick={remove}>{confirming ? "დიახ, წაიშალოს" : "წაშლა"}</Button>}
      onSubmit={async (v) => {
        const body = { ...v, year: optionalNumber(v.year), mileage: optionalNumber(v.mileage) };
        await api(car ? `cars/${car._id}` : "cars", car ? "PATCH" : "POST", body);
        await refresh();
      }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="სახელმწიფო ნომერი"><input name="plate" required defaultValue={car?.plate} placeholder="AA-123-BB" className={`${inputClass} uppercase`} autoFocus={!car} /></Field>
        <Field label="ტექპასპორტის ნომერი" hint="საჭიროა ჯარიმების შესამოწმებლად"><input name="techPassport" defaultValue={car?.techPassport} className={inputClass} /></Field>
        <Field label="მარკა"><input name="make" required defaultValue={car?.make} placeholder="Toyota" className={inputClass} /></Field>
        <Field label="მოდელი"><input name="model" required defaultValue={car?.model} placeholder="Prius" className={inputClass} /></Field>
        <Field label="წელი"><input name="year" type="number" min={1900} max={2100} defaultValue={car?.year} className={inputClass} /></Field>
        <Field label="გარბენი, კმ"><input name="mileage" type="number" min={0} defaultValue={car?.mileage} className={inputClass} /></Field>
        <Field label="მძღოლი"><input name="driverName" defaultValue={car?.driverName} className={inputClass} /></Field>
        <Field label="მძღოლის ტელეფონი"><input name="driverPhone" type="tel" defaultValue={car?.driverPhone} className={inputClass} /></Field>
        <Field label="დაზღვევა მოქმედებს"><input name="insuranceUntil" type="date" defaultValue={car?.insuranceUntil} className={inputClass} /></Field>
        <Field label="ტექდათვალიერება მოქმედებს"><input name="inspectionUntil" type="date" defaultValue={car?.inspectionUntil} className={inputClass} /></Field>
      </div>
      {confirming && <p role="alert" className="text-sm text-[#A81C15]">{removeError || "მანქანა, მისი გეგმა და ჯარიმები სიიდან გაქრება. ხარჯები დარჩება."}</p>}
    </FormDialog>
  );
}

/** Excel-იდან დაკოპირებული სტრიქონები tab-ით იყოფა */
export function ImportForm({ onClose }: { onClose: () => void }) {
  const { refresh } = useFleet();
  const [rows, setRows] = useState("");
  return (
    <FormDialog title="რამდენიმე მანქანის დამატება" submit="დამატება" onClose={onClose}
      onSubmit={async () => {
        const lines = rows.split("\n").filter((line) => line.trim());
        if (!lines.length) throw new Error("ჩასვით მინიმუმ ერთი სტრიქონი");
        const failed: string[] = [];
        const reasons = new Set<string>();
        let added = 0;
        for (const line of lines) {
          const [plate = "", make = "", model = "", year, techPassport, driverName] =
            line.split(/\t|;/).map((cell) => cell.trim());
          try {
            await api("cars", "POST", { plate, make, model, year: optionalNumber(year), techPassport, driverName });
            added++;
          } catch (e) {
            // უკვე დამატებული მანქანა ხელახალ ჩასმაზე შეცდომა არ არის
            if (e instanceof ApiError && e.status === 409) continue;
            failed.push(line);
            reasons.add(e instanceof Error ? e.message : "უცნობი შეცდომა");
          }
        }
        await refresh();
        if (failed.length) {
          setRows(failed.join("\n"));
          throw new Error(`${added} დაემატა, ${failed.length} ვერ დაემატა და ველში დარჩა: ${[...reasons].join("; ")}`);
        }
      }}>
      <Field label="ჩასვით Excel-იდან დაკოპირებული სტრიქონები" hint="სვეტების რიგი: ნომერი, მარკა, მოდელი, წელი, ტექპასპორტი, მძღოლი. ბოლო სამი სავალდებულო არ არის.">
        <textarea rows={9} value={rows} onChange={(e) => setRows(e.target.value)} autoFocus className={`${inputClass} whitespace-pre`} placeholder={"AA123BB\tToyota\tPrius\t2018\tACX1234567\tგიორგი"} />
      </Field>
    </FormDialog>
  );
}

export function ExpenseForm({ onClose }: { onClose: () => void }) {
  const { refresh } = useFleet();
  const [category, setCategory] = useState<Category>("fuel");
  return (
    <FormDialog title="ხარჯის დამატება" submit="დამატება" onClose={onClose}
      onSubmit={async (v) => {
        await api("expenses", "POST", {
          carId: v.carId || undefined, category: v.category, amount: optionalNumber(v.amount),
          date: v.date, liters: optionalNumber(v.liters), note: v.note || undefined,
        });
        await refresh();
      }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="თანხა, ₾"><input name="amount" type="number" min="0.01" step="0.01" required autoFocus className={inputClass} /></Field>
        <Field label="თარიღი"><input name="date" type="date" required defaultValue={today()} className={inputClass} /></Field>
        <Field label="კატეგორია"><select name="category" value={category} onChange={(e) => setCategory(e.target.value as Category)} className={inputClass}><CategoryOptions /></select></Field>
        <Field label="მანქანა"><select name="carId" className={inputClass}><option value="">მთელი პარკი</option><CarOptions /></select></Field>
        {category === "fuel" && <Field label="ლიტრი"><input name="liters" type="number" min="0" step="0.01" className={inputClass} /></Field>}
      </div>
      <Field label="შენიშვნა"><input name="note" maxLength={300} className={inputClass} /></Field>
    </FormDialog>
  );
}

const PRESETS: { title: string; category: Category; repeatKm?: number; repeatMonths?: number }[] = [
  { title: "ზეთის შეცვლა", category: "service", repeatKm: 10000 },
  { title: "საბურავების შეცვლა", category: "tires", repeatMonths: 6 },
  { title: "ტექდათვალიერება", category: "service", repeatMonths: 12 },
  { title: "დაზღვევის განახლება", category: "insurance", repeatMonths: 12 },
];

export function TaskForm({ onClose }: { onClose: () => void }) {
  const { refresh } = useFleet();
  const [preset, setPreset] = useState<(typeof PRESETS)[number] | null>(null);
  return (
    <FormDialog title="სამუშაოს დაგეგმვა" submit="დაგეგმვა" onClose={onClose}
      onSubmit={async (v) => {
        if (!v.dueDate && !v.dueMileage) throw new Error("მიუთითეთ თარიღი ან გარბენი");
        await api("tasks", "POST", {
          carId: v.carId, title: v.title, category: v.category, dueDate: v.dueDate || undefined,
          dueMileage: optionalNumber(v.dueMileage), repeatMonths: optionalNumber(v.repeatMonths),
          repeatKm: optionalNumber(v.repeatKm), estimatedCost: optionalNumber(v.estimatedCost),
        });
        await refresh();
      }}>
      <Field label="მანქანა"><select name="carId" required className={inputClass}><CarOptions /></select></Field>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button key={p.title} type="button" aria-pressed={preset === p} onClick={() => setPreset(p)}
            className={`min-h-10 rounded-lg border px-3 text-sm font-medium ${preset === p ? "border-[#0066FF] bg-[#E8F0FF] text-[#0047B3]" : "border-[#C9D2DF] hover:bg-[#F4F6F9]"}`}>{p.title}</button>
        ))}
      </div>
      <div key={preset?.title} className="grid gap-4 sm:grid-cols-2">
        <Field label="სამუშაო"><input name="title" required maxLength={120} defaultValue={preset?.title} className={inputClass} /></Field>
        <Field label="კატეგორია"><select name="category" defaultValue={preset?.category ?? "service"} className={inputClass}><CategoryOptions /></select></Field>
        <Field label="როდის"><input name="dueDate" type="date" className={inputClass} /></Field>
        <Field label="ან რა გარბენზე, კმ"><input name="dueMileage" type="number" min="1" className={inputClass} /></Field>
        <Field label="მეორდება, თვეში ერთხელ" hint="მაგ. 6 = ყოველ 6 თვეში"><input name="repeatMonths" type="number" min="1" max="60" defaultValue={preset?.repeatMonths} className={inputClass} /></Field>
        <Field label="მეორდება, კმ-ში ერთხელ"><input name="repeatKm" type="number" min="100" defaultValue={preset?.repeatKm} className={inputClass} /></Field>
        <Field label="სავარაუდო ფასი, ₾"><input name="estimatedCost" type="number" min="0" step="0.01" className={inputClass} /></Field>
      </div>
    </FormDialog>
  );
}

export function CompleteForm({ task, car, onClose }: { task: Task; car?: Car; onClose: () => void }) {
  const { refresh } = useFleet();
  const repeats = task.repeatMonths || task.repeatKm;
  return (
    <FormDialog title={`${task.title}: შესრულდა`} submit="შესრულდა" onClose={onClose}
      onSubmit={async (v) => {
        await api(`tasks/${task._id}/complete`, "POST", { date: v.date, cost: optionalNumber(v.cost), mileage: optionalNumber(v.mileage) });
        await refresh();
      }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="თარიღი"><input name="date" type="date" required defaultValue={today()} className={inputClass} /></Field>
        <Field label="გადახდილი თანხა, ₾" hint="ავტომატურად ჩაიწერება ხარჯებში"><input name="cost" type="number" min="0" step="0.01" defaultValue={task.estimatedCost} className={inputClass} /></Field>
        <Field label="გარბენი, კმ"><input name="mileage" type="number" min="0" defaultValue={car?.mileage} className={inputClass} /></Field>
      </div>
      {repeats && <p className="text-sm text-[#5B687D]">შემდეგი ვადა ავტომატურად დაიგეგმება.</p>}
    </FormDialog>
  );
}

export function BudgetForm({ onClose }: { onClose: () => void }) {
  const { company, refresh } = useFleet();
  return (
    <FormDialog title="თვის ბიუჯეტი" submit="შენახვა" onClose={onClose}
      onSubmit={async (v) => { await api("company", "PATCH", { monthlyBudget: optionalNumber(v.monthlyBudget) ?? 0 }); await refresh(); }}>
      <Field label="რამდენის დახარჯვას გეგმავთ თვეში მთელ პარკზე, ₾"><input name="monthlyBudget" type="number" min="0" autoFocus defaultValue={company?.monthlyBudget || undefined} className={inputClass} /></Field>
    </FormDialog>
  );
}
