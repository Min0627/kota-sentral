"use client";

import { useMemo, useState, type ComponentType } from "react";
import JobGame from "./JobGames";
import Kedai from "./Kedai";
import { Barista, Crew } from "./Kopitiam";
import Pejabat from "./Pejabat";
import { gold } from "./Workplace";
import { jobMs, useLang } from "./lang";

type Play = ComponentType<{ end: (score: number) => void; quit: () => void }>;

// Jobs that have a real workplace scene. The rest still use the old mini-games.
export const workplaces: Record<string, { place: string; icon: string; Play: Play; en: string; ms: string }> = {
  "Restaurant crew": { place: "Mamak Maju", icon: "🍽️", Play: Crew, en: "Take orders from the tables, collect drinks and food, and deliver them to the right table.", ms: "Ambil order dari meja, ambil air dan makanan, dan hantar ke meja yang betul." },
  Barista: { place: "Mamak Maju", icon: "☕", Play: Barista, en: "Make the drinks at the kopitiam counter exactly as ordered, then serve the customer.", ms: "Buat air di kaunter kopitiam tepat seperti order, kemudian hidang kepada pelanggan." },
  "Retail assistant": { place: "Kedai 24J", icon: "🛒", Play: Kedai, en: "Work the cashier counter: scan items, take payment, give the right change, and point customers to shelves.", ms: "Kerja di kaunter juruwang: imbas barang, terima bayaran, beri baki yang betul, dan tunjuk rak kepada pelanggan." },
  Accountant: { place: "Pejabat Akaun Maju", icon: "📒", Play: Pejabat, en: "Read the documents, record journal entries in the accounting app, then report cash and profit to your manager.", ms: "Baca dokumen, rekod catatan jurnal dalam aplikasi akaun, kemudian lapor tunai dan untung kepada pengurus anda." },
};

export default function Work({ job, pay, finish, close }: { job: string; pay: number; finish: (score: number) => void; close: () => void }) {
  const w = workplaces[job];
  const { t, tr } = useLang();
  const [stage, setStage] = useState<"intro" | "play" | "done">("intro");
  const [score, setScore] = useState(0);
  const onEnd = useMemo(() => (s: number) => { setScore(Math.max(0, Math.min(1, s))); setStage("done"); }, []);
  if (!w) return <JobGame job={job} pay={pay} finish={finish} close={close} />;
  const earned = Math.round(pay * score);
  if (stage === "play") {
    return (
      <div className="absolute inset-0 z-30 bg-[#cfe8f2] text-white">
        <w.Play end={onEnd} quit={close} />
      </div>
    );
  }
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 p-3 text-white">
      <div className="max-h-full w-full max-w-md overflow-y-auto rounded-3xl border-2 border-white/30 bg-[#1b546f] p-4 shadow-2xl">
        {stage === "intro" ? (
          <>
            <p className="text-center text-6xl">{w.icon}</p>
            <h2 className="mt-2 text-center text-2xl font-extrabold text-[#ffc933]">{tr(jobMs, job)}</h2>
            <p className="text-center text-sm opacity-80">📍 {w.place}</p>
            <p className="my-3 text-center">{t(w.en, w.ms)}</p>
            <p className="mb-4 text-center text-sm opacity-80">{t(`Full pay for this shift: RM${pay}`, `Gaji penuh untuk syif ini: RM${pay}`)}</p>
            <button className={`${gold} w-full`} onClick={() => setStage("play")}>{t("Start shift", "Mula syif")}</button>
            <button className="mt-2 w-full rounded-2xl border-2 border-white/30 py-2" onClick={close}>{t("Not now", "Bukan sekarang")}</button>
          </>
        ) : (
          <>
            <p className="text-center text-6xl">{score >= 0.8 ? "🌟" : score >= 0.5 ? "👍" : "💪"}</p>
            <h2 className="mt-2 text-center text-2xl font-extrabold text-[#ffc933]">{Math.round(score * 100)}%</h2>
            <p className="my-3 text-center">{t(`You earned RM${earned}.`, `Anda dapat RM${earned}.`)}</p>
            <button className={`${gold} w-full`} onClick={() => { finish(score); close(); }}>{t("Collect pay", "Ambil gaji")}</button>
          </>
        )}
      </div>
    </div>
  );
}
