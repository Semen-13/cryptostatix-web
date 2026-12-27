import { getStore } from "@netlify/blobs";

const COINS = [
  "BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT",
  "XRPUSDT", "ADAUSDT", "DOGEUSDT", "AVAXUSDT",
];

const OKX_SPOT_IDS = {
  BTCUSDT: "BTC-USDT",
  ETHUSDT: "ETH-USDT",
  SOLUSDT: "SOL-USDT",
  BNBUSDT: "BNB-USDT",
  XRPUSDT: "XRP-USDT",
  ADAUSDT: "ADA-USDT",
  DOGEUSDT: "DOGE-USDT",
  AVAXUSDT: "AVAX-USDT",
};

const OKX_SWAP_IDS = {
  BTCUSDT: "BTC-USDT-SWAP",
  ETHUSDT: "ETH-USDT-SWAP",
  SOLUSDT: "SOL-USDT-SWAP",
  BNBUSDT: "BNB-USDT-SWAP",
  XRPUSDT: "XRP-USDT-SWAP",
  ADAUSDT: "ADA-USDT-SWAP",
  DOGEUSDT: "DOGE-USDT-SWAP",
  AVAXUSDT: "AVAX-USDT-SWAP",
};

const OKX_CCY = {
  BTCUSDT: "BTC",
  ETHUSDT: "ETH",
  SOLUSDT: "SOL",
  BNBUSDT: "BNB",
  XRPUSDT: "XRP",
  ADAUSDT: "ADA",
  DOGEUSDT: "DOGE",
  AVAXUSDT: "AVAX",
};

