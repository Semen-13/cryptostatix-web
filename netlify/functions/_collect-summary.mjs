import { getStore } from "@netlify/blobs";

const COINS = [
  "BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT",
  "XRPUSDT", "ADAUSDT", "DOGEUSDT", "AVAXUSDT",
];

const COINGECKO_IDS = {
  BTCUSDT: "bitcoin",
  ETHUSDT: "ethereum",
  SOLUSDT: "solana",
  BNBUSDT: "binancecoin",
  XRPUSDT: "ripple",
  ADAUSDT: "cardano",
  DOGEUSDT: "dogecoin",
  AVAXUSDT: "avalanche-2",
};

const OKX_INST_IDS = {
  BTCUSDT: "BTC-USDT-SWAP",
  ETHUSDT: "ETH-USDT-SWAP",
  SOLUSDT: "SOL-USDT-SWAP",
  BNBUSDT: "BNB-USDT-SWAP",
  XRPUSDT: "XRP-USDT-SWAP",
  ADAUSDT: "ADA-USDT-SWAP",
  DOGEUSDT: "DOGE-USDT-SWAP",
  AVAXUSDT: "AVAX-USDT-SWAP",
};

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

async function fetchDerivativesMetrics(symbol, price) {
  const instId = OKX_INST_IDS[symbol];
  if (!instId || !Number.isFinite(price) || price <= 0) {
    return { oi: null, ls: null };
  }

  let oiUsd = null;
  let lsRatio = null;

  try {
    const oiJson = await fetchJson(
      `https://www.okx.com/api/v5/public/open-interest?instType=SWAP&instId=${instId}`
    );
    const row = oiJson?.data?.[0];
    const oiCcy = Number(row?.oiCcy);
    if (Number.isFinite(oiCcy) && oiCcy > 0) {
      oiUsd = oiCcy * price;
    }
  } catch {}

  try {
    const lsJson = await fetchJson(
      `https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio?instId=${instId}&period=1H`
    );
    const latest = Array.isArray(lsJson?.data) ? lsJson.data[0] : null;
    const ratio = Array.isArray(latest) ? Number(latest[1]) : Number(latest?.ratio);
    if (Number.isFinite(ratio) && ratio > 0) {
      lsRatio = ratio;
    }
  } catch {}

  return {
    oi: oiUsd ? formatOiUsd(oiUsd) : null,
    ls: lsRatio ? lsRatio.toFixed(2) : null,
  };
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

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { "user-agent": "Mozilla/5.0", accept: "application/json" },
  });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

async function fetchCoinGeckoBatch() {
  try {
    const ids = Object.values(COINGECKO_IDS).join(",");
    const rows = await fetchJson(
      `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&sparkline=true&price_change_percentage=24h`
    );
    const byId = {};
    for (const row of Array.isArray(rows) ? rows : []) {
      byId[row.id] = row;
    }
    return byId;
  } catch {
    return {};
  }
}

async function collectCoin(symbol, updatedAt, cgById) {
  try {
    const [ticker, klines, fundingArr, oiObj] = await Promise.all([
      fetchJson(`https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`),
      fetchJson(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=1h&limit=48`),
      fetchJson(`https://fapi.binance.com/fapi/v1/fundingRate?symbol=${symbol}&limit=1`).catch(() => []),
      fetchJson(`https://fapi.binance.com/fapi/v1/openInterest?symbol=${symbol}`).catch(() => ({})),
    ]);

    const closes = Array.isArray(klines) ? klines.map((k) => Number(k[4])).filter(Number.isFinite) : [];
    const price = Number(ticker.lastPrice);
    const low = Number(ticker.lowPrice);
    const high = Number(ticker.highPrice);
    if (!Number.isFinite(price) || !Number.isFinite(low) || !Number.isFinite(high)) {
      throw new Error("Invalid Binance prices");
    }

    const change = Number.isFinite(Number(ticker.priceChangePercent))
      ? Number(Number(ticker.priceChangePercent).toFixed(2))
      : 0;
    const rsi = calcRsi(closes, 14);
    const funding = fundingArr?.[0] && Number.isFinite(Number(fundingArr[0].fundingRate))
      ? Number((Number(fundingArr[0].fundingRate) * 100).toFixed(3))
      : 0;
    const oiUsd = oiObj?.openInterest && Number.isFinite(Number(oiObj.openInterest))
      ? Number(oiObj.openInterest) * price
      : 0;
    const pivot = (high + low + price) / 3;

    const okxDeriv = await fetchDerivativesMetrics(symbol, price);
    const oiFormatted = oiUsd > 0 ? formatOiUsd(oiUsd) : (okxDeriv.oi || "—");

    return {
      updatedAt, price, change, low, high, rsi, rsiDelta: "0.0",
      funding, fundingDelta: "0.000%",
      oi: oiFormatted, oiDelta: "0.0%",
      ls: okxDeriv.ls || "—", lsDelta: "—",
      verdict: buildVerdict({ change, rsi, funding, price, pivot }),
      spark: closes.length >= 2 ? closes.slice(-12) : [low, price, high],
    };
  } catch {
    const row = cgById[COINGECKO_IDS[symbol]];
    const price = Number(row?.current_price);
    const low = Number(row?.low_24h);
    const high = Number(row?.high_24h);
    if (!Number.isFinite(price)) throw new Error(`No data for ${symbol}`);

    const safeLow = Number.isFinite(low) ? low : price;
    const safeHigh = Number.isFinite(high) ? high : price;
    const change = Number.isFinite(Number(row?.price_change_percentage_24h))
      ? Number(Number(row.price_change_percentage_24h).toFixed(2))
      : 0;
    const sparkRaw = Array.isArray(row?.sparkline_in_7d?.price)
      ? row.sparkline_in_7d.price.map(Number).filter(Number.isFinite).slice(-24)
      : [];
    const rsi = calcRsi(sparkRaw, 14);
    const pivot = (safeHigh + safeLow + price) / 3;
    const deriv = await fetchDerivativesMetrics(symbol, price);

    return {
      updatedAt, price, change, low: safeLow, high: safeHigh, rsi, rsiDelta: "0.0",
      funding: 0, fundingDelta: "0.000%",
      oi: deriv.oi || "—", oiDelta: "0.0%",
      ls: deriv.ls || "—", lsDelta: "—",
      verdict: buildVerdict({ change, rsi, funding: 0, price, pivot }),
      spark: sparkRaw.length >= 2 ? sparkRaw.slice(-12) : [safeLow, price, safeHigh],
    };
  }
}

export async function runSummaryCollection() {
  const store = getStore("coin-summaries");
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const updatedAt = now.toISOString();

  let fgValue = 50, fgPrev = 50, fgClassification = "Neutral";
  try {
    const fngJson = await fetchJson("https://api.alternative.me/fng/?limit=2");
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

  const cgById = await fetchCoinGeckoBatch();
  const collectedCoins = [];
  for (const symbol of COINS) {
    try {
      const snapshot = await collectCoin(symbol, updatedAt, cgById);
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