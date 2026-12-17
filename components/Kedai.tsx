"use client";

import { Box, Figure, Label, Room, Stage, chip, gold, pick, pill, rnd, useSim } from "./Workplace";
import { useLang } from "./lang";

type End = (score: number) => void;
const rm = (sen: number) => `RM${(sen / 100).toFixed(2)}`;

type Product = { id: string; en: string; ms: string; price: number; shelf: string };
const products: Product[] = [
  { id: "air", en: "Mineral water", ms: "Air mineral", price: 150, shelf: "minuman" },
  { id: "susu", en: "Fresh milk", ms: "Susu segar", price: 690, shelf: "minuman" },
  { id: "teh", en: "Canned tea", ms: "Teh tin", price: 260, shelf: "minuman" },
  { id: "roti", en: "Bread", ms: "Roti", price: 280, shelf: "roti" },
  { id: "biskut", en: "Biscuits", ms: "Biskut", price: 350, shelf: "roti" },
  { id: "kek", en: "Cake slice", ms: "Kek", price: 420, shelf: "roti" },
  { id: "mee", en: "Instant noodles", ms: "Mee segera", price: 120, shelf: "dapur" },
  { id: "gula", en: "Sugar 1kg", ms: "Gula 1kg", price: 290, shelf: "dapur" },
  { id: "minyak", en: "Cooking oil", ms: "Minyak masak", price: 580, shelf: "dapur" },
];
const shelves = [
  { id: "minuman", en: "Drinks", ms: "Minuman", color: "#3b8fc4", x: -5.8 },
  { id: "roti", en: "Bread & snacks", ms: "Roti & snek", color: "#d9902f", x: -3 },
  { id: "dapur", en: "Kitchen goods", ms: "Barang dapur", color: "#6aa84f", x: -0.2 },
];
const coins = [10, 20, 50, 100, 500, 1000, 2000];
const notes = [500, 1000, 2000, 5000, 10000];

type Cust = { kind: "buy" | "ask"; items: Product[]; scanned: boolean[]; paid: "cash" | "wallet"; given: number; asked: boolean; stage: "ask" | "scan" | "pay" | "change" };
const TOTAL = 6;
const makeCust = (kind: "buy" | "ask"): Cust => {
  const n = kind === "ask" ? 1 : rnd(2, 4);
  const items = Array.from({ length: n }, () => pick(products));
  const sum = items.reduce((a, p) => a + p.price, 0);
  const given = notes.find((x) => x >= sum && (Math.random() < 0.6 || x === 10000)) ?? notes.find((x) => x >= sum)!;
  return { kind, items, scanned: items.map(() => false), paid: kind === "ask" ? "wallet" : "cash", given, asked: false, stage: kind === "ask" ? "ask" : "scan" };
};

