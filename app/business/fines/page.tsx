"use client";

import Link from "next/link";
import { useState } from "react";
import { FiRefreshCw } from "react-icons/fi";
import { api, day, money, sum } from "../_lib/model";
import { useFleet } from "../_lib/store";
import { Badge, Button, Empty, ErrorText, PageHead, Plate } from "../_lib/ui";

export default function Fines() {
  const { cars, fines, company, refresh } = useFleet();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const ready = cars.filter((c) => c.techPassport);
  const missing = cars.filter((c) => !c.techPassport);
  const failed = ready.filter((c) => c.finesError);
  const unpaid = fines.filter((f) => f.isPayable);

  async function checkAll() {
    setError(""); setMessage("");
    let recent = 0;
    try {
      // სათითაოდ: საპატრულოს სისტემას ერთდროულად ბევრ მოთხოვნას არ ვუგზავნით
      for (let i = 0; i < ready.length; i++) {
        setProgress({ done: i, total: ready.length });
        const result = await api<{ checked: boolean }>(`cars/${ready[i]._id}/check-fines`, "POST");
        if (!result.checked) recent++;
      }
      setMessage(recent === ready.length ? "ყველა მანქანა ბოლო 10 წუთში უკვე შემოწმდა." : `შემოწმდა ${ready.length - recent} მანქანა.`);
    } catch (e) { setError(e instanceof Error ? e.message : "შემოწმება ვერ მოხერხდა"); }
    finally { setProgress(null); await refresh(); }
  }

  return (
    <>
      <PageHead title="ჯარიმები" note={unpaid.length ? `${unpaid.length} გადასახდელი, სულ ${money(sum(unpaid))}` : "გადასახდელი ჯარიმა არ ჩანს"}>
        {company?.finesEnabled && ready.length > 0 && (
          <Button onClick={checkAll} disabled={!!progress}><FiRefreshCw className={progress ? "motion-safe:animate-spin" : ""} />{progress ? `მოწმდება ${progress.done + 1} / ${progress.total}` : "ყველას შემოწმება"}</Button>
        )}
      </PageHead>
      <div className="mb-4 space-y-3 empty:hidden">
        {!company?.finesEnabled && (
          <p className="rounded-xl bg-[#E8F0FF] px-5 py-4 text-[15px]">ჯარიმების შემოწმება თქვენს კომპანიას ჯერ არ აქვს გააქტიურებული. ჩასართავად <Link href="/contact" className="font-semibold text-[#0047B3] underline">დაგვიკავშირდით</Link>.</p>
        )}
        <ErrorText>{error}</ErrorText>
        {message && <p role="status" className="text-[15px] text-[#0B6B3A]">{message}</p>}
        {company?.finesEnabled && missing.length > 0 && (
          <p className="rounded-xl bg-[#FFF3DC] px-5 py-3 text-[15px]">{missing.length} მანქანას ტექპასპორტის ნომერი აკლია და არ მოწმდება. <Link href="/business/cars" className="font-semibold underline">შევსება</Link></p>
        )}
        {failed.map((car) => (
          <p key={car._id} className="flex flex-wrap items-center gap-3 rounded-xl bg-[#FDECEA] px-5 py-3 text-[15px] text-[#A81C15]"><Plate value={car.plate} />{car.finesError}</p>
        ))}
      </div>
      {fines.length === 0 ? (
        company?.finesEnabled && <Empty title="ჯარიმები არ არის" text={ready.length ? "ყოველ დილით 8 საათზე ყველა მანქანა ავტომატურად მოწმდება. შეგიძლიათ ახლაც შეამოწმოთ." : "შესამოწმებლად მანქანას ტექპასპორტის ნომერი დაუმატეთ."} />
      ) : (
        <ul className="divide-y divide-[#E8ECF2] rounded-xl bg-white">
          {fines.map((fine) => {
            const car = cars.find((c) => c._id === fine.carId);
            if (!car) return null;
            return (
              <li key={fine._id} className="grid gap-x-5 gap-y-2 px-5 py-4 sm:grid-cols-[130px_1fr_auto] sm:items-center">
                <Plate value={car.plate} />
                <div>
                  <p className="font-medium">{fine.article || "ჯარიმა"}</p>
                  <p className="text-sm text-[#5B687D]">{[day(fine.violationDate), fine.place, car.driverName, fine.number && `№ ${fine.number}`].filter(Boolean).join(", ")}</p>
                </div>
                <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
                  <span className="text-lg font-bold">{money(fine.amount)}</span>
                  {fine.isPayable ? <Badge tone="late">{fine.payUntil ? `გადასახდელია ${day(fine.payUntil)}-მდე` : "გადასახდელია"}</Badge> : <Badge tone="later">გადასახდელი არ არის</Badge>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
