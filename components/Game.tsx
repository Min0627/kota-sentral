"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Canvas } from "@react-three/fiber";
import City, { places } from "./City";
import Markers, { icons } from "./Markers";
import Atmosphere from "./Sky";
import Player, { type Input } from "./Player";
import Phone, { jobLevel, jobs, useLife, type Save } from "./Life";
import { PauseMenu } from "./Screens";
import Work, { workplaces } from "./Work";
import { useLang } from "./lang";

const pill = "rounded-full border-2 border-white/30 bg-[#14455c] font-bold text-white shadow-lg";
const dark = "border-2 border-[#3a6f90] bg-[#0f2f4a]/90 text-white shadow-lg backdrop-blur-sm";
const round = `${dark} grid h-12 w-12 place-items-center rounded-full text-xl`;
const gold = "rounded-full border-2 border-[#ffe9a8] bg-[#ffc933] px-4 py-2 font-extrabold text-[#4a2c00] shadow-lg";
const DAYS: [string, string][] = [["Monday", "Isnin"], ["Tuesday", "Selasa"], ["Wednesday", "Rabu"], ["Thursday", "Khamis"], ["Friday", "Jumaat"], ["Saturday", "Sabtu"], ["Sunday", "Ahad"]];
const GOAL = 100; // daily pay goal in RM
const SHIFTS = 3; // shifts to work each day
const clamp = (v: number, hi = 100) => Math.max(0, Math.min(hi, v));
const QUESTS = [
  { id: "meal", en: "Eat a meal at Mamak Maju", ms: "Makan di Mamak Maju", place: "Mamak Maju" },
  { id: "snack", en: "Buy a snack at Kedai 24J", ms: "Beli snek di Kedai 24J", place: "Kedai 24J" },
  { id: "rest", en: "Rest at Taman Sentral", ms: "Berehat di Taman Sentral", place: "Taman Sentral" },
  { id: "shift", en: "Finish a work shift", ms: "Siapkan satu syif kerja", place: "" },
  { id: "bank", en: "Check your balance at the bank", ms: "Semak baki di bank", place: "Bank & ATM" },
  { id: "lrt", en: "Visit LRT Sentral", ms: "Lawat LRT Sentral", place: "LRT Sentral" },
];
const questsFor = (day: number) => Array.from({ length: 3 }, (_, i) => QUESTS[(day * 3 + i) % QUESTS.length]);
// What each place does to your needs, time and quests
const effects: Record<string, { hunger?: number; energy?: number; min?: number; quest?: string; sleep?: boolean }> = {
  "Mamak Maju": { hunger: 45, energy: 5, min: 30, quest: "meal" },
  "Kedai 24J": { hunger: 15, energy: 3, min: 5, quest: "snack" },
  "Taman Sentral": { energy: 12, min: 30, quest: "rest" },
  "Bank & ATM": { quest: "bank" },
  "LRT Sentral": { quest: "lrt" },
  "Condo Lobby": { sleep: true },
};
// Marks a daily quest done (+RM20 and a star)
const finishQuest = (s: Save, id: string): Save => {
  if (s.qDay !== s.day || s.qDone.includes(id) || !questsFor(s.day).some((q) => q.id === id)) return s;
  return { ...s, money: s.money + 20, stars: s.stars + 1, qDone: [...s.qDone, id] };
};
const roll = (s: Save, minutes: number): Save => {
  let { min, day, sh, ea } = s;
  min += minutes;
  while (min >= 1440) { min -= 1440; day += 1; sh = 0; ea = 0; }
  return { ...s, min, day, sh, ea, qDay: day === s.day ? s.qDay : -1 };
};
const mmss = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;

