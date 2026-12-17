"use client";

import { useLang } from "./lang";

const overlay = "absolute inset-0 z-30 flex items-center justify-center bg-black/50 p-3 text-white";
const panel = "max-h-full w-full max-w-2xl touch-pan-y overflow-y-auto rounded-3xl border-2 border-white/30 bg-[#1b546f] p-4 shadow-2xl";
const gold = "rounded-2xl border-b-4 border-[#a86e00] bg-[#ffc933] px-5 py-3 font-bold text-[#4a2c00]";

export function PauseMenu({ go, money }: { go: (to: string) => void; money: number }) {
  const { lang, t, setLang } = useLang();
  const tiles = [
    ["📱", t("Jobs & Campus", "Kerja & Kampus"), "phone"],
    ["❓", t("How to play", "Cara main"), "help"],
    ["🏠", t("Main menu", "Menu utama"), "exit"],
  ];
  return (
    <div className={overlay}>
      <div className={panel}>
        <div className="mb-3 flex justify-between text-2xl font-extrabold text-[#ffc933]">
          <span>{t("Take a break", "Rehat sekejap")}</span>
          <span>RM{money.toFixed(2)}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map(([icon, label, to]) => (
            <button key={to} onClick={() => go(to)} className="rounded-2xl border-2 border-white/20 bg-[#24708f] py-5 font-bold">
              <span className="block text-3xl">{icon}</span>
              {label}
            </button>
          ))}
        </div>
        <button onClick={() => setLang(lang === "en" ? "ms" : "en")} className="mt-3 w-full rounded-2xl border-2 border-white/20 bg-[#24708f] py-3 font-bold">
          🌐 {lang === "en" ? "Tukar ke Bahasa Melayu" : "Switch to English"}
        </button>
        <button onClick={() => go("")} className={`${gold} mt-4 w-full`}>{t("Resume", "Sambung main")}</button>
      </div>
    </div>
  );
}
