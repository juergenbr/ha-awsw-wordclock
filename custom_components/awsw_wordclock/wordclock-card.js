/*
 * wordclock-card — native Lovelace card for the AWSW WordClock 16x16.
 *
 * Reads HA rest sensors (polled server-side, so no CORS / mixed-content
 * issues) and renders the 16x16 letter matrix live in the dashboard.
 *
 * Required sensors (see wordclock_sensors.yaml):
 *   sensor.wordclock_status        state = full :2023/status string
 *   sensor.wordclock_ewN_color     state = "ewN: R=.. G=.. B=.."  (N=1..12)
 *
 * Card config:
 *   type: custom:wordclock-card
 *   status_sensor: sensor.wordclock_status   # optional, this is the default
 *   refresh: 5                               # re-render seconds, default 5
 *   title: WordClock                         # optional
 */

// Exact German 16x16 front plate layout (extracted from the clock's own web UI)
const LAYOUT = [
  "ALARMGEBURTSTAGW",
  "MÜLLAUTOFEIERTAG",
  "AFORMEL1DOWNLOAD",
  "WLANUPDATERAUSES",
  "BRINGENISTGELBER",
  "SACKZEITZWANZIGF",
  "HALBGURLAUBGENAU",
  "ZEHNWERKSTATTZUM",
  "FÜNFRISEURZOCKEN",
  "WORDCLOCKVIERTEL",
  "VORNEUSTARTERMIN",
  "NACHLHALBVSIEBEN",
  "SECHSNEUNZEHNELF",
  "EINSDREIVIERZWEI",
  "ACHTZWÖLFÜNFUUHR",
  "S+1234OKMINUTENW",
];

// German extra words, index = ew number from /status
const EW_WORDS = {
  1: "ALARM",
  2: "GEBURTSTAG",
  3: "MÜLL RAUS BRINGEN",
  4: "AUTO",
  5: "FEIERTAG",
  6: "FORMEL1",
  7: "GELBER SACK",
  8: "URLAUB",
  9: "WERKSTATT",
  10: "ZEIT ZUM ZOCKEN",
  11: "FRISEUR",
  12: "TERMIN",
};

const HOURS = [
  "ZWÖLF",
  "EINS",
  "ZWEI",
  "DREI",
  "VIER",
  "FÜNF",
  "SECHS",
  "SIEBEN",
  "ACHT",
  "NEUN",
  "ZEHN",
  "ELF",
];

function cellsOf(word, rowHint) {
  const cells = [];
  for (let r = 0; r < 16; r++) {
    if (rowHint !== undefined && r !== rowHint) continue;
    let c = LAYOUT[r].indexOf(word);
    while (c !== -1) {
      for (let i = 0; i < word.length; i++) cells.push(r * 16 + c + i);
      c = LAYOUT[r].indexOf(word, c + 1);
    }
  }
  return cells;
}
const WORD_CELLS = {};
// Pin every word to the exact row the real clock lights.
// Minute-word strip = rows 5-8 (ZWANZIG/HALB/ZEHN/FÜNF), hour words = rows 11-14,
// ES/IST rows 3-4, VOR/NACH rows 10-11, VIERTEL row 9, MINUTEN/+1-4 row 15.
const MINUTE_ROW = { ZWANZIG: 5, HALB: 11, ZEHN: 7, FÜNF: 8, VIERTEL: 9 };
const HOUR_ROW = {
  ZWÖLF: 14,
  EINS: 13,
  ZWEI: 13,
  DREI: 13,
  VIER: 13,
  FÜNF: 14,
  SECHS: 12,
  SIEBEN: 11,
  ACHT: 14,
  NEUN: 12,
  ZEHN: 12,
  ELF: 12,
};
const FIXED_ROW = { ES: 3, IST: 4, VOR: 10, NACH: 11, UHR: 14, MINUTEN: 15 };
function wordCells(w, rowHint) {
  const key = rowHint !== undefined ? w + "@" + rowHint : w;
  if (!WORD_CELLS[key]) {
    let row = rowHint;
    if (row === undefined) {
      if (/^[+1-4]$/.test(w)) row = 15;
      else if (
        MINUTE_ROW[w] !== undefined ||
        HOUR_ROW[w] !== undefined ||
        FIXED_ROW[w] !== undefined
      )
        row = MINUTE_ROW[w] ?? HOUR_ROW[w] ?? FIXED_ROW[w];
    }
    WORD_CELLS[key] = w.includes(" ") ? w.split(" ").flatMap((x) => wordCells(x)) : cellsOf(w, row);
  }
  return WORD_CELLS[key];
}

