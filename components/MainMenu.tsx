"use client";

import { useState } from "react";
import Game from "./Game";
import { useLang } from "./lang";

// Height of each building, in pixels
const towers = [90, 150, 110, 220, 130, 180, 100, 160, 120, 200, 95, 140];

export default function MainMenu() {
  const { lang, t, setLang } = useLang();
  const [message, setMessage] = useState("");
  const [playing, setPlaying] = useState(false);

  if (playing) return <Game onExit={() => setPlaying(false)} />;

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <section className="z-10 mx-auto w-full max-w-md px-6 pt-10">
        <h1 className="text-5xl font-extrabold leading-none">Kota Sentral</h1>
        <p className="mt-3 text-lg">{t("Your first year in the big city.", "Tahun pertama anda di bandar besar.")}</p>

        <div className="mt-8 flex flex-col gap-3">
          <button
            onClick={() => setPlaying(true)}
            className="rounded-lg bg-[#0F9D8A] py-4 text-lg font-bold text-[#14213D] focus-visible:outline-4 focus-visible:outline-[#F2A33C]"
          >
            {t("New game", "Permainan baharu")}
          </button>
          <button
            disabled
            className="rounded-lg border border-white/30 py-4 text-lg opacity-50"
          >
            {t("Continue (no saved game yet)", "Sambung (belum ada simpanan)")}
          </button>
          <button
            onClick={() => setLang(lang === "en" ? "ms" : "en")}
            className="rounded-lg border border-white/60 py-4 text-lg focus-visible:outline-4 focus-visible:outline-[#F2A33C]"
          >
            🌐 {lang === "en" ? "Bahasa Melayu" : "English"}
          </button>
        </div>

        <p role="status" className="mt-4 min-h-6 text-[#F2A33C]">{message}</p>
      </section>

      {/* City skyline with an elevated LRT line */}
      <div aria-hidden className="relative mt-auto h-64">
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-1">
          {towers.map((height, i) => (
            <div
              key={i}
              style={{
                height,
                backgroundImage:
                  "repeating-linear-gradient(transparent 0 10px, rgba(242,163,60,.35) 10px 14px)",
              }}
              className="flex-1 bg-[#25375f]"
            />
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-14 h-3 bg-[#8c96ad]" />
        <div className="train absolute bottom-[68px] left-0 h-8 w-44 rounded-r-2xl rounded-l-md border-b-8 border-[#D93A4A] bg-[#faf7f0]" />
        <div className="absolute inset-x-0 bottom-0 h-4 bg-[#0b1428]" />
      </div>
    </main>
  );
}
