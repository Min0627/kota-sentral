"use client";

import { useLang } from "./lang";
import "./ui.css";


export function PauseMenu({ go, money }: { go: (to: string) => void; money: number }) {
  const { lang, t, setLang } = useLang();
  const tiles = [
    ["📱", t("Jobs & Campus", "Kerja & Kampus"), "phone"],
    ["❓", t("How to play", "Cara main"), "help"],
    ["🏠", t("Main menu", "Menu utama"), "exit"],
  ];
  return (
    <div className="u-overlay z30">
      <div className="u-card wide">
        <div className="u-title l">
          <span>{t("Take a break", "Rehat sekejap")}</span>
          <span>RM{money.toFixed(2)}</span>
        </div>
        <div className="u-tiles">
          {tiles.map(([icon, label, to]) => (
            <button key={to} onClick={() => go(to)} className="u-tile">
              <span className="u-ic">{icon}</span>
              {label}
            </button>
          ))}
        </div>
        <button onClick={() => setLang(lang === "en" ? "ms" : "en")} className="u-tile wide">
          🌐 {lang === "en" ? "Tukar ke Bahasa Melayu" : "Switch to English"}
        </button>
        <button onClick={() => go("")} className="u-main w m4">{t("Resume", "Sambung main")}</button>
      </div>
    </div>
  );
}