const FALLBACK_EVENTS = [
  {
    title: {
      RUS: "США: первичные заявки на пособия (Jobless Claims)",
      ENG: "US: Initial Jobless Claims",
      UKR: "США: первинні заявки на допомогу (Jobless Claims)",
    },
    time: {
      RUS: "13:30 UTC • Высокая важность",
      ENG: "13:30 UTC • High impact",
      UKR: "13:30 UTC • Висока важливість",
    },
  },
  {
    title: {
      RUS: "Экспирация опционов BTC / ETH (Deribit & OKX)",
      ENG: "BTC / ETH Options Expiry (Deribit & OKX)",
      UKR: "Експірація опціонів BTC / ETH (Deribit & OKX)",
    },
    time: {
      RUS: "08:00 UTC • Средняя важность",
      ENG: "08:00 UTC • Medium impact",
      UKR: "08:00 UTC • Середня важливість",
    },
  },
  {
    title: {
      RUS: "Публикация отчёта ФРС по ликвидности",
      ENG: "Fed Liquidity Report Release",
      UKR: "Публікація звіту ФРС щодо ліквідності",
    },
    time: {
      RUS: "21:30 UTC • Мониторинг",
      ENG: "21:30 UTC • Watch",
      UKR: "21:30 UTC • Моніторинг",
    },
  },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

function formatDeltaPct(curr, prev, decimals = 1) {
  if (!Number.isFinite(curr) || !Number.isFinite(prev) || prev === 0) return "0.0%";
  const pct = ((curr - prev) / Math.abs(prev)) * 100;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(decimals)}%`;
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

async function fetchJson(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": "Mozilla/5.0", accept: "application/json" },
      });
      const text = await res.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }

      const okxCode = json?.code;
      const rateLimited = res.status === 429 || okxCode === "50011";
      if (rateLimited && attempt < retries) {
        await sleep(700 * (attempt + 1));
        continue;
      }

      if (!res.ok) throw new Error(`${url} -> ${res.status}`);
      if (okxCode !== undefined && okxCode !== "0") {
        throw new Error(`${url} -> OKX code ${okxCode}`);
      }
      return json;
    } catch (err) {
      if (attempt < retries) {
        await sleep(700 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }
}

async function collectCoin(symbol, updatedAt, prevSnapshot) {
  const spotId = OKX_SPOT_IDS[symbol];
  const swapId = OKX_SWAP_IDS[symbol];
  const ccy = OKX_CCY[symbol];

  const tickerJson = await fetchJson(`https://www.okx.com/api/v5/market/ticker?instId=${spotId}`);
  const ticker = tickerJson?.data?.[0];
  const price = Number(ticker?.last);
  const open24h = Number(ticker?.open24h);
  const high = Number(ticker?.high24h);
  const low = Number(ticker?.low24h);

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error(`Invalid OKX spot price for ${symbol}`);
  }

  const safeLow = Number.isFinite(low) && low > 0 ? low : price;
  const safeHigh = Number.isFinite(high) && high > 0 ? high : price;
  const change = Number.isFinite(open24h) && open24h > 0
    ? Number((((price - open24h) / open24h) * 100).toFixed(2))
    : 0;

  await sleep(250);

  let closes = [];
  try {
    const candlesJson = await fetchJson(
      `https://www.okx.com/api/v5/market/candles?instId=${swapId}&bar=1H&limit=48`
    );
    const rows = Array.isArray(candlesJson?.data) ? [...candlesJson.data].reverse() : [];
    closes = rows.map((r) => Number(r?.[4])).filter((n) => Number.isFinite(n) && n > 0);
  } catch {}

  await sleep(250);

  let funding = 0;
  try {
    const fundingJson = await fetchJson(
      `https://www.okx.com/api/v5/public/funding-rate?instId=${swapId}`
    );
    const rate = Number(fundingJson?.data?.[0]?.fundingRate);
    if (Number.isFinite(rate)) {
      funding = Number((rate * 100).toFixed(3));
    }
  } catch {}

  await sleep(250);

  let oiUsdNum = 0;
  try {
    const oiJson = await fetchJson(
      `https://www.okx.com/api/v5/public/open-interest?instType=SWAP&instId=${swapId}`
    );
    const row = oiJson?.data?.[0];
    const directUsd = Number(row?.oiUsd);
    const oiCcy = Number(row?.oiCcy);
    if (Number.isFinite(directUsd) && directUsd > 0) {
      oiUsdNum = directUsd;
    } else if (Number.isFinite(oiCcy) && oiCcy > 0) {
      oiUsdNum = oiCcy * price;
    }
  } catch {}

  await sleep(250);

  let lsRatio = null;
  try {
    const lsJson = await fetchJson(
      `https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio?ccy=${ccy}&period=1H`
    );
    const latest = Array.isArray(lsJson?.data) ? lsJson.data[0] : null;
    const ratio = Array.isArray(latest) ? Number(latest[1]) : Number(latest?.ratio);
    if (Number.isFinite(ratio) && ratio > 0) {
      lsRatio = ratio;
    }
  } catch {}

  const rsi = closes.length >= 15
    ? calcRsi(closes, 14)
    : (Number.isFinite(Number(prevSnapshot?.rsi)) ? Number(prevSnapshot.rsi) : 50);

  const prevRsi = Number(prevSnapshot?.rsi);
  const rsiDelta = Number.isFinite(prevRsi) ? (rsi - prevRsi).toFixed(1) : "0.0";

  const prevFunding = Number(prevSnapshot?.funding);
  const fundingDelta = Number.isFinite(prevFunding)
    ? `${(funding - prevFunding) >= 0 ? "+" : ""}${(funding - prevFunding).toFixed(3)}%`
    : "0.000%";

  const prevOiUsd = Number(prevSnapshot?._oiUsdRaw);
  const oiFormatted = oiUsdNum > 0 ? formatOiUsd(oiUsdNum) : (prevSnapshot?.oi || "—");
  const oiDelta = oiUsdNum > 0 && Number.isFinite(prevOiUsd) && prevOiUsd > 0
    ? formatDeltaPct(oiUsdNum, prevOiUsd, 1)
    : (prevSnapshot?.oiDelta || "0.0%");

  const prevLs = Number(prevSnapshot?._lsRaw);
  const lsFormatted = lsRatio !== null ? lsRatio.toFixed(2) : (prevSnapshot?.ls || "—");
  const lsDelta = lsRatio !== null && Number.isFinite(prevLs) && prevLs > 0
    ? formatDeltaPct(lsRatio, prevLs, 1)
    : (prevSnapshot?.lsDelta || "—");

  const pivot = (safeHigh + safeLow + price) / 3;

  return {
    source: "okx",
    updatedAt,
    price,
    change,
    low: safeLow,
    high: safeHigh,
    rsi,
    rsiDelta,
    funding,
    fundingDelta,
    oi: oiFormatted,
    oiDelta,
    ls: lsFormatted,
    lsDelta,
    _oiUsdRaw: oiUsdNum > 0 ? oiUsdNum : prevOiUsd || null,
    _lsRaw: lsRatio !== null ? lsRatio : (Number.isFinite(prevLs) ? prevLs : null),
    verdict: buildVerdict({ change, rsi, funding, price, pivot }),
    spark: closes.length >= 2 ? closes.slice(-12) : (prevSnapshot?.spark || [safeLow, price, safeHigh]),
  };
}

