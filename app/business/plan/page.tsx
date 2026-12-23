"use client";

import { useState } from "react";
import { FiCheck, FiPlus, FiTrash2 } from "react-icons/fi";
import { CompleteForm, TaskForm } from "../_lib/forms";
import { api, day, km, money, Task, taskState, Urgency } from "../_lib/model";
import { useFleet } from "../_lib/store";
import { Badge, Button, Empty, ErrorText, PageHead, Plate } from "../_lib/ui";

const GROUPS: [Urgency, string][] = [["late", "ვადაგადაცილებული"], ["soon", "ახლოვდება"], ["later", "მოგვიანებით"]];

export default function Plan() {
  const { cars, tasks, refresh } = useFleet();
  const [adding, setAdding] = useState(false);
  const [completing, setCompleting] = useState<Task | null>(null);
  const [removing, setRemoving] = useState("");
  const [error, setError] = useState("");
  const rows = tasks.map((task) => {
    const car = cars.find((c) => c._id === task.carId);
    return { task, car, state: taskState(task, car) };
  });
  const near = rows.filter((r) => r.state.urgency !== "later").reduce((t, r) => t + (r.task.estimatedCost ?? 0), 0);

  async function remove(id: string) {
    if (removing !== id) return setRemoving(id);
    setError("");
    try { await api(`tasks/${id}`, "DELETE"); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "წაშლა ვერ მოხერხდა"); }
    finally { setRemoving(""); }
  }

  return (
    <>
      <PageHead title="გეგმა" note={near ? `უახლოეს სამუშაოებს დაახლოებით ${money(near)} დასჭირდება` : "რა, როდის და რომელ მანქანას უნდა გაუკეთდეს"}>
        {cars.length > 0 && <Button onClick={() => setAdding(true)}><FiPlus />სამუშაოს დაგეგმვა</Button>}
      </PageHead>
      <ErrorText>{error}</ErrorText>
      {rows.length === 0 ? (
        <Empty title="დაგეგმილი არაფერია" text={cars.length ? "დაგეგმეთ ზეთის შეცვლა, საბურავები ან ტექდათვალიერება თარიღით ან გარბენით. ვადის მოახლოებისას მთავარ გვერდზე გამოჩნდება." : "ჯერ მანქანა დაამატეთ, შემდეგ კი მისი სერვისი დაგეგმეთ."} />
      ) : (
        <div className="space-y-7">
          {GROUPS.map(([urgency, title]) => {
            const group = rows.filter((r) => r.state.urgency === urgency);
            return group.length > 0 && (
              <section key={urgency}>
                <h2 className="mb-2 text-lg font-bold">{title} <span className="font-medium text-[#5B687D]">{group.length}</span></h2>
                <ul className="divide-y divide-[#E8ECF2] rounded-xl bg-white">
                  {group.map(({ task, car, state }) => (
                    <li key={task._id} className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3 pr-3 pl-5">
                      <span className="sm:w-36">{car && <Plate value={car.plate} />}</span>
                      <span className="min-w-0 flex-1 basis-44">
                        <span className="block font-medium">{task.title}</span>
                        <span className="block text-sm text-[#5B687D]">{[
                          task.dueDate && day(task.dueDate), task.dueMileage && km(task.dueMileage),
                          (task.repeatMonths || task.repeatKm) && `მეორდება: ${[task.repeatMonths && `${task.repeatMonths} თვეში`, task.repeatKm && km(task.repeatKm)].filter(Boolean).join(" ან ")}`,
                          task.estimatedCost && `დაახლ. ${money(task.estimatedCost)}`,
                        ].filter(Boolean).join(", ")}</span>
                      </span>
                      {urgency !== "later" && <Badge tone={urgency}>{state.label}</Badge>}
                      <span className="flex gap-1">
                        <Button variant="secondary" onClick={() => setCompleting(task)}><FiCheck />შესრულდა</Button>
                        <Button variant="danger" aria-label="სამუშაოს წაშლა" onClick={() => remove(task._id)} onBlur={() => setRemoving("")} className="px-3">{removing === task._id ? "წაიშალოს?" : <FiTrash2 />}</Button>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      {adding && <TaskForm onClose={() => setAdding(false)} />}
      {completing && <CompleteForm task={completing} car={cars.find((c) => c._id === completing.carId)} onClose={() => setCompleting(null)} />}
    </>
  );
}
