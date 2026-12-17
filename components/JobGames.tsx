"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { jobMs, useLang } from "./lang";

type End = (score: number) => void;
const rnd = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = <T,>(list: T[]) => list[rnd(0, list.length - 1)];
const shuffle = <T,>(list: T[]) => [...list].sort(() => Math.random() - 0.5);
const rm = (sen: number) => `RM${(sen / 100).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const btn = "rounded-xl bg-[#24708f] px-3 py-3 font-bold active:scale-95 disabled:opacity-40";
const gold = "rounded-2xl border-b-4 border-[#a86e00] bg-[#ffc933] px-5 py-3 font-bold text-[#4a2c00] disabled:opacity-40";

function useClock(seconds: number, onZero: () => void) {
  const [left, setLeft] = useState(seconds);
  const cb = useRef(onZero);
  useEffect(() => {
    cb.current = onZero;
  });
  useEffect(() => {
    if (left <= 0) {
      cb.current();
      return;
    }
    const id = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return left;
}

function Top({ left, children }: { left?: number; children: ReactNode }) {
  return (
    <div className="mb-2 flex justify-between text-lg font-bold text-[#ffc933]">
      <span>{children}</span>
      {left !== undefined && <span>⏱ {left}s</span>}
    </div>
  );
}

function Bar({ value }: { value: number }) {
  return (
    <div className="mb-3 h-3 rounded-full bg-black/40">
      <div className="h-3 rounded-full bg-[#7ddc6a]" style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

/* ---------- 1. Restaurant crew: make drinks exactly as ordered ---------- */
const drinkChoices = [["Teh", "Kopi", "Milo"], ["Susu", "O"], ["Manis", "Kurang manis"], ["Panas", "Ais"]];
const newOrder = () => drinkChoices.map((c) => pick(c));

function Crew({ end }: { end: End }) {
  const { t } = useLang();
  const [order, setOrder] = useState(newOrder);
  const [cup, setCup] = useState(["", "", "", ""]);
  const [served, setServed] = useState(0);
  const [good, setGood] = useState(0);
  const [talk, setTalk] = useState("start");
  const left = useClock(60, () => end(good / 5));
  const serve = () => {
    const right = cup.every((c, i) => c === order[i]);
    const total = good + (right ? 1 : 0);
    if (served + 1 === 5) return end(total / 5);
    setGood(total);
    setServed(served + 1);
    setTalk(right ? "good" : "bad");
    setOrder(newOrder());
    setCup(["", "", "", ""]);
  };
  return (
    <>
      <Top left={left}>Mamak Maju: {served}/5</Top>
      <Bar value={served / 5} />
      <div className="rounded-2xl bg-[#faf7f0] p-3 text-[#14213D]">
        <p className="text-sm font-bold text-[#0b6b5e]">{t("CUSTOMER", "PELANGGAN")}</p>
        <p>
          {talk === "good" ? t("Sedap! Thanks boss. Next one:", "Sedap! Terima kasih bos. Seterusnya:") : talk === "bad" ? t("Alamak, wrong drink! Next one:", "Alamak, salah minuman! Seterusnya:") : t("Boss, order!", "Bos, nak order!")}{" "}
          <b>{order.join(", ")}</b>
        </p>
      </div>
      {drinkChoices.map((row, i) => (
        <div key={i} className="mt-2 flex gap-2">
          {row.map((c) => (
            <button key={c} onClick={() => setCup(cup.map((v, n) => (n === i ? c : v)))} className={`flex-1 ${btn} ${cup[i] === c ? "!bg-[#2bc4b0] text-[#08323a]" : ""}`}>{c}</button>
          ))}
        </div>
      ))}
      <button onClick={serve} disabled={cup.includes("")} className={`${gold} mt-3 w-full`}>☕ {t("Serve", "Hidang")}</button>
    </>
  );
}

/* ---------- 2. Retail assistant: cashier, give the right change ---------- */
const money = [[1000, "RM10", "RM10"], [500, "RM5", "RM5"], [100, "RM1", "RM1"], [50, "50 sen", "50 sen"], [20, "20 sen", "20 sen"], [10, "10 sen", "10 sen"]] as const;

function Cashier({ end }: { end: End }) {
  const { t } = useLang();
  const customers = useMemo(
    () => Array.from({ length: 5 }, () => {
      const total = rnd(25, 185) * 10;
      return { total, paid: total <= 1000 ? 1000 : 2000 };
    }),
    [],
  );
  const [i, setI] = useState(0);
  const [given, setGiven] = useState<number[]>([]);
  const [ok, setOk] = useState(0);
  const [flash, setFlash] = useState("");
  const left = useClock(60, () => end(ok / 5));
  const c = customers[i];
  const sum = given.reduce((a, b) => a + b, 0);
  const submit = () => {
    const right = sum === c.paid - c.total;
    const n = ok + (right ? 1 : 0);
    if (i + 1 === 5) return end(n / 5);
    setOk(n);
    setI(i + 1);
    setGiven([]);
    setFlash(right ? "✅" : "❌");
  };
  return (
    <>
      <Top left={left}>{flash} {t("Customer", "Pelanggan")} {i + 1}/5</Top>
      <Bar value={i / 5} />
      <div className="rounded-2xl bg-[#faf7f0] p-3 text-center text-[#14213D]">
        <p>{t("Total", "Jumlah")}: <b>{rm(c.total)}</b></p>
        <p>{t("Customer pays", "Pelanggan bayar")}: <b>{rm(c.paid)}</b></p>
        <p className="mt-1 text-sm">{t("Give back the right change:", "Pulangkan baki yang betul:")}</p>
      </div>
      <p className="my-2 text-center text-xl font-bold">{t("Change given", "Baki diberi")}: {rm(sum)}</p>
      <div className="grid grid-cols-3 gap-2">
        {money.map(([v, en, ms]) => (
          <button key={v} className={btn} onClick={() => setGiven([...given, v])}>{t(en, ms)}</button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <button className={`${btn} flex-1`} onClick={() => setGiven([])}>{t("Clear", "Kosongkan")}</button>
        <button className={`${gold} flex-[2]`} disabled={sum === 0} onClick={submit}>{t("Give change", "Beri baki")}</button>
      </div>
    </>
  );
}

/* ---------- 3. Barista: hold to pour, release at the line ---------- */
function Pour({ end }: { end: End }) {
  const { t } = useLang();
  const drinks = ["Latte", "Teh tarik", "Kopi O", "Milo ais", "Flat white"];
  const targets = useMemo(() => drinks.map(() => rnd(45, 85)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [fill, setFill] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [msg, setMsg] = useState("");
  const hold = useRef(false);
  const lock = useRef(false);
  useEffect(() => {
    const id = setInterval(() => {
      if (hold.current) setFill((f) => Math.min(100, f + 2.2));
    }, 40);
    return () => clearInterval(id);
  }, []);
  const release = () => {
    if (!hold.current || lock.current) return;
    hold.current = false;
    lock.current = true;
    const s = fill >= 100 ? 0 : Math.max(0, 1 - Math.abs(fill - targets[i]) / 25);
    const all = [...scores, s];
    setScores(all);
    setMsg(s > 0.85 ? t("Perfect!", "Sempurna!") : s > 0.5 ? t("Good", "Boleh tahan") : fill >= 100 ? t("Overflow!", "Melimpah!") : t("Off the line", "Tak kena garisan"));
    setTimeout(() => {
      if (i + 1 === 5) return end(all.reduce((a, b) => a + b, 0) / 5);
      setI(i + 1);
      setFill(0);
      setMsg("");
      lock.current = false;
    }, 900);
  };
  return (
    <>
      <Top>{drinks[i]} · {i + 1}/5</Top>
      <Bar value={i / 5} />
      <p className="text-center text-sm">{t("Hold the button to pour. Let go at the red line.", "Tahan butang untuk tuang. Lepaskan pada garisan merah.")}</p>
      <div className="relative mx-auto my-3 h-48 w-28 overflow-hidden rounded-b-3xl border-4 border-white/80 bg-white/10">
        <div className="absolute inset-x-0 bottom-0 bg-[#a9703f]" style={{ height: `${fill}%` }} />
        <div className="absolute inset-x-0 border-t-4 border-dashed border-[#ff5a5a]" style={{ bottom: `${targets[i]}%` }} />
      </div>
      <p className="h-6 text-center font-bold text-[#ffc933]">{msg}</p>
      <button
        className={`${gold} w-full touch-none select-none`}
        onPointerDown={() => { if (!lock.current) hold.current = true; }}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
      >
        ☕ {t("Hold to pour", "Tahan untuk tuang")}
      </button>
    </>
  );
}

/* ---------- 4. Administrative assistant: file documents ---------- */
const docs: [string, string, number][] = [
  ["Invoice #2031 · Sentral Hardware", "Invois #2031 · Sentral Hardware", 0], ["Electricity bill for the office", "Bil elektrik pejabat", 0],
  ["Payment receipt RM480", "Resit bayaran RM480", 0], ["Water bill, November", "Bil air, November", 0],
  ["Job offer letter", "Surat tawaran kerja", 1], ["Leave application", "Permohonan cuti", 1],
  ["Letter to a supplier", "Surat kepada pembekal", 1], ["Resignation letter", "Surat perletakan jawatan", 1],
  ["Monthly sales report", "Laporan jualan bulanan", 2], ["Meeting minutes", "Minit mesyuarat", 2],
  ["Annual audit report", "Laporan audit tahunan", 2], ["Site inspection report", "Laporan pemeriksaan tapak", 2],
];
const folders: [string, string, string][] = [["Invoices & bills", "Invois & bil", "🧾"], ["Letters", "Surat", "✉️"], ["Reports", "Laporan", "📊"]];

function Filing({ end }: { end: End }) {
  const { t } = useLang();
  const list = useMemo(() => shuffle(docs).slice(0, 10), []);
  const [i, setI] = useState(0);
  const [ok, setOk] = useState(0);
  const [flash, setFlash] = useState("");
  const left = useClock(40, () => end(ok / 10));
  const choose = (k: number) => {
    const right = list[i][2] === k;
    const n = ok + (right ? 1 : 0);
    if (i + 1 === 10) return end(n / 10);
    setOk(n);
    setI(i + 1);
    setFlash(right ? "✅" : "❌");
  };
  return (
    <>
      <Top left={left}>{flash} {t("Document", "Dokumen")} {i + 1}/10</Top>
      <Bar value={i / 10} />
      <div className="rounded-2xl bg-[#faf7f0] p-6 text-center text-lg font-bold text-[#14213D]">📄 {t(list[i][0], list[i][1])}</div>
      <p className="my-2 text-center text-sm">{t("Put it in the right folder:", "Letakkan dalam fail yang betul:")}</p>
      <div className="grid grid-cols-3 gap-2">
        {folders.map(([en, ms, icon], k) => (
          <button key={k} className={btn} onClick={() => choose(k)}><span className="block text-2xl">{icon}</span>{t(en, ms)}</button>
        ))}
      </div>
    </>
  );
}

/* ---------- 5. Customer service: handle several callers at once ---------- */
const issues: [string, string][] = [
  ["I forgot my password!", "Saya lupa kata laluan!"], ["Where is my parcel?", "Mana bungkusan saya?"],
  ["You charged me twice!", "Anda caj saya dua kali!"], ["I moved house. Change my address.", "Saya dah pindah rumah. Tukar alamat saya."],
];
const fixes: [string, string][] = [["Reset password", "Set semula kata laluan"], ["Track parcel", "Jejak bungkusan"], ["Refund", "Bayaran balik"], ["Update address", "Kemas kini alamat"]];
type Call = { id: number; issue: number; patience: number };

function Calls({ end }: { end: End }) {
  const { t } = useLang();
  const [calls, setCalls] = useState<Call[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const callsRef = useRef<Call[]>([]);
  const stats = useRef({ spawned: 0, solved: 0, next: 0, id: 0, time: 0 });
  const left = useClock(45, () => end(stats.current.solved / Math.max(1, stats.current.spawned)));
  useEffect(() => {
    const id = setInterval(() => {
      const s = stats.current;
      s.time += 0.1;
      let cs = callsRef.current.map((c) => ({ ...c, patience: c.patience - 0.85 })).filter((c) => c.patience > 0);
      if (s.time >= s.next && s.spawned < 9 && cs.length < 3) {
        s.spawned += 1;
        s.next = s.time + 4.5;
        cs = [...cs, { id: s.id++, issue: rnd(0, 3), patience: 100 }];
      }
      callsRef.current = cs;
      setCalls(cs);
      if (s.spawned >= 9 && cs.length === 0) end(s.solved / 9);
    }, 100);
    return () => clearInterval(id);
  }, [end]);
  const fix = (k: number) => {
    const c = callsRef.current.find((x) => x.id === sel);
    if (!c) return setSel(null);
    if (c.issue === k) {
      stats.current.solved += 1;
      callsRef.current = callsRef.current.filter((x) => x.id !== c.id);
      setSel(null);
    } else {
      callsRef.current = callsRef.current.map((x) => (x.id === c.id ? { ...x, patience: x.patience - 25 } : x));
    }
    setCalls(callsRef.current);
  };
  return (
    <>
      <Top left={left}>📞 {t("Solved", "Selesai")}: {stats.current.solved}</Top>
      <p className="mb-2 text-sm">{t("Tap a caller, then tap the right fix before they hang up.", "Ketik pemanggil, kemudian ketik penyelesaian yang betul sebelum mereka letak telefon.")}</p>
      <div className="flex min-h-[9rem] flex-col gap-2">
        {calls.map((c) => (
          <button key={c.id} onClick={() => setSel(c.id)} className={`rounded-2xl p-2 text-left ${sel === c.id ? "bg-[#ffc933] text-[#4a2c00]" : "bg-[#24708f]"}`}>
            <p className="font-bold">{c.patience > 50 ? "🙂" : c.patience > 25 ? "😠" : "🤬"} {t(issues[c.issue][0], issues[c.issue][1])}</p>
            <div className="mt-1 h-2 rounded-full bg-black/30"><div className="h-2 rounded-full bg-[#ff6b5a]" style={{ width: `${c.patience}%` }} /></div>
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {fixes.map(([en, ms], k) => (
          <button key={k} disabled={sel === null} className={btn} onClick={() => fix(k)}>{t(en, ms)}</button>
        ))}
      </div>
    </>
  );
}

/* ---------- 6. Marketing executive: split the ad budget ---------- */
const channels: [string, string, string][] = [["Social media", "Media sosial", "📱"], ["Posters", "Poster", "🪧"], ["Email", "E-mel", "📧"]];
const audiences = [
  { en: "Students aged 18 to 25", ms: "Pelajar berumur 18 hingga 25", hEn: "They are on their phones all day.", hMs: "Mereka main telefon sepanjang hari.", w: [1, 0.3, 0.5] },
  { en: "Families with children", ms: "Keluarga yang ada anak", hEn: "They notice things on the way to school and the market.", hMs: "Mereka perasan sesuatu semasa ke sekolah dan pasar.", w: [0.5, 1, 0.35] },
  { en: "Office workers", ms: "Pekerja pejabat", hEn: "They check their inbox all day long.", hMs: "Mereka semak peti masuk sepanjang hari.", w: [0.45, 0.3, 1] },
];
const reach = (w: number[], s: number[]) => w.reduce((a, x, i) => a + x * Math.sqrt(s[i]), 0);
const bestReach = (w: number[]) => {
  let best = 0;
  for (let a = 0; a <= 10; a++) for (let b = 0; b <= 10 - a; b++) best = Math.max(best, reach(w, [a, b, 10 - a - b]));
  return best;
};

function Campaign({ end }: { end: End }) {
  const { t } = useLang();
  const rounds = useMemo(() => shuffle(audiences), []);
  const [r, setR] = useState(0);
  const [spend, setSpend] = useState([0, 0, 0]);
  const [res, setRes] = useState<{ ratio: number; people: number; best: number } | null>(null);
  const [scores, setScores] = useState<number[]>([]);
  const a = rounds[r];
  const left = 10 - spend.reduce((x, y) => x + y, 0);
  const launch = () => {
    const best = bestReach(a.w);
    const mine = reach(a.w, spend);
    const ratio = mine / best;
    setRes({ ratio, people: Math.round(mine * 1200), best: Math.round(best * 1200) });
    setScores([...scores, Math.max(0, Math.min(1, (ratio - 0.8) / 0.2))]);
  };
  const next = () => {
    if (r + 1 === 3) return end(scores.reduce((x, y) => x + y, 0) / 3);
    setR(r + 1);
    setSpend([0, 0, 0]);
    setRes(null);
  };
  return (
    <>
      <Top>{t("Campaign", "Kempen")} {r + 1}/3</Top>
      <div className="rounded-2xl bg-[#faf7f0] p-3 text-[#14213D]">
        <p className="text-sm font-bold text-[#0b6b5e]">{t("TARGET AUDIENCE", "SASARAN")}</p>
        <p className="font-bold">{t(a.en, a.ms)}</p>
        <p className="text-sm">💡 {t(a.hEn, a.hMs)}</p>
      </div>
      <p className="my-2 text-center font-bold">{t("Budget left", "Baki bajet")}: RM{left * 100}</p>
      {channels.map(([en, ms, icon], k) => (
        <div key={k} className="mb-2 flex items-center gap-2">
          <span className="flex-1 font-bold">{icon} {t(en, ms)}</span>
          <button disabled={!!res || spend[k] === 0} className={`${btn} w-12`} onClick={() => setSpend(spend.map((v, n) => (n === k ? v - 1 : v)))}>−</button>
          <span className="w-16 text-center font-bold">RM{spend[k] * 100}</span>
          <button disabled={!!res || left === 0} className={`${btn} w-12`} onClick={() => setSpend(spend.map((v, n) => (n === k ? v + 1 : v)))}>+</button>
        </div>
      ))}
      {res ? (
        <>
          <p className="my-2 rounded-xl bg-black/30 p-2 text-center">
            {t(`Your ads reached ${res.people.toLocaleString()} people. The best split reaches ${res.best.toLocaleString()}.`, `Iklan anda sampai kepada ${res.people.toLocaleString()} orang. Pembahagian terbaik sampai kepada ${res.best.toLocaleString()}.`)}
          </p>
          <button className={`${gold} w-full`} onClick={next}>{r + 1 === 3 ? t("Finish", "Tamat") : t("Next campaign", "Kempen seterusnya")}</button>
        </>
      ) : (
        <button className={`${gold} w-full`} disabled={left !== 0} onClick={launch}>🚀 {t("Launch campaign", "Lancarkan kempen")}</button>
      )}
    </>
  );
}

/* ---------- 7. Data analyst: read the chart fast ---------- */
const months: [string, string][] = [["Jan", "Jan"], ["Feb", "Feb"], ["Mar", "Mac"], ["Apr", "Apr"], ["May", "Mei"], ["Jun", "Jun"], ["Jul", "Jul"]];
type ChartRound = { vals: number[]; kind: "max" | "min" | "error"; answer: number };
const makeRound = (): ChartRound => {
  const vals = shuffle([30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90]).slice(0, 7);
  const kind = pick<ChartRound["kind"]>(["max", "min", "error"]);
  if (kind === "error") {
    const answer = rnd(0, 6);
    vals[answer] = rnd(150, 190);
    return { vals, kind, answer };
  }
  const target = kind === "max" ? Math.max(...vals) : Math.min(...vals);
  return { vals, kind, answer: vals.indexOf(target) };
};

function Charts({ end }: { end: End }) {
  const { t } = useLang();
  const rounds = useMemo(() => Array.from({ length: 6 }, makeRound), []);
  const [i, setI] = useState(0);
  const [ok, setOk] = useState(0);
  const [flash, setFlash] = useState("");
  const left = useClock(45, () => end(ok / 6));
  const r = rounds[i];
  const max = Math.max(...r.vals);
  const ask = {
    max: t("Tap the month with the HIGHEST sales.", "Ketik bulan jualan TERTINGGI."),
    min: t("Tap the month with the LOWEST sales.", "Ketik bulan jualan TERENDAH."),
    error: t("One number is a typing mistake. Tap it.", "Satu nombor salah taip. Ketik nombor itu."),
  }[r.kind];
  const choose = (k: number) => {
    const right = k === r.answer;
    const n = ok + (right ? 1 : 0);
    if (i + 1 === 6) return end(n / 6);
    setOk(n);
    setI(i + 1);
    setFlash(right ? "✅" : "❌");
  };
  return (
    <>
      <Top left={left}>{flash} {t("Chart", "Carta")} {i + 1}/6</Top>
      <Bar value={i / 6} />
      <p className="mb-2 rounded-xl bg-[#faf7f0] p-2 text-center font-bold text-[#14213D]">{ask}</p>
      <div className="flex h-44 items-end gap-1 rounded-xl bg-black/20 p-2">
        {r.vals.map((v, k) => (
          <button key={k} onClick={() => choose(k)} className="flex h-full flex-1 flex-col items-center justify-end text-xs font-bold">
            <span>{v}</span>
            <div className="w-full rounded-t bg-[#2bc4b0]" style={{ height: `${(v / max) * 82}%` }} />
          </button>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-center text-xs">
        {months.map(([en, ms], k) => <span key={k} className="flex-1">{t(en, ms)}</span>)}
      </div>
    </>
  );
}

/* ---------- 8. Software developer: find the bug ---------- */
const bugs = [
  { en: "Add up the numbers 1 to 5", ms: "Tambah nombor 1 hingga 5", lines: ["let total = 0;", "for (let i = 1; i < 5; i++) {", "  total += i;", "}", "console.log(total);"], bug: 1 },
  { en: "Show 'Adult' if age is 18 or more", ms: "Papar 'Dewasa' jika umur 18 atau lebih", lines: ["if (age > 18) {", "  show('Adult');", "} else {", "  show('Child');", "}"], bug: 0 },
  { en: "Work out the average score", ms: "Kira purata markah", lines: ["let sum = 0;", "for (const s of scores) sum += s;", "const avg = sum * scores.length;", "console.log(avg);"], bug: 2 },
  { en: "Add 6% SST to the price", ms: "Tambah SST 6% pada harga", lines: ["const price = 50;", "const sst = price * 6;", "const total = price + sst;", "console.log(total);"], bug: 1 },
  { en: "Print the last item in the list", ms: "Cetak item terakhir dalam senarai", lines: ["const items = ['a', 'b', 'c'];", "const last = items[items.length];", "console.log(last);"], bug: 1 },
  { en: "Count down 3, 2, 1", ms: "Kira detik 3, 2, 1", lines: ["let n = 3;", "while (n > 0) {", "  console.log(n);", "  n++;", "}"], bug: 3 },
  { en: "Reject passwords longer than 8 characters", ms: "Tolak kata laluan lebih daripada 8 aksara", lines: ["if (password.length < 8) {", "  reject();", "}"], bug: 0 },
  { en: "Double every price", ms: "Gandakan setiap harga", lines: ["const prices = [5, 10, 15];", "const doubled = prices.map(p => p + 2);", "console.log(doubled);"], bug: 1 },
];

function Debug({ end }: { end: End }) {
  const { t } = useLang();
  const list = useMemo(() => shuffle(bugs).slice(0, 6), []);
  const [i, setI] = useState(0);
  const [ok, setOk] = useState(0);
  const [flash, setFlash] = useState("");
  const left = useClock(60, () => end(ok / 6));
  const choose = (k: number) => {
    const right = k === list[i].bug;
    const n = ok + (right ? 1 : 0);
    if (i + 1 === 6) return end(n / 6);
    setOk(n);
    setI(i + 1);
    setFlash(right ? "✅" : "❌");
  };
  return (
    <>
      <Top left={left}>{flash} Bug {i + 1}/6</Top>
      <Bar value={i / 6} />
      <p className="mb-2 rounded-xl bg-[#faf7f0] p-2 text-sm text-[#14213D]">🎯 {t("Goal: ", "Matlamat: ")}<b>{t(list[i].en, list[i].ms)}</b></p>
      <p className="mb-1 text-sm">{t("Tap the line with the bug.", "Ketik baris yang ada pepijat.")}</p>
      <div className="rounded-xl bg-[#0d1b2a] p-2 font-mono text-sm">
        {list[i].lines.map((line, k) => (
          <button key={k} onClick={() => choose(k)} className="block w-full whitespace-pre rounded px-2 py-2 text-left hover:bg-white/10">
            <span className="mr-3 opacity-40">{k + 1}</span>{line}
          </button>
        ))}
      </div>
    </>
  );
}

/* ---------- 9. Accountant: match receipts to the bank statement ---------- */
const vendors = ["Pasar Mini Sentral", "TNB", "Air Selangor", "Kedai Buku Rakyat", "Syarikat Tiga Bintang", "Bengkel Maju", "Klinik Sentral", "Gerai Kak Timah"];

function Ledger({ end }: { end: End }) {
  const { t } = useLang();
  const data = useMemo(() => {
    const names = shuffle(vendors).slice(0, 6);
    const receipts = names.map((name) => ({ name, amount: rnd(300, 19900) * 5 }));
    const missing = rnd(0, 5);
    const bank = receipts.map((r, k) => ({ amount: r.amount, day: rnd(1, 28), forReceipt: k })).filter((b) => b.forReceipt !== missing);
    bank.push({ amount: receipts[missing].amount + 900, day: rnd(1, 28), forReceipt: -1 }); // looks similar, but is not the same payment
    return { receipts, missing, bank: shuffle(bank) };
  }, []);
  const [sel, setSel] = useState<number | null>(null);
  const [done, setDone] = useState<Record<number, "match" | "flag">>({});
  const [usedBank, setUsedBank] = useState<number[]>([]);
  const [errors, setErrors] = useState(0);
  const total = 6;
  const score = (d: Record<number, string>, e: number) => Math.max(0, (Object.keys(d).length - e * 0.5) / total);
  const left = useClock(50, () => end(score(done, errors)));
  const finish = (d: Record<number, "match" | "flag">, e: number) => {
    if (Object.keys(d).length === total) end(score(d, e));
  };
  const tapBank = (b: number) => {
    if (sel === null) return;
    if (data.bank[b].forReceipt === sel) {
      const d = { ...done, [sel]: "match" as const };
      setDone(d);
      setUsedBank([...usedBank, b]);
      setSel(null);
      finish(d, errors);
    } else setErrors(errors + 1);
  };
  const flag = () => {
    if (sel === null) return;
    if (sel === data.missing) {
      const d = { ...done, [sel]: "flag" as const };
      setDone(d);
      setSel(null);
      finish(d, errors);
    } else setErrors(errors + 1);
  };
  return (
    <>
      <Top left={left}>🧾 {Object.keys(done).length}/{total} · ❌ {errors}</Top>
      <p className="mb-2 text-sm">{t("Tap a receipt, then its exact payment in the bank list. If nothing matches, tap Not paid.", "Ketik resit, kemudian bayarannya yang tepat dalam senarai bank. Jika tiada yang sama, ketik Belum dibayar.")}</p>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold">{t("RECEIPTS", "RESIT")}</p>
          {data.receipts.map((r, k) => (
            <button key={k} disabled={!!done[k]} onClick={() => setSel(k)} className={`rounded-xl p-2 text-left text-sm ${done[k] === "match" ? "bg-[#2e7d4f]" : done[k] === "flag" ? "bg-[#b9770e]" : sel === k ? "bg-[#ffc933] text-[#4a2c00]" : "bg-[#24708f]"}`}>
              {r.name}<br /><b>{rm(r.amount)}</b>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold">{t("BANK STATEMENT", "PENYATA BANK")}</p>
          {data.bank.map((b, k) => (
            <button key={k} disabled={usedBank.includes(k)} onClick={() => tapBank(k)} className={`rounded-xl p-2 text-left text-sm ${usedBank.includes(k) ? "bg-[#2e7d4f]" : "bg-[#24708f]"}`}>
              {b.day} Dec<br /><b>{rm(b.amount)}</b>
            </button>
          ))}
        </div>
      </div>
      <button className={`${gold} mt-3 w-full`} disabled={sel === null} onClick={flag}>🚩 {t("Not paid", "Belum dibayar")}</button>
    </>
  );
}

/* ---------- 10. Engineer: balance the beam ---------- */
const weights = [0, 1, 2, 3, 5];

function Lever({ end }: { end: End }) {
  const { t } = useLang();
  const puzzles = useMemo(() => Array.from({ length: 4 }, () => ({ w: rnd(2, 6), d: rnd(2, 4) })), []);
  const [i, setI] = useState(0);
  const [slots, setSlots] = useState([0, 0, 0, 0]);
  const [solved, setSolved] = useState(0);
  const solvedRef = useRef(0);
  const left = useClock(60, () => end(solvedRef.current / 4));
  const p = puzzles[i];
  const target = p.w * p.d;
  const torque = slots.reduce((a, w, k) => a + w * (k + 1), 0);
  const balanced = torque === target;
  const angle = Math.max(-14, Math.min(14, (torque - target) * 1.5));
  useEffect(() => {
    if (!balanced) return;
    const id = setTimeout(() => {
      solvedRef.current += 1;
      setSolved(solvedRef.current);
      if (i + 1 === 4) return end(solvedRef.current / 4);
      setI(i + 1);
      setSlots([0, 0, 0, 0]);
    }, 800);
    return () => clearTimeout(id);
  }, [balanced, i, end]);
  const at = (pos: number) => `${50 + pos * 9}%`;
  return (
    <>
      <Top left={left}>{t("Beam", "Alur")} {Math.min(i + 1, 4)}/4 · ✅ {solved}</Top>
      <p className="text-sm">{t("Tap the spots on the right to add weight until the beam is level.", "Ketik tempat di sebelah kanan untuk tambah berat sehingga alur seimbang.")}</p>
      <div className="relative mx-auto mt-6 h-40 w-full">
        <div className="absolute inset-x-0 top-14 h-3 rounded bg-[#d9c7a3] transition-transform duration-300" style={{ transform: `rotate(${angle}deg)` }}>
          <div className="absolute -top-9 flex h-8 w-14 -translate-x-1/2 items-center justify-center rounded bg-[#D93A4A] text-sm font-bold" style={{ left: at(-p.d) }}>{p.w} kg</div>
          {slots.map((w, k) => (
            <button key={k} onClick={() => setSlots(slots.map((v, n) => (n === k ? weights[(weights.indexOf(v) + 1) % weights.length] : v)))} className={`absolute -top-9 flex h-8 w-12 -translate-x-1/2 items-center justify-center rounded text-sm font-bold ${w ? "bg-[#2bc4b0] text-[#08323a]" : "border-2 border-dashed border-white/60"}`} style={{ left: at(k + 1) }}>
              {w ? `${w} kg` : "+"}
            </button>
          ))}
        </div>
        <div className="absolute left-1/2 top-[4.6rem] h-0 w-0 -translate-x-1/2 border-x-[16px] border-b-[28px] border-x-transparent border-b-[#8c96ad]" />
      </div>
      <p className="mt-2 text-center font-bold text-[#ffc933]">{balanced ? t("Balanced! ✅", "Seimbang! ✅") : angle > 0 ? t("Too heavy on the right", "Terlalu berat di kanan") : t("Too light on the right", "Terlalu ringan di kanan")}</p>
      <p className="text-center text-xs opacity-80">{t("Weight × distance from the middle must match on both sides.", "Berat × jarak dari tengah mesti sama di kedua-dua belah.")}</p>
    </>
  );
}

/* ---------- 11. Teacher: look after the class ---------- */
type Student = { mood: number; life: number }; // mood 0 = fine, 1 = hand up, 2 = asleep, 3 = chatting
const moods = ["🙂", "🙋", "😴", "💬"];
const kids = ["🧒", "👧", "👦", "🧒🏽", "👧🏻", "👦🏾"];
const actions: [string, string, string][] = [["Answer", "Jawab", "🙋"], ["Wake up", "Kejutkan", "😴"], ["Quiet", "Diam", "💬"]];

function Class({ end }: { end: End }) {
  const { t } = useLang();
  const [students, setStudents] = useState<Student[]>(() => kids.map(() => ({ mood: 0, life: 0 })));
  const [act, setAct] = useState(0);
  const ref = useRef<Student[]>(students);
  const stats = useRef({ spawned: 0, solved: 0, mistakes: 0, next: 5, time: 0 });
  const score = () => Math.max(0, stats.current.solved - stats.current.mistakes * 0.5) / Math.max(1, stats.current.spawned);
  const left = useClock(40, () => end(score()));
  useEffect(() => {
    const id = setInterval(() => {
      const s = stats.current;
      s.time += 0.1;
      let cs = ref.current.map((c) => (c.mood ? { ...c, life: c.life - 1 } : c));
      cs = cs.map((c) => (c.mood && c.life <= 0 ? { mood: 0, life: 0 } : c));
      if (s.time >= s.next) {
        const calm = cs.map((c, k) => (c.mood === 0 ? k : -1)).filter((k) => k >= 0);
        if (calm.length) {
          const k = pick(calm);
          cs[k] = { mood: rnd(1, 3), life: 45 };
          s.spawned += 1;
        }
        s.next = s.time + 1.1;
      }
      ref.current = cs;
      setStudents(cs);
    }, 100);
    return () => clearInterval(id);
  }, []);
  const tap = (k: number) => {
    const c = ref.current[k];
    if (!c.mood) return;
    if (c.mood - 1 === act) {
      stats.current.solved += 1;
      ref.current = ref.current.map((x, n) => (n === k ? { mood: 0, life: 0 } : x));
    } else stats.current.mistakes += 1;
    setStudents(ref.current);
  };
  return (
    <>
      <Top left={left}>✅ {stats.current.solved} · ❌ {stats.current.mistakes}</Top>
      <p className="mb-2 text-sm">{t("Pick the right action, then tap the student who needs it.", "Pilih tindakan yang betul, kemudian ketik murid yang memerlukannya.")}</p>
      <div className="mb-3 grid grid-cols-3 gap-2">
        {actions.map(([en, ms, icon], k) => (
          <button key={k} onClick={() => setAct(k)} className={`${btn} ${act === k ? "!bg-[#ffc933] text-[#4a2c00]" : ""}`}>{icon} {t(en, ms)}</button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {students.map((s, k) => (
          <button key={k} onClick={() => tap(k)} className="relative rounded-2xl bg-[#faf7f0] py-4 text-4xl active:scale-95">
            {kids[k]}
            <span className="absolute right-1 top-1 text-2xl">{moods[s.mood]}</span>
            {s.mood > 0 && <div className="absolute inset-x-2 bottom-1 h-1.5 rounded-full bg-black/20"><div className="h-1.5 rounded-full bg-[#ff6b5a]" style={{ width: `${(s.life / 45) * 100}%` }} /></div>}
          </button>
        ))}
      </div>
    </>
  );
}

/* ---------- 12. Healthcare worker: triage, then CPR rhythm ---------- */
const patientNames = ["Encik Ahmad", "Puan Mei Ling", "Mr Raju", "Cik Siti", "Datuk Wong", "Pn Aminah", "Adik Daniel"];
const makePatient = (name: string) => {
  const urgent = Math.random() < 0.5;
  let temp = rnd(362, 378) / 10;
  let pulse = rnd(60, 100);
  let spo2 = rnd(95, 99);
  if (urgent) {
    const which = rnd(0, 2);
    if (which === 0) temp = rnd(390, 402) / 10;
    else if (which === 1) pulse = rnd(125, 150);
    else spo2 = rnd(85, 91);
  }
  return { name, temp, pulse, spo2, urgent };
};

function Ward({ end }: { end: End }) {
  const { t } = useLang();
  const patients = useMemo(() => shuffle(patientNames).slice(0, 5).map(makePatient), []);
  const [stage, setStage] = useState<"triage" | "cpr">("triage");
  const [i, setI] = useState(0);
  const [ok, setOk] = useState(0);
  const [flash, setFlash] = useState("");
  const [s1, setS1] = useState(0);
  const choose = (urgent: boolean) => {
    const n = ok + (patients[i].urgent === urgent ? 1 : 0);
    if (i + 1 === 5) {
      setS1(n / 5);
      return setStage("cpr");
    }
    setOk(n);
    setI(i + 1);
    setFlash(patients[i].urgent === urgent ? "✅" : "❌");
  };
  if (stage === "cpr") return <Cpr s1={s1} end={end} />;
  const p = patients[i];
  return (
    <>
      <Top>{flash} {t("Patient", "Pesakit")} {i + 1}/5</Top>
      <Bar value={i / 5} />
      <p className="mb-2 rounded-xl bg-black/30 p-2 text-sm">
        {t("URGENT if: temperature 39°C or higher, pulse above 120, or oxygen below 92%.", "KECEMASAN jika: suhu 39°C ke atas, nadi melebihi 120, atau oksigen di bawah 92%.")}
      </p>
      <div className="rounded-2xl bg-[#faf7f0] p-3 text-[#14213D]">
        <p className="font-bold">🧑‍⚕️ {p.name}</p>
        <p>🌡️ {t("Temperature", "Suhu")}: <b>{p.temp.toFixed(1)}°C</b></p>
        <p>❤️ {t("Pulse", "Nadi")}: <b>{p.pulse}</b></p>
        <p>🫁 {t("Oxygen", "Oksigen")}: <b>{p.spo2}%</b></p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button className={`${btn} !bg-[#b8323f]`} onClick={() => choose(true)}>🚑 {t("Urgent", "Kecemasan")}</button>
        <button className={`${btn} !bg-[#2e7d4f]`} onClick={() => choose(false)}>🪑 {t("Routine", "Biasa")}</button>
      </div>
    </>
  );
}

