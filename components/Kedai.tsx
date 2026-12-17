"use client";

import { Box, Cyl, Figure, Label, Plant, Room, Stage, chip, gold, pick, pill, rnd, useSim } from "./Workplace";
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
    <div className="u-root">
      <Stage>
        <Room w={16} d={10} kind="shop">
          <Box at={[0, 3.9, -4.84]} size={[7, 1.0, 0.1]} color="#1d6fb5" />
          <Label text="KEDAI 24J" at={[0, 3.9, -4.7]} scale={3.2} color="#1d6fb5" />
          <Label text="24 JAM" at={[0, 3.2, -4.7]} scale={1.2} color="#d9a21b" />
          {shelves.map((sh) => (
            <group key={sh.id}>
              <group name={`shelf-${sh.id}`} position={[sh.x, 0, -4.1]} onClick={(e) => { e.stopPropagation(); shelf(sh.id); }}>
                <mesh position={[0, 1.5, -0.35]} castShadow receiveShadow><boxGeometry args={[2.6, 3, 0.1]} /><meshStandardMaterial color="#cfd3d6" metalness={0.5} roughness={0.4} /></mesh>
                {[0.1, 0.1 + 0.95, 0.1 + 1.9, 2.85].map((y) => <mesh key={y} position={[0, y, 0]} castShadow receiveShadow><boxGeometry args={[2.6, 0.08, 0.8]} /><meshStandardMaterial color="#aab0b5" metalness={0.5} roughness={0.4} /></mesh>)}
                {[0, 1, 2].flatMap((row) => Array.from({ length: 5 }, (_, i) => (
                  <mesh key={`${row}-${i}`} position={[-1 + i * 0.5, 0.45 + row * 0.95 + (sh.id === "minuman" ? 0.12 : 0), 0]} castShadow>
                    {sh.id === "minuman" ? <cylinderGeometry args={[0.15, 0.15, 0.55, 12]} /> : <boxGeometry args={[0.38, sh.id === "roti" ? 0.4 : 0.55, 0.4]} />}
                    <meshStandardMaterial color={["#e5e5e5", sh.color, "#f2c21b", "#d4492f", "#ffffff"][(i + row) % 5]} roughness={0.5} />
                  </mesh>
                )))}
              </group>
              <Box at={[sh.x, 3.4, -3.7]} size={[2.2, 0.5, 0.06]} color={sh.color} />
              <Label text={t(sh.en, sh.ms)} at={[sh.x, 3.55, -3.62]} scale={1.1} color={sh.color} />
            </group>
          ))}
          {/* chiller fridge */}
          <Box at={[-7.2, 1.5, -1.6]} size={[1.1, 3, 2]} color="#e9eef2" metal={0.3} />
          <Box at={[-6.62, 1.5, -1.6]} size={[0.04, 2.6, 1.7]} color="#8fcdee" opacity={0.45} />
          {[0.6, 1.5, 2.4].map((y) => [-2.3, -1.6, -0.9].map((z, i) => <Cyl key={`${y}${z}`} at={[-7.1, y, z + 0.0]} r={0.14} h={0.5} color={["#d9902f", "#3b8fc4", "#8f1d2c"][i]} />))}
          <Plant at={[-7.2, 0, 3.6]} s={0.9} />
          {/* cashier counter and POS */}
          <Box at={[3.2, 0.55, 1.2]} size={[5.2, 1.1, 1.5]} color="#3f4a56" />
          <Box at={[3.2, 1.13, 1.2]} size={[5.4, 0.08, 1.6]} color="#e9e6dd" rough={0.3} />
          <Box at={[3.2, 0.55, 1.96]} size={[5.0, 0.9, 0.04]} color="#1d6fb5" />
          <Box at={[5.1, 1.35, 1.0]} size={[0.8, 0.35, 0.6]} color="#2b2f33" />
          <Box at={[5.1, 1.65, 0.85]} size={[0.7, 0.45, 0.06]} color="#2b2f33" rot={[-0.3, 0, 0]} />
          <Box at={[5.1, 1.66, 0.88]} size={[0.62, 0.36, 0.02]} color="#9fd8f0" glow="#4aa3d8" rot={[-0.3, 0, 0]} />
          <Box at={[4.2, 1.2, 1.2]} size={[0.45, 0.1, 0.25]} color="#c62f2f" />
          <Box at={[4.2, 1.3, 1.2]} size={[0.3, 0.03, 0.03]} color="#ff4d4d" glow="#ff2020" />
          <Label text="POS" at={[5.1, 2.3, 0.9]} scale={0.7} />
          <Figure at={[3.2, 0, 2.7]} rot={Math.PI} shirt="#1d6fb5" skin="#b97f59" apron="#d9a21b" cap="#1d6fb5" />
          <Label text={t("You", "Anda")} at={[3.2, 2.7, 2.7]} scale={0.6} />
          <Figure at={[3.2, 0, -0.3]} shirt="#c0485a" skin="#e0b48a" hijab={c.kind === "ask" ? "#2f6f8f" : undefined} />
          {c.stage === "ask" && <Label text={`${t("Where is the", "Mana")} ${t(askName.en, askName.ms)}?`} at={[3.2, 3.0, -0.3]} scale={1.3} color="#faf7f0" ink="#14213D" />}
          {c.items.map((p, i) => (c.stage === "ask" ? null : (
            <group key={i}>
              <Box name={`item-${i}`} at={[1.4 + i * 0.95, 1.5, 1.2]} size={[0.55, 0.65, 0.55]} color={c.scanned[i] ? "#9ad48a" : shelves.find((x) => x.id === p.shelf)!.color} onClick={() => scan(i)} />
              <Label text={t(p.en, p.ms)} at={[1.4 + i * 0.95, 2.15, 1.2 - (i % 2) * 0.01]} scale={0.6} color={c.scanned[i] ? "#2e7d4f" : "#14455c"} />
            </group>
          )))}
          <Figure at={[6.3, 0, -1.5]} rot={Math.PI} shirt="#6b4c9a" />
          <Figure at={[6.3, 0, -3]} rot={Math.PI} shirt="#3b6ea5" skin="#8d5a3b" />
          {[0, 1, 2].map((k) => <Box key={k} at={[0.2 + k * 0.1, 0.12 + k * 0.1, 3.8]} size={[0.6, 0.1, 0.4]} color="#d4492f" />)}
        </Room>
      </Stage>
      <div className="u-top">
        <div className="u-pill">🛒 {Math.min(s.n + 1, TOTAL)}/{TOTAL}</div>
        <button onClick={quit} className="u-pill u-quit">✕ {t("Quit (no pay)", "Berhenti (tiada gaji)")}</button>
      </div>
      <div className="u-sheet">
        <p className="u-paper c">
          {s.msg || (c.stage === "ask" ? t("The customer asks where an item is. Tap the correct shelf.", "Pelanggan tanya barang di mana. Ketik rak yang betul.") : t("Tap each item on the counter to scan it.", "Ketik setiap barang di kaunter untuk imbas."))}
        </p>
        {c.stage !== "ask" && (
          <div className="u-info">
            {c.items.map((p, i) => c.scanned[i] && <p key={i} className="u-spread"><span>{t(p.en, p.ms)}</span><span>{rm(p.price)}</span></p>)}
            <p className="u-spread u-total"><span>{t("Total", "Jumlah")}</span><span>{rm(scannedTotal)}</span></p>
          </div>
        )}
        {c.stage === "scan" && <button className="u-main" disabled={!allScanned} onClick={charge}>{c.paid === "cash" ? t("Take cash payment", "Terima bayaran tunai") : t("Charge e-wallet", "Caj e-dompet")}</button>}
        {c.stage === "change" && (
          <>
            <p className="u-c">{t("Customer gave", "Pelanggan beri")} <b>{rm(c.given)}</b> · {t("Total", "Jumlah")} <b>{rm(total)}</b> · {t("Change in tray", "Baki dalam dulang")}: <b className="u-mint">{rm(trayTotal)}</b></p>
            <div className="u-g4">
              {[...coins].map((v) => <button key={v} className="u-chip" onClick={() => { s.tray.push(v); bump(); }}>{v < 100 ? `${v}sen` : `RM${v / 100}`}</button>)}
              <button className="u-chip red" onClick={() => { s.tray = []; bump(); }}>{t("Clear", "Kosongkan")}</button>
            </div>
            <button className="u-main" onClick={giveChange}>{t("Give change", "Beri baki")}</button>
          </>
        )}
        {c.stage === "pay" && <button className="u-main" onClick={done}>{t("Next customer", "Pelanggan seterusnya")}</button>}
      </div>
    </div>
  );
}
