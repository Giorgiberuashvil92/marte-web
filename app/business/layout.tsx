import type { Metadata } from "next";
import { Barlow_Semi_Condensed } from "next/font/google";
import { Gate } from "./_lib/gate";
import { Shell } from "./_lib/shell";
import { FleetProvider } from "./_lib/store";

const plate = Barlow_Semi_Condensed({ variable: "--font-plate", subsets: ["latin"], weight: "600" });

export const metadata: Metadata = {
  title: "MARTE ბიზნესისთვის",
  description: "ავტოპარკის მართვა: მანქანები, ჯარიმები, ხარჯები და სერვისის გეგმა ერთ გვერდზე.",
};

export default function BusinessLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${plate.variable} font-business min-h-dvh bg-[#F4F6F9] text-[#14213D]`}>
      <FleetProvider><Gate><Shell>{children}</Shell></Gate></FleetProvider>
    </div>
  );
}