export async function runSummaryCollection() {
  const store = getStore("coin-summaries");
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const updatedAt = now.toISOString();

  let fgValue = 50, fgPrev = 50, fgClassification = "Neutral";
  try {
    const fngJson = await fetchJson("https://api.alternative.me/fng/?limit=2", 1);
    if (Array.isArray(fngJson?.data) && fngJson.data.length >= 1) {
      fgValue = Number(fngJson.data[0].value) || fgValue;
      fgPrev = fngJson.data[1] ? Number(fngJson.data[1].value) : fgValue;
      fgClassification = fngJson.data[0].value_classification || fgClassification;
    }
  } catch {}

  const prevMarket = await store.get("market:latest", { type: "json" });
  const prevEvents = Array.isArray(prevMarket?.events) ? prevMarket.events.filter(Boolean) : [];
  const events = prevEvents.length > 0 ? prevEvents.slice(0, 3) : FALLBACK_EVENTS;

  const marketContext = {
    updatedAt,
    fg: fgValue,
    fgPrev,
    fgStatus: mapFgStatus(fgClassification, fgValue),
    dom: prevMarket?.dom || "—",
    domDelta: prevMarket?.domDelta || { RUS: "Обновляется", ENG: "Updating", UKR: "Оновлюється" },
    domDir: prevMarket?.domDir || "warn",
    whale: prevMarket?.whale || { RUS: "Нейтрально", ENG: "Neutral", UKR: "Нейтрально" },
    whaleSub: prevMarket?.whaleSub || { RUS: "Баланс сделок", ENG: "Trade balance", UKR: "Баланс угод" },
    whaleDir: prevMarket?.whaleDir || "warn",
    event: prevMarket?.event || { RUS: "Календарь", ENG: "Calendar", UKR: "Календар" },
    eventTime: prevMarket?.eventTime || { RUS: "См. вкладку", ENG: "See tab", UKR: "Див. вкладку" },
    events,
  };

  await store.setJSON(`market:${today}`, marketContext);
  await store.setJSON("market:latest", marketContext);

  const collectedCoins = [];
  for (const symbol of COINS) {
    const prevSnapshot = await store.get(`coin:${symbol}:latest`, { type: "json" });
    try {
      const snapshot = await collectCoin(symbol, updatedAt, prevSnapshot);
      await store.setJSON(`coin:${symbol}:${today}`, snapshot);
      await store.setJSON(`coin:${symbol}:latest`, snapshot);
      collectedCoins.push(symbol);
    } catch {
      if (prevSnapshot) {
        await store.setJSON(`coin:${symbol}:${today}`, { ...prevSnapshot, updatedAt, stale: true });
        collectedCoins.push(symbol);
      }
    }
    await sleep(400);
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