const BEAT = 545; // 110 compressions a minute
function Cpr({ s1, end }: { s1: number; end: End }) {
  const { t } = useLang();
  const [taps, setTaps] = useState(0);
  const [hits, setHits] = useState(0);
  const start = useRef(0);
  useEffect(() => {
    start.current = performance.now();
  }, []);
  const finish = (h: number) => end(0.5 * s1 + 0.5 * (h / 12));
  const left = useClock(15, () => finish(hits));
  const press = () => {
    const off = (((performance.now() - start.current - 80) % BEAT) + BEAT) % BEAT;
    const hit = Math.min(off, BEAT - off) <= 140;
    const h = hits + (hit ? 1 : 0);
    if (taps + 1 === 12) return finish(h);
    setTaps(taps + 1);
    setHits(h);
  };
  return (
    <>
      <style>{`@keyframes beat{0%{transform:scale(1)}15%{transform:scale(1.3)}100%{transform:scale(1)}}`}</style>
      <Top left={left}>{t("CPR", "CPR")} {taps}/12</Top>
      <p className="text-center text-sm">{t("Press the chest in time with the heartbeat.", "Tekan dada mengikut rentak degupan jantung.")}</p>
      <div className="my-6 text-center text-7xl" style={{ animation: `beat ${BEAT}ms infinite` }}>❤️</div>
      <button className={`${gold} w-full !py-6 text-xl`} onPointerDown={press}>🫸 {t("Compress", "Tekan")}</button>
      <p className="mt-2 text-center text-sm">{t("In time", "Mengikut rentak")}: {hits}</p>
    </>
  );
}

