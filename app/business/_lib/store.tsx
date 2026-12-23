"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, ApiError, Car, Company, Expense, Fine, shiftMonth, Task, today } from "./model";

interface Data { cars: Car[]; fines: Fine[]; expenses: Expense[]; tasks: Task[] }
type Status = "loading" | "signedOut" | "noCompany" | "ready" | "error";

interface Store extends Data {
  status: Status; error: string; company: Company | null;
  /** თავიდან კითხულობს ყველაფერს, რაც ეკრანზე ჩანს */
  refresh: () => Promise<void>;
}

const empty: Data = { cars: [], fines: [], expenses: [], tasks: [] };
const Context = createContext<Store | null>(null);

export function useFleet() {
  const store = useContext(Context);
  if (!store) throw new Error("useFleet must be used inside FleetProvider");
  return store;
}

export function FleetProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState("");
  const [company, setCompany] = useState<Company | null>(null);
  const [data, setData] = useState<Data>(empty);

  const load = useCallback(async () => {
    const me = await api<{ company: Company | null }>("me");
    setCompany(me.company);
    if (!me.company) return setStatus("noCompany");
    const from = `${shiftMonth(today().slice(0, 7), -11)}-01`;
    const [cars, fines, expenses, tasks] = await Promise.all([
      api<Car[]>("cars"), api<Fine[]>("fines"),
      api<Expense[]>(`expenses?from=${from}`), api<Task[]>("tasks"),
    ]);
    setData({ cars, fines, expenses, tasks });
    setStatus("ready");
  }, []);

  const refresh = useCallback(async () => {
    try { await load(); }
    catch (e) {
      if (e instanceof ApiError && e.status === 401) { setData(empty); setCompany(null); return setStatus("signedOut"); }
      setError(e instanceof Error ? e.message : "ჩატვირთვა ვერ მოხერხდა");
      setStatus("error");
    }
  }, [load]);

  useEffect(() => { void refresh(); }, [refresh]);

  const value = useMemo(
    () => ({ ...data, status, error, company, refresh }),
    [data, status, error, company, refresh],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
