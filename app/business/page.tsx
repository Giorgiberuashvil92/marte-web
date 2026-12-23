"use client";

import Link from "next/link";
import { useState } from "react";
import { FiCheckCircle, FiPlus } from "react-icons/fi";
import { BudgetForm, CarForm, ExpenseForm, ImportForm } from "./_lib/forms";
import { attentionList, CATEGORIES, Category, money, monthName, shiftMonth, sum, today } from "./_lib/model";
import { useFleet } from "./_lib/store";
import { Badge, Button, Empty, PageHead, Plate } from "./_lib/ui";

export default function Overview() {
  const { cars, fines, expenses, tasks, company } = useFleet();
  const [dialog, setDialog] = useState<"car" | "import" | "expense" | "budget" | null>(null);
  const close = () => setDialog(null);

  const month = today().slice(0, 7);
  const items = attentionList(cars, fines, tasks);
  const current = expenses.filter((e) => e.date.startsWith(month));
  const spent = sum(current);
  const budget = company?.monthlyBudget ?? 0;
  const history = Array.from({ length: 6 }, (_, i) => {
    const ym = shiftMonth(month, i - 5);
    return { ym, total: sum(expenses.filter((e) => e.date.startsWith(ym))) };
  });
  const byCategory = (Object.keys(CATEGORIES) as Category[])
    .map((c) => ({ label: CATEGORIES[c], total: sum(current.filter((e) => e.category === c)) }))
    .filter((c) => c.total > 0).sort((a, b) => b.total - a.total);
  const byCar = cars
    .map((car) => ({ car, total: sum(current.filter((e) => e.carId === car._id)) }))
    .filter((r) => r.total > 0).sort((a, b) => b.total - a.total).slice(0, 5);

  return (
    <>
      <PageHead title="მთავარი" note={`${cars.length} მანქანა პარკში`}>
        {cars.length > 0 && <Button onClick={() => setDialog("expense")}><FiPlus />ხარჯის დამატება</Button>}
      </PageHead>

      {cars.length === 0 ? (
        <Empty title="დაამატეთ პირველი მანქანა" text="შემდეგ აქ გამოჩნდება, რომელ მანქანას სჭირდება ყურადღება და რამდენი იხარჯება.">
          <Button onClick={() => setDialog("car")}>მანქანის დამატება</Button>
          <Button variant="secondary" onClick={() => setDialog("import")}>Excel-იდან ჩასმა</Button>
        </Empty>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
          <section className="rounded-xl bg-white">
            <h2 className="flex items-center justify-between px-5 pt-5 pb-3 text-lg font-bold">მისახედია {items.length > 0 && <span className="text-[#5B687D]">{items.length}</span>}</h2>
            {items.length === 0 ? (
              <p className="flex items-center gap-3 px-5 pb-6 text-[15px] text-[#0B6B3A]"><FiCheckCircle size={20} />ვადაგასული და გადაუხდელი არაფერია.</p>
            ) : (
              <ul className="divide-y divide-[#E8ECF2]">
                {items.map((item) => (
                  <li key={item.key}>
                    <Link href={item.href} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 hover:bg-[#F8FAFC]">
                      <Plate value={item.car.plate} />
                      <span className="min-w-0 flex-1 basis-40">
                        <span className="block text-[15px] font-medium">{item.title}</span>
                        <span className="block text-[13px] text-[#5B687D]">{item.car.make} {item.car.model}{item.car.driverName && `, ${item.car.driverName}`}</span>
                      </span>
                      <Badge tone={item.urgency}>{item.detail}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-6 rounded-xl bg-white p-5">
            <div>
              <div className="flex items-baseline justify-between"><h2 className="text-lg font-bold">{monthName(month)}, ხარჯი</h2>
                <button onClick={() => setDialog("budget")} className="min-h-11 text-sm font-medium text-[#0057D9] hover:underline">{budget ? "ბიუჯეტის შეცვლა" : "ბიუჯეტის მითითება"}</button></div>
              <p className="text-[32px] font-bold leading-tight">{money(spent)}</p>
              {budget > 0 && (
                <>
                  <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#E3E9F1]"><div className={`h-full rounded-full ${spent > budget ? "bg-[#C4221A]" : "bg-[#0066FF]"}`} style={{ width: `${Math.min(100, (spent / budget) * 100)}%` }} /></div>
                  <p className={`mt-2 text-sm ${spent > budget ? "font-semibold text-[#A81C15]" : "text-[#5B687D]"}`}>
                    {spent > budget ? `ბიუჯეტს ${money(spent - budget)}-ით გადააჭარბა` : `დარჩენილია ${money(budget - spent)}, ბიუჯეტი ${money(budget)}`}
                  </p>
                </>
              )}
            </div>
            <MonthBars data={history} />
            {byCategory.length > 0 && <Rows title="რაზე დაიხარჯა" rows={byCategory.map((c) => ({ key: c.label, name: c.label, total: c.total }))} />}
            {byCar.length > 0 && <Rows title="ყველაზე ხარჯიანი მანქანები" rows={byCar.map(({ car, total }) => ({ key: car._id, name: <Plate value={car.plate} />, total }))} />}
          </section>
        </div>
      )}
      {dialog === "car" && <CarForm onClose={close} />}
      {dialog === "import" && <ImportForm onClose={close} />}
      {dialog === "expense" && <ExpenseForm onClose={close} />}
      {dialog === "budget" && <BudgetForm onClose={close} />}
    </>
  );
}

function Rows({ title, rows }: { title: string; rows: { key: string; name: React.ReactNode; total: number }[] }) {
  return (
    <div className="border-t border-[#E8ECF2] pt-4">
      <h3 className="mb-2 text-[15px] font-semibold">{title}</h3>
      <ul>{rows.map((r) => <li key={r.key} className="flex items-center justify-between py-1.5 text-[15px]"><span>{r.name}</span><span className="font-medium">{money(r.total)}</span></li>)}</ul>
    </div>
  );
}

function MonthBars({ data }: { data: { ym: string; total: number }[] }) {
  const [active, setActive] = useState<string | null>(null);
  const max = Math.max(...data.map((d) => d.total));
  if (!max) return null;
  const last = data[data.length - 1].ym;
  return (
    <div className="border-t border-[#E8ECF2] pt-4">
      <h3 className="mb-3 text-[15px] font-semibold">ბოლო 6 თვე</h3>
      <div className="grid grid-cols-6 border-b border-[#C9D2DF]" onMouseLeave={() => setActive(null)}>
        {data.map((d) => (
          <button key={d.ym} type="button" aria-label={`${monthName(d.ym)}: ${money(d.total)}`}
            onMouseEnter={() => setActive(d.ym)} onFocus={() => setActive(d.ym)} onBlur={() => setActive(null)} onClick={() => setActive(d.ym)}
            className="flex h-36 flex-col items-center justify-end">
            <span className={`mb-1 text-xs font-semibold whitespace-nowrap ${(active ?? last) === d.ym ? "" : "invisible"}`}>{money(Math.round(d.total))}</span>
            <span className={`w-6 rounded-t ${(active ?? last) === d.ym ? "bg-[#0066FF]" : "bg-[#8DB8FF]"}`} style={{ height: `${(d.total / max) * 110}px` }} />
          </button>
        ))}
      </div>
      <div className="grid grid-cols-6 pt-1.5 text-center text-xs text-[#5B687D]">{data.map((d) => <span key={d.ym}>{monthName(d.ym).slice(0, 3)}</span>)}</div>
    </div>
  );
}