/* ---------- The shell: instructions, play, result ---------- */
const games: Record<string, { Game: (p: { end: End }) => ReactNode; icon: string; en: string; ms: string }> = {
  "Restaurant crew": { Game: Crew, icon: "🍛", en: "Make each drink exactly as the customer orders. Serve 5 in 60 seconds.", ms: "Buat setiap minuman tepat mengikut pesanan pelanggan. Hidang 5 dalam 60 saat." },
  "Retail assistant": { Game: Cashier, icon: "🛒", en: "Work the till. Give the right change to 5 customers.", ms: "Jaga kaunter bayaran. Beri baki yang betul kepada 5 pelanggan." },
  Barista: { Game: Pour, icon: "☕", en: "Pour 5 drinks. Hold to pour, let go at the red line.", ms: "Tuang 5 minuman. Tahan untuk tuang, lepaskan pada garisan merah." },
  "Administrative assistant": { Game: Filing, icon: "🗂️", en: "Sort 10 documents into the right folders in 40 seconds.", ms: "Susun 10 dokumen ke dalam fail yang betul dalam 40 saat." },
  "Customer service executive": { Game: Calls, icon: "🎧", en: "Answer several callers at once and fix their problems before they hang up.", ms: "Jawab beberapa pemanggil serentak dan selesaikan masalah mereka sebelum mereka letak telefon." },
  "Marketing executive": { Game: Campaign, icon: "📣", en: "Split your ad budget across channels to reach as many people as possible.", ms: "Bahagikan bajet iklan merentas saluran untuk capai seramai mungkin orang." },
  "Data analyst": { Game: Charts, icon: "📈", en: "Read 6 sales charts quickly and spot the answer.", ms: "Baca 6 carta jualan dengan cepat dan cari jawapannya." },
  "Software developer": { Game: Debug, icon: "💻", en: "Find the bug in 6 short programs.", ms: "Cari pepijat dalam 6 atur cara pendek." },
  Accountant: { Game: Ledger, icon: "🧮", en: "Match receipts to the bank statement and flag any payment that is missing.", ms: "Padankan resit dengan penyata bank dan tandakan bayaran yang tiada." },
  Engineer: { Game: Lever, icon: "🏗️", en: "Balance 4 beams by adding weights on the right side.", ms: "Seimbangkan 4 alur dengan menambah berat di sebelah kanan." },
  Teacher: { Game: Class, icon: "🏫", en: "Keep the class under control: answer, wake up or quieten the right students.", ms: "Kawal kelas: jawab, kejutkan atau diamkan murid yang betul." },
  "Healthcare worker": { Game: Ward, icon: "🏥", en: "Sort 5 patients by urgency, then do CPR to the beat.", ms: "Asingkan 5 pesakit mengikut kecemasan, kemudian lakukan CPR mengikut rentak." },
};

