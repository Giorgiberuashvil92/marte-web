"use client";

import { useState } from "react";
import { FiPlus, FiSearch } from "react-icons/fi";
import { CarForm, ImportForm } from "../_lib/forms";
import { Car, documentState, km, money, sum } from "../_lib/model";
import { useFleet } from "../_lib/store";
import { Badge, Button, Empty, inputClass, PageHead, Plate } from "../_lib/ui";

const Until = ({ value }: { value?: string }) => {
  const state = documentState(value);
  if (!state) return <span className="text-[#5B687D]">არ არის მითითებული</span>;
  return state.urgency === "later" ? <span>{state.label}</span> : <Badge tone={state.urgency}>{state.label}</Badge>;
};

export default function Cars() {
  const { cars, fines, company } = useFleet();
  const [editing, setEditing] = useState<Car | "new" | "import" | null>(null);
  const [search, setSearch] = useState("");
  const query = search.toLowerCase().replace(/[-\s]/g, "");
  const shown = cars.filter((c) => [c.plate, c.make + c.model, c.driverName ?? ""].some((v) => v.toLowerCase().replace(/[-\s]/g, "").includes(query)));
  const unpaid = (car: Car) => sum(fines.filter((f) => f.carId === car._id && f.isPayable));

  return (
    <>
      <PageHead title="მანქანები" note={`${cars.length} მანქანა, ლიმიტი ${company?.carLimit}`}>
        <Button variant="secondary" onClick={() => setEditing("import")}>Excel-იდან ჩასმა</Button>
        <Button onClick={() => setEditing("new")}><FiPlus />მანქანის დამატება</Button>
      </PageHead>
      {cars.length === 0 ? (
        <Empty title="მანქანები ჯერ არ არის" text="დაამატეთ სათითაოდ ან ჩასვით მთელი სია Excel-იდან." />
      ) : (
        <>
          <label className="relative mb-4 block max-w-sm">
            <FiSearch className="absolute top-1/2 left-3 -translate-y-1/2 text-[#5B687D]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="ძებნა" placeholder="ნომერი, მოდელი ან მძღოლი" className={`${inputClass} pl-9`} />
          </label>
          {shown.length === 0 && <p className="py-8 text-[#5B687D]">„{search}“ ვერ მოიძებნა.</p>}

          <div className={`hidden overflow-x-auto rounded-xl bg-white md:block ${shown.length ? "" : "md:hidden"}`}>
            <table className="w-full text-left text-[15px]">
              <thead className="border-b border-[#DDE3EC] text-[13px] text-[#5B687D]"><tr>{["მანქანა", "მძღოლი", "გარბენი", "დაზღვევა", "ტექდათვალიერება", "ჯარიმები"].map((h) => <th key={h} className="px-5 py-3 font-medium whitespace-nowrap last:text-right">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-[#E8ECF2]">
                {shown.map((car) => (
                  <tr key={car._id} onClick={() => setEditing(car)} className="cursor-pointer hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3"><button className="flex items-center gap-3 text-left"><Plate value={car.plate} /><span>{car.make} {car.model}{car.year && <span className="text-[#5B687D]"> {car.year}</span>}</span></button></td>
                    <td className="px-5 py-3">{car.driverName || <span className="text-[#5B687D]">არ ჰყავს</span>}</td>
                    <td className="px-5 py-3 whitespace-nowrap">{car.mileage === undefined ? "" : km(car.mileage)}</td>
                    <td className="px-5 py-3 text-sm whitespace-nowrap"><Until value={car.insuranceUntil} /></td>
                    <td className="px-5 py-3 text-sm whitespace-nowrap"><Until value={car.inspectionUntil} /></td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">{unpaid(car) ? <Badge tone="late">{money(unpaid(car))}</Badge> : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-[#E8ECF2] rounded-xl bg-white md:hidden">
            {shown.map((car) => (
              <li key={car._id}><button onClick={() => setEditing(car)} className="w-full px-4 py-4 text-left">
                <span className="flex items-center justify-between"><Plate value={car.plate} />{unpaid(car) > 0 && <Badge tone="late">ჯარიმა {money(unpaid(car))}</Badge>}</span>
                <span className="mt-2 block font-medium">{car.make} {car.model} {car.year}</span>
                <span className="block text-sm text-[#5B687D]">{[car.driverName, car.mileage !== undefined && km(car.mileage)].filter(Boolean).join(", ")}</span>
              </button></li>
            ))}
          </ul>
        </>
      )}
      {editing === "import" ? <ImportForm onClose={() => setEditing(null)} />
        : editing && <CarForm car={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