export default function Kedai({ end, quit }: { end: End; quit: () => void }) {
  const { t } = useLang();
  const [s, bump] = useSim(() => {
    const order: ("buy" | "ask")[] = ["buy", "ask", "buy", "buy", "ask", "buy"];
    return { order, n: 0, cust: makeCust(order[0]), tray: [] as number[], msg: "", mistakes: 0, done: false };
  });
  const c = s.cust;
  const total = c.items.reduce((a, p) => a + p.price, 0);
  const scannedTotal = c.items.reduce((a, p, i) => a + (c.scanned[i] ? p.price : 0), 0);
  const allScanned = c.scanned.every(Boolean);
  const change = c.paid === "cash" ? c.given - total : 0;
  const trayTotal = s.tray.reduce((a, v) => a + v, 0);
  const say = (m: string) => { s.msg = m; bump(); };
  const next = () => {
    s.n += 1;
    s.tray = [];
    s.msg = "";
    if (s.n >= TOTAL) {
      if (!s.done) { s.done = true; end(Math.max(0, (TOTAL - 0.5 * s.mistakes) / TOTAL)); }
      return;
    }
    s.cust = makeCust(s.order[s.n]);
    bump();
  };
  const scan = (i: number) => {
    if (c.stage !== "scan" || c.scanned[i]) return;
    c.scanned[i] = true;
    say(`${t(c.items[i].en, c.items[i].ms)}  ${rm(c.items[i].price)}`);
  };
  const shelf = (id: string) => {
    if (c.stage !== "ask") return say(t("Nobody is asking for directions.", "Tiada pelanggan bertanya arah."));
    if (id === c.items[0].shelf) {
      c.stage = "scan";
      c.asked = true;
      say(t("“Thank you!” The customer brings it to the counter.", "“Terima kasih!” Pelanggan bawa ke kaunter."));
    } else {
      s.mistakes += 1;
      say(t("That's the wrong shelf. “Not here...”", "Rak salah. “Takde pun kat sini...”"));
    }
  };
  const charge = () => {
    if (!allScanned) return say(t("Scan every item first.", "Imbas semua barang dahulu."));
    c.stage = c.paid === "cash" ? "change" : "pay";
    if (c.paid === "wallet") { say(t("The customer paid by e-wallet. No change.", "Pelanggan bayar guna e-dompet. Tiada baki.")); c.stage = "pay"; }
    else say(t(`The customer gives ${rm(c.given)}. Give the right change.`, `Pelanggan beri ${rm(c.given)}. Beri baki yang betul.`));
  };
  const giveChange = () => {
    if (trayTotal === change) { say(t("“Thank you, bye!” 😊", "“Terima kasih, bye!” 😊")); setTimeout(next, 0); }
    else { s.mistakes += 1; s.tray = []; say(t(`Wrong change! It should be ${rm(change)}.`, `Baki salah! Sepatutnya ${rm(change)}.`)); }
  };
  const done = () => next();
  const askName = c.items[0];
  return (
    <div className="absolute inset-0">
      <Stage>
        <Room w={16} d={10} floor="#e6e0d2" wall="#f3efe4">
          <Label text="KEDAI 24J" at={[0, 4.0, -4.85]} scale={3} color="#1d6fb5" />
          {shelves.map((sh) => (
            <group key={sh.id}>
              <Box name={`shelf-${sh.id}`} at={[sh.x, 1.5, -4.2]} size={[2.5, 3, 0.9]} color={sh.color} onClick={() => shelf(sh.id)} />
              {[0.6, 1.5, 2.4].map((y) => <Box key={y} at={[sh.x, y, -3.7]} size={[2.3, 0.15, 0.2]} color="#f3efe4" />)}
              <Label text={t(sh.en, sh.ms)} at={[sh.x, 3.5, -3.7]} scale={1.1} />
            </group>
          ))}
          <Box at={[3.2, 0.55, 1.2]} size={[5.2, 1.1, 1.5]} color="#4a3b2c" />
          <Box at={[3.2, 1.13, 1.2]} size={[5.4, 0.08, 1.6]} color="#d9d2c0" />
          <Box at={[4.9, 1.45, 1.2]} size={[1.0, 0.6, 0.7]} color="#222" />
          <Label text="POS" at={[4.9, 2.1, 1.2]} scale={0.7} />
          <Figure at={[3.2, 0, 2.7]} shirt="#1d6fb5" skin="#b97f59" />
          <Label text={t("You", "Anda")} at={[3.2, 2.7, 2.7]} scale={0.6} />
          <Figure at={[3.2, 0, -0.3]} shirt="#c0485a" skin="#e0b48a" />
          {c.stage === "ask" && <Label text={`${t("Where is the", "Mana")} ${t(askName.en, askName.ms)}?`} at={[3.2, 3.0, -0.3]} scale={1.3} color="#faf7f0" ink="#14213D" />}
          {c.items.map((p, i) => (c.stage === "ask" ? null : (
            <group key={i}>
              <Box name={`item-${i}`} at={[1.6 + i * 0.9, 1.45, 1.2]} size={[0.6, 0.6, 0.6]} color={c.scanned[i] ? "#9ad48a" : "#e6a43a"} onClick={() => scan(i)} />
              <Label text={t(p.en, p.ms)} at={[1.6 + i * 0.9, 2.1, 1.2]} scale={0.7} color={c.scanned[i] ? "#2e7d4f" : "#14455c"} />
            </group>
          )))}
          <Figure at={[6.3, 0, -1.5]} shirt="#6b4c9a" />
          <Figure at={[6.3, 0, -3]} shirt="#3b6ea5" skin="#8d5a3b" />
        </Room>
      </Stage>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 text-white">
        <div className={`${pill} px-3 py-2`}>🛒 {Math.min(s.n + 1, TOTAL)}/{TOTAL}</div>
        <button onClick={quit} className={`${pill} pointer-events-auto px-3 py-2 text-sm`}>✕ {t("Quit (no pay)", "Berhenti (tiada gaji)")}</button>
      </div>
      <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-md flex-col gap-2 rounded-t-3xl border-2 border-white/30 bg-[#1b546f] p-3 text-white">
        <p className="rounded-xl bg-[#faf7f0] p-2 text-center text-sm text-[#14213D]">
          {s.msg || (c.stage === "ask" ? t("The customer asks where an item is. Tap the correct shelf.", "Pelanggan tanya barang di mana. Ketik rak yang betul.") : t("Tap each item on the counter to scan it.", "Ketik setiap barang di kaunter untuk imbas."))}
        </p>
        {c.stage !== "ask" && (
          <div className="rounded-xl bg-black/30 p-2 text-sm">
            {c.items.map((p, i) => c.scanned[i] && <p key={i} className="flex justify-between"><span>{t(p.en, p.ms)}</span><span>{rm(p.price)}</span></p>)}
            <p className="mt-1 flex justify-between border-t border-white/30 pt-1 text-lg font-extrabold text-[#ffc933]"><span>{t("Total", "Jumlah")}</span><span>{rm(scannedTotal)}</span></p>
          </div>
        )}
        {c.stage === "scan" && <button className={gold} disabled={!allScanned} onClick={charge}>{c.paid === "cash" ? t("Take cash payment", "Terima bayaran tunai") : t("Charge e-wallet", "Caj e-dompet")}</button>}
        {c.stage === "change" && (
          <>
            <p className="text-center text-sm">{t("Customer gave", "Pelanggan beri")} <b>{rm(c.given)}</b> · {t("Total", "Jumlah")} <b>{rm(total)}</b> · {t("Change in tray", "Baki dalam dulang")}: <b className="text-[#ffc933]">{rm(trayTotal)}</b></p>
            <div className="grid grid-cols-4 gap-1">
              {[...coins].map((v) => <button key={v} className={`${chip} text-xs`} onClick={() => { s.tray.push(v); bump(); }}>{v < 100 ? `${v}sen` : `RM${v / 100}`}</button>)}
              <button className={`${chip} text-xs !bg-[#8f1d2c]`} onClick={() => { s.tray = []; bump(); }}>{t("Clear", "Kosongkan")}</button>
            </div>
            <button className={gold} onClick={giveChange}>{t("Give change", "Beri baki")}</button>
          </>
        )}
        {c.stage === "pay" && <button className={gold} onClick={done}>{t("Next customer", "Pelanggan seterusnya")}</button>}
      </div>
    </div>
  );
}
