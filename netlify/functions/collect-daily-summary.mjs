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

function formatOiUsd(oiUsd) {
  if (!Number.isFinite(oiUsd) || oiUsd <= 0) return "—";
  if (oiUsd >= 1e9) return `$${(oiUsd / 1e9).toFixed(2)}B`;
  return `$${(oiUsd / 1e6).toFixed(0)}M`;
}

function buildVerdict({ change, rsi, funding, price, pivot }) {
  const rus = [];
  const eng = [];
  const ukr = [];

  if (rsi >= 70) {
    rus.push("RSI в зоне перекупленности (риск отката)");
    eng.push("RSI in overbought zone (pullback risk)");
    ukr.push("RSI у зоні перекупленості (ризик відкату)");
  } else if (rsi <= 30) {
    rus.push("RSI в зоне перепроданности (возможен отскок)");
    eng.push("RSI in oversold zone (bounce possible)");
    ukr.push("RSI у зоні перепроданості (можливий відскок)");
  } else if (price >= pivot) {
    rus.push("Цена выше Pivot, RSI в норме");
    eng.push("Price above Pivot, RSI healthy");
    ukr.push("Ціна вище Pivot, RSI у нормі");
  } else {
    rus.push("Цена ниже Pivot, давление продавцов");
    eng.push("Price below Pivot, seller pressure");
    ukr.push("Ціна нижче Pivot, тиск продавців");
  }

  if (funding >= 0.03) {
    rus.push("повышенный лонговый funding");
    eng.push("elevated long funding");
    ukr.push("підвищений лонговий funding");
  } else if (funding <= -0.02) {
    rus.push("сильный шортовый funding");
    eng.push("strong short funding");
    ukr.push("сильний шортовий funding");
  } else {
    rus.push("фьючерсы без перегрева");
    eng.push("futures balanced");
    ukr.push("ф'ючерси без перегріву");
  }

  if (change >= 3) {
    rus.push("сильный суточный импульс");
    eng.push("strong daily impulse");
    ukr.push("сильний добовий імпульс");
  } else if (change <= -3) {
    rus.push("заметная суточная коррекция");
    eng.push("notable daily pullback");
    ukr.push("помітна добова корекція");
  }

  return {
    RUS: rus.join("; ") + ".",
    ENG: eng.join("; ") + ".",
    UKR: ukr.join("; ") + ".",
  };
}

function mapFgStatus(classification, value) {
  const raw = (classification || "").toLowerCase();
  if (raw.includes("extreme greed") || value >= 75) {
    return { RUS: "Крайняя жадность", ENG: "Extreme Greed", UKR: "Крайня жадібність" };
  }
  if (raw.includes("greed") || value >= 60) {
    return { RUS: "Жадность", ENG: "Greed", UKR: "Жадібність" };
  }
  if (raw.includes("extreme fear") || value <= 25) {
    return { RUS: "Крайний страх", ENG: "Extreme Fear", UKR: "Крайній страх" };
  }
  if (raw.includes("fear") || value <= 40) {
    return { RUS: "Страх", ENG: "Fear", UKR: "Страх" };
  }
  return { RUS: "Нейтрально", ENG: "Neutral", UKR: "Нейтрально" };
}

async function collectCoin(symbol, updatedAt) {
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
  const change = Number(Number(ticker.priceChangePercent).toFixed(2));
  const rsi = calcRsi(closes, 14);
  const funding = fundingArr?.[0]
    ? Number((Number(fundingArr[0].fundingRate) * 100).toFixed(3))
    : 0;
  const oiUsd = oiObj?.openInterest ? Number(oiObj.openInterest) * price : 0;
  const pivot = (high + low + price) / 3;

  return {
    updatedAt,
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
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const updatedAt = now.toISOString();

  let fgValue = 50;
  let fgPrev = 50;
  let fgClassification = "Neutral";

  try {
    const fngRes = await fetch("https://api.alternative.me/fng/?limit=2");
    const fngJson = await fngRes.json();
    if (Array.isArray(fngJson?.data) && fngJson.data.length >= 1) {
      fgValue = Number(fngJson.data[0].value) || fgValue;
      fgPrev = fngJson.data[1] ? Number(fngJson.data[1].value) : fgValue;
      fgClassification = fngJson.data[0].value_classification || fgClassification;
    }
  } catch (err) {
    console.warn("Fear & Greed fetch error:", err);
  }

  const prevMarket = await store.get("market:latest", { type: "json" });
  const marketContext = {
    updatedAt,
    fg: fgValue,
    fgPrev,
    fgStatus: mapFgStatus(fgClassification, fgValue),
    dom: prevMarket?.dom || "—",
    domDelta: prevMarket?.domDelta || {
      RUS: "Данные обновляются",
      ENG: "Updating",
      UKR: "Дані оновлюються",
    },
    domDir: prevMarket?.domDir || "warn",
    whale: prevMarket?.whale || {
      RUS: "Нейтрально",
      ENG: "Neutral",
      UKR: "Нейтрально",
    },
    whaleSub: prevMarket?.whaleSub || {
      RUS: "Баланс крупных сделок",
      ENG: "Large trade balance",
      UKR: "Баланс великих угод",
    },
    whaleDir: prevMarket?.whaleDir || "warn",
    event: prevMarket?.event || {
      RUS: "Календарь событий",
      ENG: "Events Calendar",
      UKR: "Календар подій",
    },
    eventTime: prevMarket?.eventTime || {
      RUS: "Смотрите раздел Календарь",
      ENG: "See Calendar tab",
      UKR: "Дивіться розділ Календар",
    },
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
    } catch (err) {
      console.error(`Failed to collect ${symbol}:`, err);
    }
  }

  const prevMeta = (await store.get("meta:latest", { type: "json" })) || {
    dates: [],
    coins: COINS,
  };

  const nextDates = Array.from(new Set([today, ...(prevMeta.dates || [])]))
    .sort()
    .reverse()
    .slice(0, 30);

  const nextMeta = {
    dates: nextDates,
    coins: Array.from(new Set([...COINS, ...(prevMeta.coins || [])])),
    updatedAt,
  };

  await store.setJSON("meta:latest", nextMeta);

  return new Response(
    JSON.stringify({
      ok: true,
      date: today,
      updatedAt,
      coins: collectedCoins,
    }),
    {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8" },
    }
  );
};

export const config = {
  schedule: "0 7 * * *",
};