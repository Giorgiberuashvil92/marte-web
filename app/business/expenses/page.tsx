"use client";

import { useState } from "react";
import { FiChevronLeft, FiChevronRight, FiDownload, FiPlus, FiTrash2 } from "react-icons/fi";
import { ExpenseForm } from "../_lib/forms";
import { api, CATEGORIES, Category, day, money, monthName, shiftMonth, sum, today } from "../_lib/model";
import { useFleet } from "../_lib/store";
import { Button, Empty, ErrorText, inputClass, PageHead, Plate } from "../_lib/ui";

/** ციტატა + ფორმულად გაშვების თავიდან აცილება, თუ ტექსტი =, +, - ან @-ით იწყება */
const cell = (value: string | number) =>
  typeof value === "number" ? String(value) : `"${value.replace(/^[=+\-@\t]/, "'$&").replace(/"/g, '""')}"`;

export default function Expenses() {
  const { cars, expenses, refresh } = useFleet();
  const thisMonth = today().slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [carId, setCarId] = useState("");
  const [category, setCategory] = useState("");
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState("");
  const [error, setError] = useState("");

  const shown = expenses.filter((e) => e.date.startsWith(month) && (!carId || e.carId === carId) && (!category || e.category === category));
  const liters = shown.reduce((t, e) => t + (e.liters ?? 0), 0);
  const car = (id?: string) => cars.find((c) => c._id === id);
  const carLabel = (id?: string) => car(id)?.plate ?? (id ? "წაშლილი მანქანა" : "მთელი პარკი");

  async function remove(id: string) {
    if (removing !== id) return setRemoving(id);
    setError("");
    try { await api(`expenses/${id}`, "DELETE"); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "წაშლა ვერ მოხერხდა"); }
    finally { setRemoving(""); }
  }
  function download() {
    const rows = [["თარიღი", "მანქანა", "კატეგორია", "თანხა", "ლიტრი", "შენიშვნა"],
      ...shown.map((e) => [e.date, carLabel(e.carId), CATEGORIES[e.category], e.amount, e.liters ?? "", e.note ?? ""])];
    const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `marte-expenses-${month}.csv` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <PageHead title="ხარჯები">
        {shown.length > 0 && <Button variant="secondary" onClick={download}><FiDownload />Excel-ში ჩამოტვირთვა</Button>}
        <Button onClick={() => setAdding(true)}><FiPlus />ხარჯის დამატება</Button>
      </PageHead>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-lg border border-[#C9D2DF] bg-white">
          <button aria-label="წინა თვე" disabled={month <= shiftMonth(thisMonth, -11)} onClick={() => setMonth(shiftMonth(month, -1))} className="grid size-11 place-items-center disabled:opacity-30"><FiChevronLeft /></button>
          <span className="min-w-36 text-center text-[15px] font-semibold">{monthName(month)} {month.slice(0, 4)}</span>
          <button aria-label="შემდეგი თვე" disabled={month >= thisMonth} onClick={() => setMonth(shiftMonth(month, 1))} className="grid size-11 place-items-center disabled:opacity-30"><FiChevronRight /></button>
        </div>
        <select aria-label="მანქანა" value={carId} onChange={(e) => setCarId(e.target.value)} className={`${inputClass} !w-auto max-w-full`}><option value="">ყველა მანქანა</option>{cars.map((c) => <option key={c._id} value={c._id}>{c.plate} {c.make} {c.model}</option>)}</select>
        <select aria-label="კატეგორია" value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputClass} !w-auto`}><option value="">ყველა კატეგორია</option>{(Object.keys(CATEGORIES) as Category[]).map((c) => <option key={c} value={c}>{CATEGORIES[c]}</option>)}</select>
        <p className="ml-auto text-right"><span className="text-2xl font-bold">{money(sum(shown))}</span>{liters > 0 && <span className="block text-sm text-[#5B687D]">საწვავი {Math.round(liters)} ლ</span>}</p>
      </div>
      <ErrorText>{error}</ErrorText>
      {shown.length === 0 ? (
        <Empty title="ამ თვეში ხარჯი არ არის" text="ჩაწერეთ საწვავი, შეკეთება, პარკირება ან ნებისმიერი სხვა ხარჯი." />
      ) : (
        <ul className="divide-y divide-[#E8ECF2] rounded-xl bg-white">
          {shown.map((e) => (
            <li key={e._id} className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3 pr-2 pl-5">
              <span className="w-14 text-sm whitespace-nowrap text-[#5B687D]">{day(e.date)}</span>
              <span className="sm:w-36">{car(e.carId) ? <Plate value={car(e.carId)!.plate} /> : <span className="text-sm text-[#5B687D]">{carLabel(e.carId)}</span>}</span>
              <span className="min-w-0 flex-1 basis-40"><span className="text-[15px] font-medium">{CATEGORIES[e.category]}</span>{(e.note || e.liters) && <span className="block truncate text-sm text-[#5B687D]">{[e.liters && `${e.liters} ლ`, e.note].filter(Boolean).join(", ")}</span>}</span>
              <span className="font-semibold whitespace-nowrap">{money(e.amount)}</span>
              <Button variant="danger" aria-label="ხარჯის წაშლა" onClick={() => remove(e._id)} onBlur={() => setRemoving("")} className="px-3">{removing === e._id ? "წაიშალოს?" : <FiTrash2 />}</Button>
            </li>
          ))}
        </ul>
      )}
      {adding && <ExpenseForm onClose={() => setAdding(false)} />}
    </>
  );
}
