"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Canvas } from "@react-three/fiber";
import City, { places } from "./City";
import Markers, { icons } from "./Markers";
import Atmosphere from "./Sky";
import Player, { type Input } from "./Player";
import Phone, { jobLevel, jobs, useLife } from "./Life";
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
  const clock = useRef(18 * 60 + 30); // game minutes since day start; 1 real second = 1 game minute
  const hour = useRef(18.5);
  const [mins, setMins] = useState(18 * 60 + 30);
  const [day, setDay] = useState(0);
  const [shifts, setShifts] = useState(0);
  const [earned, setEarned] = useState(0);
  const [hint, setHint] = useState("");
  const [labels, setLabels] = useState(true);
  const [sound, setSound] = useState(true);
  const [warta, setWarta] = useState(false);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [screen, setScreen] = useState("");
  const jobInfo = jobs.find((j) => j.name === job);
  const shiftPay = jobInfo ? Math.round(jobInfo.pay * (1 + (jobLevel(save, job) - 1) * 0.1)) : 0;
  const place = places.find((p) => p.name === near);

  useEffect(() => {
    const timer = setInterval(() => {
      clock.current += 1;
      if (clock.current >= 24 * 60) {
        clock.current -= 24 * 60;
        setDay((d) => d + 1);
        setShifts(0);
        setEarned(0);
      }
      hour.current = clock.current / 60;
      setMins(clock.current);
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

  const act = () => {
    if (!place || money < place.cost) return;
    setSave({ ...save, money: money - place.cost });
    setNote([place.message, place.messageMs]);
    if (place.name === "Mamak Maju") setDone(true);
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
        <Markers hint={hint} labels={labels} badge={!done ? "Mamak Maju" : ""} />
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
          <span className="text-[#ffc933]">★ {Object.values(save.xp).reduce((a, b) => a + b, 0)}</span>
          <span className="text-[#ffd25a]">🪙 {Math.round(money)}</span>
        </div>
        <div className="rounded-xl border-l-4 border-[#ffc933] bg-[#0f2f4a]/90 px-3 py-2 text-sm font-bold text-white shadow-lg">
          {done ? t("✅ Task done: teh tarik", "✅ Tugasan siap: teh tarik") : t("Task: order teh tarik at Mamak Maju", "Tugasan: pesan teh tarik di Mamak Maju")}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              const target = save.job && workplaces[save.job] ? workplaces[save.job].place : "Mamak Maju";
              setHint(target);
              setTimeout(() => setHint(""), 6000);
            }}
            className={gold}
          >
            ➤ {t("Show place", "Tunjuk tempat")}
          </button>
          <span className={`${dark} rounded-full px-4 py-2 font-extrabold`}>{t("Shifts today", "Kerja hari ni")} {shifts}/{SHIFTS}</span>
        </div>
        <div className="rounded-full border-2 border-[#ffe9a8] bg-[#ffe08a] px-4 py-2 font-extrabold text-[#5a3a00] shadow-lg">
          {t("Daily pay", "Gaji harian")} · RM{earned} / RM{GOAL}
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
          <button onClick={() => setJob(save.job)} className={`${pill} px-6 py-3`}>🚪 {t("Start shift", "Mula syif")}</button>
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
        if (p) { input.current.goto = { x: p.x, z: p.z }; setNote([`Go to ${p.name} and tap Start shift.`, `Pergi ke ${p.name} dan tekan Mula syif.`]); } else setJob(name);
      }} />}
      {jobInfo && (
        <Work
          key={job}
          job={job}
          pay={shiftPay}
          close={() => setJob("")}
          finish={(score) => {
            const earned = Math.round(shiftPay * score);
            setShifts((n) => n + 1);
            setEarned((n) => n + earned);
            setSave({ ...save, money: save.money + earned, xp: { ...save.xp, [job]: (save.xp[job] ?? 0) + Math.round(score * 3) } });
            setNote([`You earned RM${earned}.`, `Anda dapat RM${earned}.`]);
          }}
        />
      )}
    </div>
  );
}
