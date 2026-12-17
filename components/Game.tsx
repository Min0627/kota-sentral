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

// Kota Sentral look: dark glass panels, paper "ticket" cards, mint and coral accents, station-board amber digits
const glass = "border border-white/10 bg-[#12151c]/80 text-[#eef2f6] shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-md";
const pill = `${glass} rounded-2xl font-bold`;
const gold = "rounded-xl bg-[#3ee6b0] px-4 py-2 font-bold text-[#06231b] shadow-lg active:scale-95";
const iconBtn = `${glass} grid h-11 w-11 place-items-center rounded-xl text-lg active:scale-95`;
const font = { fontFamily: "'Space Grotesk', ui-sans-serif, system-ui, sans-serif" };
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

      <style>{"@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap');"}</style>
      <div className="pointer-events-none absolute inset-0" style={font}>
        {/* Top strip: home, clock, station board, money */}
        <div className={`${glass} pointer-events-auto absolute inset-x-3 top-3 flex items-center gap-3 rounded-2xl px-3 py-2`}>
          <button onClick={onExit} aria-label="Main menu" className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-lg">🏠</button>
          <div className="leading-tight">
            <p className="text-xl font-bold tracking-tight">
              {(() => { const h = Math.floor(mins / 60); const h12 = h % 12 === 0 ? 12 : h % 12; const mm = String(mins % 60).padStart(2, "0"); return lang === "ms" ? `${h12}:${mm} ${h < 12 ? "pg" : h < 19 ? "ptg" : "mlm"}` : `${h12}:${mm} ${h < 12 ? "AM" : "PM"}`; })()}
            </p>
            <p className="text-[11px] uppercase tracking-widest text-white/60">{mins >= 360 && mins < 1080 ? "☀" : "☾"} {t(DAYS[day % 7][0], DAYS[day % 7][1])} · {t("Day", "Hari")} {day + 1}</p>
          </div>
          <div className="mx-auto hidden gap-2 sm:flex">
            <div className="rounded-lg bg-black/60 px-3 py-1 text-center">
              <p className="text-[9px] uppercase tracking-[0.2em] text-white/50">{t("Next LRT", "LRT seterusnya")}</p>
              <p className="font-mono text-lg font-bold text-[#ffb347]">{mmss(15 - (mins % 15))}</p>
            </div>
            <div className="rounded-lg bg-black/60 px-3 py-1 text-center">
              <p className="text-[9px] uppercase tracking-[0.2em] text-white/50">{t("Shops close", "Kedai tutup")}</p>
              <p className="font-mono text-lg font-bold text-[#ffb347]">{mins < 22 * 60 ? mmss(22 * 60 - mins) : t("CLOSED", "TUTUP")}</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-3 sm:ml-0">
            <span className="text-sm font-bold text-[#ffd479]">★ {save.stars}</span>
            <span className="rounded-lg bg-[#3ee6b0]/15 px-3 py-1 text-lg font-bold text-[#3ee6b0]">RM {Math.round(money).toLocaleString("en-MY")}</span>
          </div>
        </div>

        {/* Left: ticket, needs, daily goal */}
        <div className="pointer-events-auto absolute left-3 top-[88px] flex w-60 max-w-[55%] flex-col gap-2">
          <div className="relative overflow-hidden rounded-xl bg-[#f3efe6] py-2 pl-4 pr-3 text-[#1b1f2a] shadow-lg">
            <span className="absolute inset-y-0 left-0 w-1.5 bg-[#ff6b6b]" />
            <span className="absolute -left-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-[#12151c]/80" />
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#ff6b6b]">{t("Today's task", "Tugasan hari ini")} · {Math.min(3, doneIds.length + 1)}/3</p>
            <p className="text-sm font-bold leading-snug">{nextQuest ? t(nextQuest.en, nextQuest.ms) : t("All done! Take a break.", "Semua siap! Rehatlah.")}</p>
            <div className="mt-1 flex gap-1">{[0, 1, 2].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < doneIds.length ? "bg-[#3ee6b0]" : "bg-black/15"}`} />)}</div>
          </div>
          <div className={`${glass} grid gap-1.5 rounded-xl p-2.5 text-[11px] font-bold uppercase tracking-wider`}>
            {[["⚡", t("Energy", "Tenaga"), save.energy, "#ffd479"], ["🍚", t("Full", "Kenyang"), save.hunger, "#3ee6b0"]].map(([ic, lb, v, col]) => (
              <div key={lb as string} className="flex items-center gap-2">
                <span className="w-4 text-center">{ic}</span>
                <span className="w-14 text-white/60">{lb}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${v}%`, background: (v as number) < 25 ? "#ff6b6b" : (col as string) }} /></div>
              </div>
            ))}
            <p className={`normal-case tracking-normal ${overdue ? "text-[#ff8a8a]" : "text-white/55"}`}>{overdue ? t("⚠ Rent overdue. Pay on the phone.", "⚠ Sewa tertunggak. Bayar di telefon.") : t(`🏠 Rent covered: ${save.rentUntil - day + 1} day(s)`, `🏠 Sewa dibayar: ${save.rentUntil - day + 1} hari`)}</p>
          </div>
          <div className={`${glass} rounded-xl p-2.5 text-[11px]`}>
            <div className="flex justify-between font-bold uppercase tracking-wider text-white/60"><span>{t("Shifts", "Syif")} {save.sh}/{SHIFTS}</span><span>RM{save.ea}/{GOAL}</span></div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#ffd479]" style={{ width: `${Math.min(100, (save.ea / GOAL) * 100)}%` }} /></div>
          </div>
          <button
            onClick={() => {
              const target = nextQuest?.place || (save.job && workplaces[save.job] ? workplaces[save.job].place : "Mamak Maju");
              setHint(target);
              setTimeout(() => setHint(""), 6000);
            }}
            className={`${gold} w-fit text-sm`}
          >
            ◎ {t("Locate task", "Cari tugasan")}
          </button>
        </div>

        {/* Right: view tools and zoom */}
        <div className="pointer-events-auto absolute right-3 top-[88px] flex flex-col gap-2">
          <button onClick={() => setLabels(!labels)} aria-label="Toggle labels" className={iconBtn}>{labels ? "🏷️" : "🚫"}</button>
          <button onClick={() => setSound(!sound)} aria-label="Sound" className={iconBtn}>{sound ? "🔊" : "🔇"}</button>
          <button onClick={() => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch {} }} aria-label="Fullscreen" className={iconBtn}>⛶</button>
        </div>
        <div className={`${glass} pointer-events-auto absolute right-3 top-1/2 flex -translate-y-1/2 flex-col overflow-hidden rounded-xl`}>
          <button onClick={() => zoom(-6)} aria-label={t("Zoom in", "Zum masuk")} className="h-11 w-11 text-2xl active:bg-white/10">+</button>
          <span className="h-px bg-white/10" />
          <button onClick={() => zoom(6)} aria-label="Zoom out" className="h-11 w-11 text-2xl active:bg-white/10">−</button>
        </div>

        {/* Places sheet */}
        {open && (
          <div className={`${glass} pointer-events-auto absolute inset-x-3 bottom-24 mx-auto max-w-md rounded-2xl p-3`}>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-white/50">{t("Travel to", "Pergi ke")}</p>
            <div className="grid grid-cols-2 gap-2">
              {places.map((p) => (
                <button key={p.name} onClick={() => go(p.x, p.z)} className="flex items-center gap-2 rounded-xl bg-white/8 px-3 py-2 text-left text-sm font-bold active:bg-white/15">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-base">{icons[p.name]}</span>{p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Bottom dock */}
        <div className={`${glass} pointer-events-auto absolute bottom-4 left-1/2 flex -translate-x-1/2 items-end gap-1 rounded-3xl px-2 py-2`}>
          {([
            ["📱", t("Phone", "Telefon"), () => setPhone(true)],
            ["🧭", t("Travel", "Pergi"), () => setOpen(!open)],
            ["📰", t("News", "Warta"), () => setWarta(true)],
            ["☰", t("Menu", "Menu"), () => setScreen("menu")],
          ] as [string, string, () => void][]).map(([ic, lb, fn], i) => (
            <button key={lb} onClick={fn} aria-label={lb} className={`flex w-16 flex-col items-center gap-0.5 rounded-2xl py-1.5 active:scale-95 ${i === 1 && open ? "bg-[#3ee6b0] text-[#06231b]" : "hover:bg-white/10"}`}>
              <span className="text-xl leading-none">{ic}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider">{lb}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-28 mx-auto flex w-fit max-w-[70%] flex-col items-center gap-2" style={font}>
        {note && !open && <p className="rounded-xl bg-[#f3efe6] px-4 py-2 text-sm font-bold text-[#1b1f2a] shadow-lg">{t(note[0], note[1])}</p>}
        {near && save.job && workplaces[save.job]?.place === near && (
          <button onClick={() => startShift(save.job)} className={`${pill} px-6 py-3`}>🚪 {t("Start shift", "Mula syif")}</button>
        )}
        {place && (
          <button onClick={act} className="rounded-2xl bg-[#ffd479] px-6 py-3 font-bold text-[#3a2600] shadow-lg active:scale-95">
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
        className="absolute bottom-6 left-5 grid h-28 w-28 place-items-center rounded-full border border-white/20 bg-[#12151c]/60 backdrop-blur-sm"
      >
        <div className="h-10 w-10 rounded-full bg-white/80" />
      </div>
      {warta && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 p-4" onClick={() => setWarta(false)}>
          <div className={`${glass} w-full max-w-sm rounded-3xl p-4`} style={font} onClick={(e) => e.stopPropagation()}>
            <p className="text-center text-[11px] font-bold uppercase tracking-[0.3em] text-[#3ee6b0]">{t("City bulletin", "Warta bandar")}</p>
            <p className="text-center text-2xl font-bold">Warta Sentral</p>
            {[
              ["Kopitiam Sentral needs baristas and crew. Work shifts at Mamak Maju!", "Kopitiam Sentral perlukan barista dan krew. Buat syif di Mamak Maju!"],
              ["Kedai 24J is hiring cashiers. Learn to give the right change.", "Kedai 24J mencari juruwang. Belajar beri baki yang betul."],
              ["Pejabat Akaun Maju: accountants wanted (Accounting degree).", "Pejabat Akaun Maju: akauntan diperlukan (ijazah Perakaunan)."],
              ["Universities open for entrance exams. Check the phone, Campus tab.", "Universiti buka peperiksaan kemasukan. Semak telefon, tab Kampus."],
            ].map(([en, ms], i) => <p key={i} className="mt-3 rounded-xl bg-white/10 p-2 text-sm">• {t(en, ms)}</p>)}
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
