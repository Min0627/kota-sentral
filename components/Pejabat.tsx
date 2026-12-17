"use client";

import { Box, Figure, Label, Room, Stage, chip, gold, pick, pill, rnd, useSim } from "./Workplace";
import { useLang } from "./lang";

type End = (score: number) => void;
const rm = (n: number) => `RM${n.toLocaleString("en-MY")}`;

const accounts = [
  { id: "cash", en: "Cash", ms: "Tunai" }, { id: "recv", en: "Receivables", ms: "Penghutang" },
  { id: "stock", en: "Inventory", ms: "Inventori" }, { id: "equip", en: "Equipment", ms: "Peralatan" },
  { id: "pay", en: "Payables", ms: "Pemiutang" }, { id: "sales", en: "Sales", ms: "Jualan" },
  { id: "rent", en: "Rent expense", ms: "Belanja sewa" }, { id: "wages", en: "Salaries expense", ms: "Belanja gaji" },
];
const nameOf = (id: string, t: (a: string, b: string) => string) => { const a = accounts.find((x) => x.id === id)!; return t(a.en, a.ms); };

type Doc = { en: string; ms: string; dr: string; cr: string; lo: number; hi: number };
const docs: Doc[] = [
  { en: "Sales receipt: customers paid in cash for goods sold.", ms: "Resit jualan: pelanggan bayar tunai untuk barang yang dijual.", dr: "cash", cr: "sales", lo: 8, hi: 40 },
  { en: "Receipt: paid the shop rent in cash.", ms: "Resit: bayar sewa kedai secara tunai.", dr: "rent", cr: "cash", lo: 10, hi: 20 },
  { en: "Supplier invoice: bought stock, to be paid later.", ms: "Invois pembekal: beli stok, bayar kemudian.", dr: "stock", cr: "pay", lo: 6, hi: 30 },
  { en: "Payslip summary: paid staff salaries in cash.", ms: "Ringkasan gaji: bayar gaji pekerja secara tunai.", dr: "wages", cr: "cash", lo: 12, hi: 30 },
  { en: "Bank slip: a customer paid their old invoice in cash.", ms: "Slip bank: pelanggan bayar invois lama secara tunai.", dr: "cash", cr: "recv", lo: 5, hi: 15 },
  { en: "Sales invoice: sold goods to a customer on credit.", ms: "Invois jualan: jual barang kepada pelanggan secara hutang.", dr: "recv", cr: "sales", lo: 8, hi: 25 },
  { en: "Receipt: bought a new freezer, paid in cash.", ms: "Resit: beli peti sejuk baru, bayar tunai.", dr: "equip", cr: "cash", lo: 15, hi: 30 },
  { en: "Bank slip: paid a supplier we owed money to.", ms: "Slip bank: bayar pembekal yang kita berhutang.", dr: "pay", cr: "cash", lo: 5, hi: 20 },
];
const OPEN_CASH = 5000;
const TOTAL = 6;