// returns [{w, r}] — word + the exact plate row to light
function timeWords(date) {
  const h = date.getHours(),
    m = date.getMinutes();
  const hour = h % 12,
    next = (h + 1) % 12;
  const W = [
    { w: "ES", r: 3 },
    { w: "IST", r: 4 },
  ];
  const H = (x) => ({ w: HOURS[x], r: HOUR_ROW[HOURS[x]] });
  const M = (x) => ({ w: x, r: MINUTE_ROW[x] });
  const F = (x) => ({ w: x, r: FIXED_ROW[x] });
  const steps = {
    5: "FÜNF",
    10: "ZEHN",
    15: "VIERTEL",
    20: "ZWANZIG",
    25: "FÜNF",
    30: "HALB",
    35: "FÜNF",
    40: "ZWANZIG",
    45: "VIERTEL",
    50: "ZEHN",
    55: "FÜNF",
  };
  const five = (k) => steps[k - (k % 5)]; // nearest lower multiple of 5, always defined
  const digit = m % 5;
  const D = (d) => [{ w: "+", r: 15 }, { w: String(d), r: 15 }, F("MINUTEN")];
  if (m === 0) return [...W, F("UHR"), H(hour)];
  if (m <= 4) return [...W, ...D(m), H(hour)]; // 1-4: no NACH ("acht +3 minuten")
  if (m < 25)
    return digit
      ? [...W, M(five(m)), ...D(digit), F("NACH"), H(hour)]
      : [...W, M(five(m)), F("NACH"), H(hour)];
  if (m < 30)
    return m === 25
      ? [...W, M("FÜNF"), F("VOR"), M("HALB"), H(next)] // 25
      : [...W, M("FÜNF"), F("VOR"), M("HALB"), ...D(m - 25), H(next)]; // 26-29
  if (m === 30) return [...W, M("HALB"), H(next)];
  if (m < 35) return [...W, ...D(m - 30), F("NACH"), M("HALB"), H(next)]; // 31-34
  if (m === 35) return [...W, M("FÜNF"), F("NACH"), M("HALB"), H(next)];
  if (m < 40) return [...W, M("FÜNF"), F("NACH"), M("HALB"), ...D(m - 35), H(next)]; // 36-39
  // 40-59: word from the current hour mark (44 -> ZWANZIG VOR) + single minutes (44 -> +4)
  const w = five(m);
  return digit ? [...W, M(w), ...D(digit), F("VOR"), H(next)] : [...W, M(w), F("VOR"), H(next)];
}

