import { getStore } from "@netlify/blobs";

const COINS = [
  "BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT",
  "XRPUSDT", "ADAUSDT", "DOGEUSDT", "AVAXUSDT",
];

function calcRsi(closes, period = 14) {
  if (!Array.isArray(closes) || closes.length <= period) return 50;
  let gains = 0, losses = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) gains += d; else losses -= d;
  }
  let avgGain = gains / period, avgLoss = losses / period;
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + (d > 0 ? d : 0)) / period;
    avgLoss = (avgLoss * (period - 1) + (d < 0 ? -d : 0)) / period;
  }
  if (avgLoss === 0) return 100;
  return Number((100 - 100 / (1 + avgGain / avgLoss)).toFixed(1));
}

function formatOiUsd(oiUsd) {
  if (!Number.isFinite(oiUsd) || oiUsd <= 0) return "—";
  return oiUsd >= 1e9 ? `$${(oiUsd / 1e9).toFixed(2)}B` : `$${(oiUsd / 1e6).toFixed(0)}M`;
}

function buildVerdict({ change, rsi, funding, price, pivot }) {
  const r = [], e = [], u = [];
  if (rsi >= 70) { r.push("RSI в перекупленности"); e.push("RSI overbought"); u.push("RSI у перекупленості"); }
  else if (rsi <= 30) { r.push("RSI в перепроданности"); e.push("RSI oversold"); u.push("RSI у перепроданості"); }
  else if (price >= pivot) { r.push("Цена выше Pivot"); e.push("Above Pivot"); u.push("Вище Pivot"); }
  else { r.push("Цена ниже Pivot"); e.push("Below Pivot"); u.push("Нижче Pivot"); }

  if (funding >= 0.03) { r.push("высокий funding"); e.push("high funding"); u.push("високий funding"); }
  else if (funding <= -0.02) { r.push("отрицательный funding"); e.push("negative funding"); u.push("негативний funding"); }
  else { r.push("фьючерсы в норме"); e.push("futures balanced"); u.push("ф'ючерси в нормі"); }

  if (change >= 3) { r.push("сильный рост"); e.push("strong move"); u.push("сильний рух"); }
  else if (change <= -3) { r.push("коррекция"); e.push("pullback"); u.push("корекція"); }

  return { RUS: r.join("; ") + ".", ENG: e.join("; ") + ".", UKR: u.join("; ") + "." };
}

function mapFgStatus(classification, value) {
  const raw = (classification || "").toLowerCase();
  if (raw.includes("extreme greed") || value >= 75) return { RUS: "Крайняя жадность", ENG: "Extreme Greed", UKR: "Крайня жадібність" };
  if (raw.includes("greed") || value >= 60) return { RUS: "Жадность", ENG: "Greed", UKR: "Жадібність" };
  if (raw.includes("extreme fear") || value <= 25) return { RUS: "Крайний страх", ENG: "Extreme Fear", UKR: "Крайній страх" };
  if (raw.includes("fear") || value <= 40) return { RUS: "Страх", ENG: "Fear", UKR: "Страх" };
  return { RUS: "Нейтрально", ENG: "Neutral", UKR: "Нейтрально" };
}

async function collectCoin(symbol, updatedAt) {
  const [tickerRes, klinesRes, fundingRes, oiRes] = await Promise.all([
    fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`),
    fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=1h&limit=48`),
    fetch(`https://fapi.binance.com/fapi/v1/fundingRate?symbol=${symbol}&limit=1`),
    fetch(`https://fapi.binance.com/fapi/v1/openInterest?symbol=${symbol}`),
  ]);
  const [ticker, klines, fundingArr, oiObj] = await Promise.all([
    tickerRes.json(), klinesRes.json(), fundingRes.json(), oiRes.json(),
  ]);
  const closes = Array.isArray(klines) ? klines.map((k) => Number(k[4])) : [];
  const price = Number(ticker.lastPrice);
  const low = Number(ticker.lowPrice);
  const high = Number(ticker.highPrice);
  const change = Number(Number(ticker.priceChangePercent).toFixed(2));
  const rsi = calcRsi(closes, 14);
  const funding = fundingArr?.[0] ? Number((Number(fundingArr[0].fundingRate) * 100).toFixed(3)) : 0;
  const oiUsd = oiObj?.openInterest ? Number(oiObj.openInterest) * price : 0;
  const pivot = (high + low + price) / 3;

  return {
    updatedAt, price, change, low, high, rsi, rsiDelta: "0.0",
    funding, fundingDelta: "0.000%", oi: formatOiUsd(oiUsd), oiDelta: "0.0%",
    ls: "—", lsDelta: "—",
    verdict: buildVerdict({ change, rsi, funding, price, pivot }),
    spark: closes.length >= 2 ? closes.slice(-12) : [low, price, high],
  };
}

export async function runSummaryCollection() {
  const store = getStore("coin-summaries");
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const updatedAt = now.toISOString();

  let fgValue = 50, fgPrev = 50, fgClassification = "Neutral";
  try {
    const fngJson = await (await fetch("https://api.alternative.me/fng/?limit=2")).json();
    if (Array.isArray(fngJson?.data) && fngJson.data.length >= 1) {
      fgValue = Number(fngJson.data[0].value) || fgValue;
      fgPrev = fngJson.data[1] ? Number(fngJson.data[1].value) : fgValue;
      fgClassification = fngJson.data[0].value_classification || fgClassification;
    }
  } catch {}

  const prevMarket = await store.get("market:latest", { type: "json" });
  const marketContext = {
    updatedAt, fg: fgValue, fgPrev, fgStatus: mapFgStatus(fgClassification, fgValue),
    dom: prevMarket?.dom || "—",
    domDelta: prevMarket?.domDelta || { RUS: "Обновляется", ENG: "Updating", UKR: "Оновлюється" },
    domDir: prevMarket?.domDir || "warn",
    whale: prevMarket?.whale || { RUS: "Нейтрально", ENG: "Neutral", UKR: "Нейтрально" },
    whaleSub: prevMarket?.whaleSub || { RUS: "Баланс сделок", ENG: "Trade balance", UKR: "Баланс угод" },
    whaleDir: prevMarket?.whaleDir || "warn",
    event: prevMarket?.event || { RUS: "Календарь", ENG: "Calendar", UKR: "Календар" },
    eventTime: prevMarket?.eventTime || { RUS: "См. вкладку", ENG: "See tab", UKR: "Див. вкладку" },
  };

  await store.setJSON(`market:${today}`, marketContext);
  await store.setJSON("market:latest", marketContext);

  const collectedCoins = [];
  for (const symbol of COINS) {
    try {
      const snapshot = await collectCoin(symbol, updatedAt);
      await store.setJSON(`coin:${symbol}:${today}`, snapshot);
      await store.setJSON(`coin:${symbol}:latest`, snapshot);
      collectedCoins.push(symbol);
    } catch {}
  }

  const prevMeta = (await store.get("meta:latest", { type: "json" })) || { dates: [], coins: COINS };
  const nextDates = Array.from(new Set([today, ...(prevMeta.dates || [])])).sort().reverse().slice(0, 30);
  await store.setJSON("meta:latest", {
    dates: nextDates,
    coins: Array.from(new Set([...COINS, ...(prevMeta.coins || [])])),
    updatedAt,
  });

  return { ok: true, date: today, updatedAt, coins: collectedCoins };
}