export default function Pejabat({ end, quit }: { end: End; quit: () => void }) {
  const { t } = useLang();
  const [s, bump] = useSim(() => ({
    queue: Array.from({ length: TOTAL }, () => { const d = pick(docs); return { d, amount: rnd(d.lo, d.hi) * 100 }; }),
    n: 0, cur: null as null | { d: Doc; amount: number }, form: false, dr: "", cr: "", amt: "", bal: Object.fromEntries(accounts.map((a) => [a.id, 0])) as Record<string, number>,
    mistakes: 0, msg: "", stage: "docs" as "docs" | "q1" | "q2", opts: [] as number[], done: false,
  }));
  const say = (m: string) => { s.msg = m; bump(); };
  const pull = () => {
    if (s.stage !== "docs") return;
    if (s.cur) return say(t("Finish the document on your desk first.", "Siapkan dokumen di meja anda dahulu."));
    s.cur = s.queue[s.n];
    s.msg = "";
    bump();
  };
  const open = () => {
    if (s.stage !== "docs") return;
    if (!s.cur) return say(t("Take a document from the tray first.", "Ambil dokumen dari dulang dahulu."));
    s.form = true; bump();
  };
  const post = () => {
    const cur = s.cur!;
    if (s.dr === cur.d.dr && s.cr === cur.d.cr && Number(s.amt) === cur.amount) {
      const debitNormal = ["cash", "recv", "stock", "equip", "rent", "wages"];
      s.bal[cur.d.dr] += debitNormal.includes(cur.d.dr) ? cur.amount : -cur.amount;
      s.bal[cur.d.cr] += debitNormal.includes(cur.d.cr) ? -cur.amount : cur.amount;
      s.n += 1; s.cur = null; s.form = false; s.dr = ""; s.cr = ""; s.amt = "";
      s.msg = t("Entry posted. ✅", "Catatan direkodkan. ✅");
      if (s.n >= TOTAL) { s.stage = "q1"; makeOpts(); }
    } else {
      s.mistakes += 1;
      s.msg = t("That entry is wrong. Check the document: what came in, what went out, and how much?", "Catatan salah. Semak dokumen: apa masuk, apa keluar, dan berapa?");
    }
    bump();
  };
  const cash = () => OPEN_CASH + s.bal.cash;
  const profit = () => s.bal.sales - s.bal.rent - s.bal.wages;
  const makeOpts = () => {
    const right = s.stage === "q1" ? cash() : profit();
    const set = new Set<number>([right]);
    while (set.size < 3) set.add(right + pick([-1, 1]) * rnd(1, 9) * 100 * pick([1, 5]));
    s.opts = [...set].sort(() => Math.random() - 0.5);
  };
  const answer = (v: number) => {
    const right = s.stage === "q1" ? cash() : profit();
    if (v !== right) { s.mistakes += 1; s.msg = t("Not correct. Check your ledger and try again.", "Tidak betul. Semak lejar anda dan cuba lagi."); return bump(); }
    if (s.stage === "q1") { s.stage = "q2"; s.msg = ""; makeOpts(); return bump(); }
    if (!s.done) { s.done = true; end(Math.max(0, (TOTAL + 2 - 0.5 * s.mistakes) / (TOTAL + 2))); }
  };
  const cur = s.cur;
  const pool = accounts.map((a) => a.id);
  return (
    <div className="absolute inset-0">
      <Stage>
        <Room w={16} d={10} floor="#aeb7bd" wall="#e9eef2">
          <Label text="PEJABAT AKAUN MAJU" at={[0, 4.0, -4.85]} scale={3} color="#244a6b" />
          <Box at={[-1, 0.75, -1]} size={[5, 0.15, 2.2]} color="#7a5a3a" />
          {[[-3, -1.6], [1, -1.6], [-3, -0.4], [1, -0.4]].map(([x, z], i) => <Box key={i} at={[x, 0.37, z]} size={[0.15, 0.74, 0.15]} color="#5a4228" />)}
          <Box name="monitor" at={[-1, 1.55, -1.5]} size={[1.6, 1.0, 0.12]} color={s.form ? "#4aa3d8" : "#222"} onClick={open} />
          <Label text={t("Accounting app", "Aplikasi akaun")} at={[-1, 2.4, -1.5]} scale={0.9} color={cur ? "#2e7d4f" : "#14455c"} />
          <Box name="tray" at={[2.5, 1.0, -1.1]} size={[1.3, 0.35, 0.9]} color="#d9c7a3" onClick={pull} />
          {s.n < TOTAL && [0, 1, 2].slice(0, Math.min(3, TOTAL - s.n)).map((k) => <Box key={k} at={[2.5, 1.25 + k * 0.05, -1.1]} size={[1.0, 0.04, 0.7]} color="#ffffff" />)}
          <Label text={`${t("Document tray", "Dulang dokumen")} (${Math.max(0, TOTAL - s.n - (cur ? 1 : 0))})`} at={[2.5, 2.0, -1.1]} scale={0.9} color={!cur && s.n < TOTAL ? "#2e7d4f" : "#14455c"} />
          <Figure at={[-1, 0, 0.7]} sit shirt="#244a6b" />
          <Figure at={[5.5, 0, -2.6]} shirt="#8f1d2c" skin="#e0b48a" />
          <Label text={t("Manager", "Pengurus")} at={[5.5, 2.7, -2.6]} scale={0.7} />
          <Box at={[-6.8, 1.2, -3]} size={[1.2, 2.4, 1.2]} color="#8a949b" />
        </Room>
      </Stage>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 text-white">
        <div className={`${pill} px-3 py-2`}>📒 {Math.min(s.n, TOTAL)}/{TOTAL} · {t("Cash", "Tunai")} {rm(cash())}</div>
        <button onClick={quit} className={`${pill} pointer-events-auto px-3 py-2 text-sm`}>✕ {t("Quit (no pay)", "Berhenti (tiada gaji)")}</button>
      </div>
      <div className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[70%] max-w-md flex-col gap-2 overflow-y-auto rounded-t-3xl border-2 border-white/30 bg-[#1b546f] p-3 text-white">
        <p className="rounded-xl bg-[#faf7f0] p-2 text-center text-sm text-[#14213D]">
          {s.msg || (s.stage !== "docs" ? t("The manager wants a quick report. Check your books.", "Pengurus mahu laporan ringkas. Semak buku anda.") : cur ? t("Read the document, then tap the monitor to record the entry.", "Baca dokumen, kemudian ketik monitor untuk rekod catatan.") : t("Tap the document tray to take the next document.", "Ketik dulang dokumen untuk ambil dokumen seterusnya."))}
        </p>
        {cur && s.stage === "docs" && (
          <div className="rounded-xl bg-white p-3 text-[#14213D] shadow">
            <p className="text-xs font-bold uppercase opacity-60">📄 {t("Document", "Dokumen")} {s.n + 1}</p>
            <p>{t(cur.d.en, cur.d.ms)}</p>
            <p className="mt-1 text-lg font-extrabold">{t("Amount", "Jumlah")}: {rm(cur.amount)}</p>
          </div>
        )}
        {s.form && cur && (
          <div className="rounded-xl bg-black/30 p-2">
            <p className="text-sm font-bold text-[#ffc933]">{t("Journal entry", "Catatan jurnal")}</p>
            <p className="mt-1 text-xs">{t("Debit (receives / increases)", "Debit (terima / bertambah)")}</p>
            <div className="grid grid-cols-4 gap-1">{pool.map((id) => <button key={id} className={`${chip} text-[11px] ${s.dr === id ? "!bg-[#ffc933] !text-[#4a2c00]" : ""}`} onClick={() => { s.dr = id; bump(); }}>{nameOf(id, t)}</button>)}</div>
            <p className="mt-1 text-xs">{t("Credit (gives / decreases)", "Kredit (beri / berkurang)")}</p>
            <div className="grid grid-cols-4 gap-1">{pool.map((id) => <button key={id} className={`${chip} text-[11px] ${s.cr === id ? "!bg-[#ffc933] !text-[#4a2c00]" : ""}`} onClick={() => { s.cr = id; bump(); }}>{nameOf(id, t)}</button>)}</div>
            <input inputMode="numeric" value={s.amt} placeholder={t("Amount (RM)", "Jumlah (RM)")} onChange={(e) => { s.amt = e.target.value.replace(/\D/g, ""); bump(); }} className="mt-2 w-full rounded-lg bg-white p-2 text-[#14213D]" />
            <button className={`${gold} mt-2 w-full !py-2`} onClick={post}>{t("Post entry", "Rekod catatan")}</button>
          </div>
        )}
        {s.stage !== "docs" && (
          <div className="rounded-xl bg-black/30 p-2 text-sm">
            <p className="mb-1 font-bold text-[#ffc933]">
              {s.stage === "q1" ? t(`Opening cash was ${rm(OPEN_CASH)}. What is the cash balance now?`, `Tunai awal ${rm(OPEN_CASH)}. Berapa baki tunai sekarang?`) : t("What is the net profit? (Sales minus rent and salaries)", "Berapa untung bersih? (Jualan tolak sewa dan gaji)")}
            </p>
            <div className="grid grid-cols-3 gap-1">{s.opts.map((v) => <button key={v} className={chip} onClick={() => answer(v)}>{rm(v)}</button>)}</div>
          </div>
        )}
      </div>
    </div>
  );
}