class WordClockCard extends HTMLElement {
  setConfig(config) {
    this._statusSensor = config.status_sensor || "sensor.wordclock_status";
    this._refresh = (config.refresh || 5) * 1000;
    this._title = config.title || "WordClock";
    this._build();
  }
  set hass(hass) {
    this._hass = hass;
    this._render();
  }
  _build() {
    this.innerHTML = `
      <ha-card header="${this._title}">
        <div style="padding:12px;display:flex;flex-direction:column;align-items:center;gap:8px">
          <div class="wc-time" style="font-weight:700;font-size:20px"></div>
          <div class="wc-grid" style="display:grid;grid-template-columns:repeat(16,minmax(0,1fr));gap:1px;width:100%;min-width:0;max-width:470px;aspect-ratio:1/1;background:#1b1e25;border-radius:16px;padding:10px"></div>
          <div class="wc-err" style="color:var(--danger-color,#b42318);font-size:12px"></div>
        </div>
      </ha-card>`;
    const grid = this.querySelector(".wc-grid");
    this._grid = grid;
    this._cells = [];
    for (let i = 0; i < 256; i++) {
      const d = document.createElement("div");
      d.textContent = LAYOUT[(i / 16) | 0][i % 16];
      d.style.cssText =
        "display:flex;align-items:center;justify-content:center;aspect-ratio:1/1;overflow:hidden;font-weight:700;color:#4b515c;border-radius:2px";
      grid.appendChild(d);
      this._cells.push(d);
    }
    // Font size must follow the grid's real rendered width (the HA sidebar
    // narrows the dashboard column), not the viewport, so the 16x16 matrix
    // always fits its cells. vw units stay constant when the sidebar opens.
    this._fit = () => {
      const w = grid.clientWidth - 20; // 10px padding on each side
      const cell = (w - 15) / 16; // 15 gaps of 1px
      const fs = Math.max(6, Math.min(13, cell * 0.52));
      for (const c of this._cells) c.style.fontSize = fs + "px";
    };
    if (typeof ResizeObserver !== "undefined") {
      this._ro = new ResizeObserver(() => this._fit());
      this._ro.observe(grid);
    }
    this._fit();
    this._timer = setInterval(() => this._render(), this._refresh);
  }
  connectedCallback() {
    if (this._grid) this._fit();
  }
  _render() {
    if (!this._hass) return;
    if (this._grid && this._grid.clientWidth) this._fit();
    const st = this._hass.states[this._statusSensor];
    const errEl = this.querySelector(".wc-err");
    if (!st || st.state === "unavailable" || st.state === "unknown") {
      errEl.textContent = "WordClock nicht erreichbar (sensor.wordclock_status unavailable)";
      return;
    }
    errEl.textContent = "";
    const s = {};
    st.state
      .trim()
      .split(/\s+/)
      .forEach((kv) => {
        const [k, v] = kv.split("=");
        if (k) s[k] = v;
      });
    const timeColor = `rgb(${s["R-Time"] || 255},${s["G-Time"] || 128},${s["B-Time"] || 0})`;
    const back = `rgb(${s["R-Back"] || 0},${s["G-Back"] || 0},${s["B-Back"] || 0})`;
    const inten = Math.max(0, Math.min(100, parseInt(s["INTENSITY"] || "25", 10))) / 100;
    const lit = new Map();
    timeWords(new Date()).forEach(({ w, r }) =>
      wordCells(w, r).forEach((c) => lit.set(c, timeColor))
    );
    for (let n = 1; n <= 12; n++) {
      if (s["ew" + n] === "1") {
        let col = timeColor;
        const es = this._hass.states["sensor.wordclock_ew" + n + "_color"];
        if (es) {
          const m = es.state.match(/R=(\d+)\s+G=(\d+)\s+B=(\d+)/);
          if (m) col = `rgb(${m[1]},${m[2]},${m[3]})`;
        }
        wordCells(EW_WORDS[n]).forEach((c) => lit.set(c, col));
      }
    }
    // grid background stays dark; Back color applies to UNLIT letters only
    for (let i = 0; i < 256; i++) {
      const el = this._cells[i];
      if (lit.has(i)) {
        el.style.color = lit.get(i);
        el.style.textShadow = `0 0 8px ${lit.get(i)}`;
        el.style.opacity = String(0.35 + 0.65 * inten);
      } else {
        el.style.color = back;
        el.style.textShadow = "none";
        el.style.opacity = "1";
      }
    }
    const now = new Date();
    this.querySelector(".wc-time").textContent =
      String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  }
  disconnectedCallback() {
    clearInterval(this._timer);
    if (this._ro) this._ro.disconnect();
  }
  getCardSize() {
    return 4;
  }
  static getStubConfig() {
    return { status_sensor: "sensor.wordclock_status", refresh: 5 };
  }
}

customElements.define("wordclock-card", WordClockCard);
console.info(
  "%c wordclock-card %c loaded (sensor mode)",
  "color: white; background: #2563eb",
  "color: #2563eb"
);
