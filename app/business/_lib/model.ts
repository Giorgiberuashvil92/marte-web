export type Category =
  | "fuel" | "service" | "tires" | "fine" | "insurance" | "parking" | "wash" | "other";

export interface Company {
  _id: string; name: string; taxId?: string; monthlyBudget: number;
  finesEnabled: boolean; carLimit: number;
}
export interface Car {
  _id: string; plate: string; make: string; model: string; year?: number;
  techPassport?: string; driverName?: string; driverPhone?: string; mileage?: number;
  insuranceUntil?: string; inspectionUntil?: string;
  finesCheckedAt?: string; finesError?: string;
}
export interface Fine {
  _id: string; carId: string; number?: string; article?: string; place?: string;
  amount: number; isPayable: boolean; violationDate?: string; payUntil?: string;
}
export interface Expense {
  _id: string; carId?: string; category: Category; amount: number; date: string;
  liters?: number; note?: string;
}
export interface Task {
  _id: string; carId: string; title: string; category: Category;
  dueDate?: string; dueMileage?: number; repeatMonths?: number; repeatKm?: number;
  estimatedCost?: number;
}

export const CATEGORIES: Record<Category, string> = {
  fuel: "საწვავი", service: "სერვისი და შეკეთება", tires: "საბურავები", fine: "ჯარიმა",
  insurance: "დაზღვევა", parking: "პარკირება", wash: "რეცხვა", other: "სხვა",
};

const MONTHS = ["იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი", "ივლისი",
  "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"];

export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tbilisi" });

export const money = (value: number) => {
  const [whole, cents] = (Math.round(value * 100) / 100).toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  return `${grouped}${cents === "00" ? "" : `.${cents}`}\u00a0₾`;
};
export const km = (value: number) =>
  `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0კმ`;

export const day = (iso?: string) => {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const year = y === Number(today().slice(0, 4)) ? "" : ` ${y}`;
  return `${d} ${MONTHS[m - 1].slice(0, 3)}${year}`;
};
export const monthName = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1];

export const shiftMonth = (ym: string, by: number) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};
export const daysUntil = (iso: string) =>
  Math.round((Date.parse(iso.slice(0, 10)) - Date.parse(today())) / 86_400_000);

export const sum = (items: { amount: number }[]) => items.reduce((t, i) => t + i.amount, 0);

export type Urgency = "late" | "soon" | "later";
const rank: Record<Urgency, number> = { late: 0, soon: 1, later: 2 };

const inDays = (days: number) =>
  days < 0 ? `${-days} დღით გადაცილდა` : days === 0 ? "დღეს" : `${days} დღეში`;

/** სამუშაო იმდენად სასწრაფოა, რამდენადაც მისი უახლოესი ზღვარი: თარიღი ან გარბენი */
export function taskState(task: Task, car?: Car): { urgency: Urgency; label: string } {
  const states: { urgency: Urgency; label: string }[] = [];
  if (task.dueDate) {
    const days = daysUntil(task.dueDate);
    states.push({
      urgency: days < 0 ? "late" : days <= 14 ? "soon" : "later",
      label: days <= 14 ? inDays(days) : day(task.dueDate),
    });
  }
  if (task.dueMileage) {
    const left = car?.mileage === undefined ? undefined : task.dueMileage - car.mileage;
    states.push(
      left === undefined
        ? { urgency: "later", label: `${km(task.dueMileage)}-ზე` }
        : {
            urgency: left < 0 ? "late" : left <= 1000 ? "soon" : "later",
            label: left < 0 ? `${km(-left)}-ით გადაცილდა` : `დარჩა ${km(left)}`,
          },
    );
  }
  return states.sort((a, b) => rank[a.urgency] - rank[b.urgency])[0] ?? { urgency: "later", label: "" };
}

export function documentState(until?: string): { urgency: Urgency; label: string } | null {
  if (!until) return null;
  const days = daysUntil(until);
  return {
    urgency: days < 0 ? "late" : days <= 30 ? "soon" : "later",
    label: days <= 30 ? inDays(days) : day(until),
  };
}

export interface Attention {
  key: string; car: Car; urgency: Urgency; title: string; detail: string; href: string;
}

export function attentionList(cars: Car[], fines: Fine[], tasks: Task[]): Attention[] {
  const items: Attention[] = [];
  for (const car of cars) {
    const unpaid = fines.filter((f) => f.carId === car._id && f.isPayable);
    if (unpaid.length)
      items.push({
        key: `fine-${car._id}`, car, urgency: "late",
        title: unpaid.length === 1 ? unpaid[0].article || "გადასახდელი ჯარიმა" : `${unpaid.length} გადასახდელი ჯარიმა`,
        detail: money(sum(unpaid)), href: "/business/fines",
      });
    for (const [until, title] of [
      [car.insuranceUntil, "დაზღვევის ვადა"],
      [car.inspectionUntil, "ტექდათვალიერების ვადა"],
    ] as const) {
      const state = documentState(until);
      if (state && state.urgency !== "later")
        items.push({ key: `${title}-${car._id}`, car, ...state, title, detail: state.label, href: "/business/cars" });
    }
  }
  for (const task of tasks) {
    const car = cars.find((c) => c._id === task.carId);
    if (!car) continue;
    const state = taskState(task, car);
    if (state.urgency !== "later")
      items.push({ key: task._id, car, ...state, title: task.title, detail: state.label, href: "/business/plan" });
  }
  return items.sort((a, b) => rank[a.urgency] - rank[b.urgency]);
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(path.startsWith("/") ? path : `/api/business/${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  }).catch(() => { throw new ApiError("ინტერნეტთან კავშირი შეამოწმეთ და სცადეთ თავიდან", 0); });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(data?.message) ? "შეამოწმეთ შევსებული ველები" : data?.message;
    throw new ApiError(message || "მოქმედება ვერ შესრულდა", response.status);
  }
  return data as T;
}