export default function Game({ onExit }: { onExit: () => void }) {
  const input = useRef<Input>({ x: 0, y: 0, yaw: Math.PI / 5, zoom: 38, keys: new Set() });
  const { t, lang } = useLang();
  const [near, setNear] = useState("");
  const [save, setSave] = useLife();
  const [phone, setPhone] = useState(false);
  const [job, setJob] = useState("");
  const money = save.money;
  const [note, setNote] = useState<[string, string] | null>(["Welcome to Kota Sentral!", "Selamat datang ke Kota Sentral!"]);
  const hour = useRef(18.5);
  const [hint, setHint] = useState("");
  const [labels, setLabels] = useState(true);
  const [sound, setSound] = useState(true);
  const [warta, setWarta] = useState(false);
  const [open, setOpen] = useState(false);
  const [screen, setScreen] = useState("");
  const jobInfo = jobs.find((j) => j.name === job);
  const shiftPay = jobInfo ? Math.round(jobInfo.pay * (1 + (jobLevel(save, job) - 1) * 0.1) * ((save.energy < 30 ? 0.7 : 1) * (save.hunger < 20 ? 0.8 : 1))) : 0;
  const place = places.find((p) => p.name === near);
  const mins = save.min;
  const day = save.day;
  const quests = questsFor(day);
  const doneIds = save.qDay === day ? save.qDone : [];
  const nextQuest = quests.find((q) => !doneIds.includes(q.id));
  const overdue = save.rentUntil < day;

  useEffect(() => {
    // 1 real second = 2 game minutes. Needs fall as time passes.
    const timer = setInterval(() => {
      setSave((s0) => {
        const s1 = roll(s0, 2);
        const hungry = s1.hunger <= 0;
        const base = { ...s1, energy: clamp(s1.energy - (hungry ? 0.2 : 0.1)), hunger: clamp(s1.hunger - 0.133) };
        return base.qDay !== base.day ? { ...base, qDay: base.day, qDone: [] } : base;
      });
    }, 1000);
    const keys = input.current.keys;
    const down = (e: KeyboardEvent) => keys.add(e.code);
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const clear = () => keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  useEffect(() => { hour.current = save.min / 60; }, [save.min]);
  useEffect(() => {
    if (save.qDay === -1) return;
    setNote(save.rentUntil < save.day ? ["A new day. Your rent is overdue!", "Hari baharu. Sewa anda tertunggak!"] : [`Day ${save.day + 1} begins.`, `Hari ${save.day + 1} bermula.`]);
  }, [save.day]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = () => {
    if (!place || money < place.cost) return;
    const fx = effects[place.name] ?? {};
    setSave((s0) => {
      let s1: Save = { ...s0, money: s0.money - place.cost, hunger: clamp(s0.hunger + (fx.hunger ?? 0)), energy: clamp(s0.energy + (fx.energy ?? 0)) };
      if (fx.sleep) {
        const next = s1.min >= 420 ? 1440 - s1.min + 420 : 420 - s1.min;
        s1 = roll({ ...s1, energy: s1.rentUntil >= s1.day ? 100 : 55, hunger: clamp(s1.hunger - 25) }, next);
        s1 = { ...s1, qDay: s1.day, qDone: s1.qDay === s1.day ? s1.qDone : [] };
      } else if (fx.min) s1 = roll(s1, fx.min);
      return fx.quest ? finishQuest(s1, fx.quest) : s1;
    });
    setNote([place.message, place.messageMs]);
  };
  const tired = save.energy < 10;
  const startShift = (name: string) => {
    if (tired) return setNote(["You are too tired to work. Eat, rest or sleep first.", "Anda terlalu penat untuk bekerja. Makan, rehat atau tidur dahulu."]);
    setJob(name);
  };
  const zoom = (by: number) => {
    input.current.zoom = Math.max(14, Math.min(55, input.current.zoom + by));
  };
  const go = (x: number, z: number) => {
    input.current.goto = { x, z };
    setOpen(false);
  };
  const steer = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.getBoundingClientRect();
    input.current.x = Math.max(-1, Math.min(1, (e.clientX - box.left - 56) / 40));
    input.current.y = Math.max(-1, Math.min(1, -(e.clientY - box.top - 56) / 40));
  };
  const release = () => {
    input.current.x = 0;
    input.current.y = 0;
  };

  return (
    <div className="fixed inset-0 touch-none select-none">
      <Canvas
        camera={{ fov: 35 }}
        dpr={[1, 1.5]}
        onPointerMove={(e) => {
          if (e.buttons) input.current.yaw -= e.movementX * 0.006;
        }}
        onWheel={(e) => zoom(e.deltaY * 0.02)}
      >
        <Atmosphere hour={hour} />
        <City />
        <Markers hint={hint} labels={labels} badge={nextQuest?.place ?? ""} />
        <Player input={input} onNear={(name) => { setNear(name); setNote(null); }} />
      </Canvas>

      <style>{"@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&display=swap');"}</style>

      {/* Top-left: clock, stars, money, tasks */}
      <div className="absolute left-3 top-3 flex max-w-[60%] flex-col items-start gap-2" style={{ fontFamily: "'Baloo 2', ui-rounded, system-ui, sans-serif" }}>
        <div className={`${dark} flex items-center gap-3 rounded-full py-1.5 pl-1.5 pr-4`}>
          <button onClick={onExit} aria-label="Main menu" className="grid h-10 w-10 place-items-center rounded-full bg-[#2bc4b0] text-lg">🏠</button>
          <span className="text-xl">{mins >= 360 && mins < 1080 ? "☀️" : "🌙"}</span>
          <span className="text-xl font-extrabold">{(() => { const h = Math.floor(mins / 60); const h12 = h % 12 === 0 ? 12 : h % 12; const mm = String(mins % 60).padStart(2, "0"); return lang === "ms" ? `${h12}:${mm} ${h < 12 ? "pg" : h < 19 ? "ptg" : "mlm"}` : `${h12}:${mm} ${h < 12 ? "AM" : "PM"}`; })()}</span>
          <span className="hidden text-sm opacity-80 sm:inline">{t(DAYS[day % 7][0], DAYS[day % 7][1])} · {t("Day", "Hari")} {day + 1}</span>
          <span className="text-[#ffc933]">★ {save.stars}</span>
          <span className="text-[#ffd25a]">🪙 {Math.round(money)}</span>
        </div>
        <div className="rounded-xl border-l-4 border-[#ffc933] bg-[#0f2f4a]/90 px-3 py-2 text-sm font-bold text-white shadow-lg">
          {nextQuest ? `${t("Task", "Tugasan")} ${doneIds.length + 1}/3: ${t(nextQuest.en, nextQuest.ms)}` : t("✅ All tasks done today! Great job.", "✅ Semua tugasan hari ini siap! Bagus.")}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              const target = nextQuest?.place || (save.job && workplaces[save.job] ? workplaces[save.job].place : "Mamak Maju");
              setHint(target);
              setTimeout(() => setHint(""), 6000);
            }}
            className={gold}
          >
            ➤ {t("Show place", "Tunjuk tempat")}
          </button>
          <span className={`${dark} rounded-full px-4 py-2 font-extrabold`}>{t("Shifts today", "Kerja hari ni")} {save.sh}/{SHIFTS}</span>
        </div>
        <div className="rounded-full border-2 border-[#ffe9a8] bg-[#ffe08a] px-4 py-2 font-extrabold text-[#5a3a00] shadow-lg">
          {t("Daily pay", "Gaji harian")} · RM{save.ea} / RM{GOAL}
        </div>
        <div className={`${dark} grid w-56 gap-1 rounded-2xl px-3 py-2 text-xs font-extrabold`}>
          {[["⚡", t("Energy", "Tenaga"), save.energy, "#ffd25a"], ["🍚", t("Hunger", "Kenyang"), save.hunger, "#7ddc6a"]].map(([ic, lb, v, col]) => (
            <div key={lb as string} className="flex items-center gap-2">
              <span>{ic}</span>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-black/40"><div className="h-full rounded-full" style={{ width: `${v}%`, background: (v as number) < 25 ? "#ff6b5a" : (col as string) }} /></div>
              <span className="w-6 text-right">{Math.round(v as number)}</span>
            </div>
          ))}
          <p className={overdue ? "text-[#ff8a7a]" : "opacity-70"}>{overdue ? t("⚠ Rent overdue! Pay on the phone.", "⚠ Sewa tertunggak! Bayar di telefon.") : t(`🏠 Rent paid: ${save.rentUntil - day + 1} day(s) left`, `🏠 Sewa dibayar: ${save.rentUntil - day + 1} hari lagi`)}</p>
        </div>
      </div>

      {/* Top-right: tools */}
      <div className="absolute right-3 top-3 flex flex-col items-end gap-2" style={{ fontFamily: "'Baloo 2', ui-rounded, system-ui, sans-serif" }}>
        <div className="flex gap-2">
          <button onClick={() => setOpen(!open)} aria-label="Search places" className={round}>🔍</button>
          <button onClick={() => setLabels(!labels)} aria-label="Toggle labels" className={round}>{labels ? "👁️" : "🚫"}</button>
          <button onClick={() => setScreen("menu")} aria-label="Menu" className={round}>☰</button>
          <button onClick={() => setSound(!sound)} aria-label="Sound" className={round}>{sound ? "🔊" : "🔇"}</button>
          <button onClick={() => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch {} }} aria-label="Fullscreen" className={round}>⛶</button>
        </div>
        <button onClick={() => setWarta(true)} className="rounded-full border-2 border-white bg-[#fbf0d4] px-6 py-2 text-xl font-extrabold text-[#4a2c00] shadow-lg">📰 Warta</button>
        <span className={`${dark} rounded-full px-5 py-1.5 font-extrabold`}>🗓️ {t(DAYS[day % 7][0], DAYS[day % 7][1])}</span>
        <div className={`${dark} rounded-2xl px-4 py-1.5 text-right`}>
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#ffc933]">{t("Next LRT", "LRT seterusnya")}</p>
          <p className="text-xl font-extrabold">{mmss(15 - (mins % 15))}</p>
        </div>
        <div className={`${dark} rounded-2xl px-4 py-1.5 text-right`}>
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#ffc933]">{t("Shops close", "Kedai tutup")}</p>
          <p className="text-xl font-extrabold">{mins < 22 * 60 ? mmss(22 * 60 - mins) : t("Closed", "Tutup")}</p>
        </div>
      </div>

      {/* Right middle: phone */}
      <button onClick={() => setPhone(true)} aria-label="Phone" className="absolute bottom-52 right-4 grid h-14 w-14 place-items-center rounded-2xl border-2 border-[#ffe9a8] bg-[#ffc933] text-2xl shadow-lg">📱</button>

      {/* Zoom and travel */}
      <div className="absolute bottom-6 right-4 flex flex-col items-end gap-2">
        {open &&
          places.map((p) => (
            <button key={p.name} onClick={() => go(p.x, p.z)} className={`${dark} rounded-full px-4 py-2 font-bold`}>
              {icons[p.name]} {p.name}
            </button>
          ))}
        <button onClick={() => zoom(-6)} aria-label={t("Zoom in", "Zum masuk")} className={`${round} h-11 w-11 text-2xl`}>+</button>
        <button onClick={() => zoom(6)} aria-label="Zoom out" className={`${round} h-11 w-11 text-2xl`}>−</button>
        <button onClick={() => setOpen(!open)} className="grid h-20 w-20 place-items-center rounded-full border-4 border-[#aef3e6] bg-[#27b9a4] text-center text-sm font-extrabold leading-tight text-white shadow-xl">
          <span className="text-2xl">🧭</span>
          <span className="-mt-3">{t("Go", "Pergi")}</span>
        </button>
      </div>

      <div className="absolute inset-x-0 bottom-40 mx-auto flex w-fit max-w-[70%] flex-col items-center gap-2">
        {note && <p className="rounded-xl bg-[#faf7f0] px-4 py-2 text-[#14213D]">{t(note[0], note[1])}</p>}
        {near && save.job && workplaces[save.job]?.place === near && (
          <button onClick={() => startShift(save.job)} className={`${pill} px-6 py-3`}>🚪 {t("Start shift", "Mula syif")}</button>
        )}
        {place && (
          <button onClick={act} className="rounded-full bg-[#ffc933] px-6 py-3 font-bold text-[#4a2c00] shadow-lg">
            {icons[place.name]} {t(place.action, place.actionMs)}
          </button>
        )}
      </div>

      <div
        aria-label="Movement joystick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          steer(e);
        }}
        onPointerMove={steer}
        onPointerUp={release}
        onPointerCancel={release}
        className="absolute bottom-6 left-6 grid h-28 w-28 place-items-center rounded-full border-2 border-white bg-black/30"
      >
        <div className="h-10 w-10 rounded-full bg-white/80" />
      </div>
      {warta && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 p-4" onClick={() => setWarta(false)}>
          <div className="w-full max-w-sm rounded-3xl border-4 border-[#e8d9ae] bg-[#fbf0d4] p-4 text-[#3a2a10]" onClick={(e) => e.stopPropagation()}>
            <p className="text-center text-2xl font-extrabold">📰 Warta Sentral</p>
            {[
              ["Kopitiam Sentral needs baristas and crew. Work shifts at Mamak Maju!", "Kopitiam Sentral perlukan barista dan krew. Buat syif di Mamak Maju!"],
              ["Kedai 24J is hiring cashiers. Learn to give the right change.", "Kedai 24J mencari juruwang. Belajar beri baki yang betul."],
              ["Pejabat Akaun Maju: accountants wanted (Accounting degree).", "Pejabat Akaun Maju: akauntan diperlukan (ijazah Perakaunan)."],
              ["Universities open for entrance exams. Check the phone, Campus tab.", "Universiti buka peperiksaan kemasukan. Semak telefon, tab Kampus."],
            ].map(([en, ms], i) => <p key={i} className="mt-3 rounded-xl bg-white/70 p-2 text-sm">• {t(en, ms)}</p>)}
            <button className={`${gold} mt-4 w-full`} onClick={() => setWarta(false)}>{t("Close", "Tutup")}</button>
          </div>
        </div>
      )}
      {screen === "menu" && (
        <PauseMenu
          money={money}
          go={(to) => {
            if (to === "exit") return onExit();
            if (to === "phone") setPhone(true);
            setScreen(to === "phone" ? "" : to);
          }}
        />
      )}
      {screen === "help" && (
        <button onClick={() => setScreen("")} className="absolute inset-x-4 top-24 z-30 rounded-2xl bg-[#faf7f0] p-4 text-[#14213D]">
          {t("Walk with WASD or the joystick. Drag to turn the camera. Tap Go to travel. Use the phone for jobs, campus and rent. Walk to your workplace and tap Start shift. (Tap to close)", "Berjalan dengan WASD atau joystick. Seret untuk pusing kamera. Tekan Pergi untuk bergerak ke tempat lain. Guna telefon untuk kerja, kampus dan sewa. Jalan ke tempat kerja anda dan tekan Mula syif. (Ketik untuk tutup)")}
        </button>
      )}
      {phone && <Phone save={save} setSave={setSave} onClose={() => setPhone(false)} onWork={(name) => {
        setPhone(false);
        const w = workplaces[name];
        const p = w && places.find((x) => x.name === w.place);
        if (p) { input.current.goto = { x: p.x, z: p.z }; setNote([`Go to ${p.name} and tap Start shift.`, `Pergi ke ${p.name} dan tekan Mula syif.`]); } else startShift(name);
      }} />}
      {jobInfo && (
        <Work
          key={job}
          job={job}
          pay={shiftPay}
          close={() => setJob("")}
          finish={(score) => {
            const earned = Math.round(shiftPay * score);
            setSave((s0) => finishQuest({ ...s0, money: s0.money + earned, sh: s0.sh + 1, ea: s0.ea + earned, energy: clamp(s0.energy - 15), hunger: clamp(s0.hunger - 10), xp: { ...s0.xp, [job]: (s0.xp[job] ?? 0) + Math.round(score * 3) } }, "shift"));
            setNote([`You earned RM${earned}.`, `Anda dapat RM${earned}.`]);
          }}
        />
      )}
    </div>
  );
}