export default function JobGame({ job, pay, finish, close }: { job: string; pay: number; finish: (score: number) => void; close: () => void }) {
  const { t, tr } = useLang();
  const [stage, setStage] = useState<"intro" | "play" | "done">("intro");
  const [score, setScore] = useState(0);
  const g = games[job];
  const onEnd = useMemo<End>(() => (s) => { setScore(Math.max(0, Math.min(1, s))); setStage("done"); }, []);
  const earned = Math.round(pay * score);
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 p-3 text-white">
      <div className="max-h-full w-full max-w-md touch-pan-y overflow-y-auto rounded-3xl border-2 border-white/30 bg-[#1b546f] p-4 shadow-2xl">
        {stage === "intro" && (
          <>
            <p className="text-center text-6xl">{g.icon}</p>
            <h2 className="mt-2 text-center text-2xl font-extrabold text-[#ffc933]">{tr(jobMs, job)}</h2>
            <p className="my-3 text-center">{t(g.en, g.ms)}</p>
            <p className="mb-4 text-center text-sm opacity-80">{t(`Full pay for this shift: RM${pay}`, `Gaji penuh untuk syif ini: RM${pay}`)}</p>
            <button className={`${gold} w-full`} onClick={() => setStage("play")}>{t("Start shift", "Mula syif")}</button>
            <button className="mt-2 w-full rounded-2xl border-2 border-white/30 py-2" onClick={close}>{t("Not now", "Bukan sekarang")}</button>
          </>
        )}
        {stage === "play" && (
          <>
            <g.Game end={onEnd} />
            <button className="mt-4 w-full rounded-2xl border-2 border-white/30 py-2 text-sm" onClick={close}>{t("Quit (no pay)", "Berhenti (tiada gaji)")}</button>
          </>
        )}
        {stage === "done" && (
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
