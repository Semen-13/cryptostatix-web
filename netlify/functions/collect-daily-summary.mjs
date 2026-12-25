import { getStore } from "@netlify/blobs";

const COINS = [
  "BTCUSDT",
  "ETHUSDT",
  "SOLUSDT",
  "BNBUSDT",
  "XRPUSDT",
  "ADAUSDT",
  "DOGEUSDT",
  "AVAXUSDT",
];

// Расчёт RSI(14) по массиву цен закрытия
function calcRsi(closes, period = 14) {
  if (!Array.isArray(closes) || closes.length <= period) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return Number((100 - 100 / (1 + rs)).toFixed(1));
}

// Форматирование Open Interest в $B / $M
function formatOiUsd(oiUsd) {
  if (!Number.isFinite(oiUsd) || oiUsd <= 0) return "—";
  if (oiUsd >= 1e9) return `$${(oiUsd / 1e9).toFixed(2)}B`;
  return `$${(oiUsd / 1e6).toFixed(0)}M`;
}

// Детерминированный вердикт без LLM
function buildVerdict({ change, rsi, funding, price, pivot }) {
  const parts = [];
  if (rsi >= 70) parts.push("RSI в зоне перекупленности (риск отката)");
  else if (rsi <= 30) parts.push("RSI в зоне перепроданности (возможен отскок)");
  else if (price >= pivot) parts.push("Цена держится выше Pivot, RSI в здоровой зоне");
  else parts.push("Цена ниже Pivot, локальное давление продавцов");

  if (funding >= 0.03) parts.push("повышенный лонговый funding");
  else if (funding <= -0.02) parts.push("сильный шортовый funding");
  else parts.push("фьючерсный рынок без перегрева");

  if (change >= 3) parts.push("сильный суточный импульс");
  else if (change <= -3) parts.push("заметная суточная коррекция");

  return parts.join("; ") + ".";
}

// Сбор данных по одной монете
async function collectCoin(symbol) {
  const [tickerRes, klinesRes, fundingRes, oiRes] = await Promise.all([
    fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`),
    fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=1h&limit=48`),
    fetch(`https://fapi.binance.com/fapi/v1/fundingRate?symbol=${symbol}&limit=1`),
    fetch(`https://fapi.binance.com/fapi/v1/openInterest?symbol=${symbol}`),
  ]);

  const ticker = await tickerRes.json();
  const klines = await klinesRes.json();
  const fundingArr = await fundingRes.json();
  const oiObj = await oiRes.json();

  const closes = Array.isArray(klines) ? klines.map((k) => Number(k[4])) : [];
  const spark = closes.slice(-12);
  const price = Number(ticker.lastPrice);
  const low = Number(ticker.lowPrice);
  const high = Number(ticker.highPrice);
  const change = Number(ticker.priceChangePercent);
  const rsi = calcRsi(closes, 14);
  const funding = fundingArr?.[0] ? Number((Number(fundingArr[0].fundingRate) * 100).toFixed(3)) : 0;
  const oiUsd = oiObj?.openInterest ? Number(oiObj.openInterest) * price : 0;
  const pivot = (high + low + price) / 3;

  return {
    price,
    change,
    low,
    high,
    rsi,
    rsiDelta: "0.0",
    funding,
    fundingDelta: "0.000%",
    oi: formatOiUsd(oiUsd),
    oiDelta: "0.0%",
    ls: "—",
    lsDelta: "—",
    verdict: buildVerdict({ change, rsi, funding, price, pivot }),
    spark: spark.length >= 2 ? spark : [low, price, high],
  };
}

export default async () => {
  const store = getStore("coin-summaries");
  const today = new Date().toISOString().slice(0, 10);

  // 1. Общий фон рынка (Fear & Greed)
  let marketContext = {
    fg: 50,
    fgPrev: 50,
    fgStatus: "Нейтрально",
    dom: "—",
    domDelta: "Данные обновляются",
    domDir: "warn",
    whale: "Нейтрально",
    whaleSub: "Баланс крупных сделок",
    whaleDir: "warn",
    event: "Календарь событий",
    eventTime: "Смотрите раздел Календарь",
  };

  try {
    const fngRes = await fetch("https://api.alternative.me/fng/?limit=2");
    const fngJson = await fngRes.json();
    if (Array.isArray(fngJson?.data) && fngJson.data.length >= 1) {
      const cur = Number(fngJson.data[0].value);
      const prev = fngJson.data[1] ? Number(fngJson.data[1].value) : cur;
      marketContext.fg = cur;
      marketContext.fgPrev = prev;
      marketContext.fgStatus = fngJson.data[0].value_classification || "Neutral";
    }
  } catch (err) {
    console.warn("Fear & Greed fetch error:", err);
  }

  await store.setJSON(`market:${today}`, marketContext);
  await store.setJSON("market:latest", marketContext);

  // 2. Сбор по 8 монетам
  for (const symbol of COINS) {
    try {
      const snapshot = await collectCoin(symbol);
      await store.setJSON(`${symbol}:${today}`, snapshot);
      await store.setJSON(`${symbol}:latest`, snapshot);
    } catch (err) {
      console.error(`Failed to collect ${symbol}:`, err);
    }
  }

  return new Response(JSON.stringify({ ok: true, date: today, coins: COINS.length }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
};

// Расписание: каждый день в 07:00 UTC
export const config = {
  schedule: "0 7 * * *",
};