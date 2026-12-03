// netlify/functions/derivatives.js

const cache = new Map();
const CACHE_TTL = 15 * 1000; // 15 секунд

const DEFAULT_SYMBOLS = [
  'BTCUSDT',
  'ETHUSDT',
  'SOLUSDT',
  'BNBUSDT',
  'XRPUSDT',
  'DOGEUSDT',
  'ADAUSDT',
  'AVAXUSDT',
  'LINKUSDT',
  'TONUSDT'
];

const FAPI_BASE = 'https://fapi.binance.com';

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'Accept': 'application/json' }
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} при запросе ${url}`);
  }
  return res.json();
}

async function fetchLongShortRatio(symbol) {
  try {
    const data = await fetchJson(
      `${FAPI_BASE}/futures/data/globalLongShortAccountRatio?symbol=${symbol}&period=1h&limit=1`
    );
    const item = Array.isArray(data) && data.length > 0 ? data[0] : null;
    if (!item) {
      return { longRatio: 50, shortRatio: 50, ratio: 1 };
    }
    const longRatio = parseFloat(item.longAccount || 0.5) * 100;
    const shortRatio = parseFloat(item.shortAccount || 0.5) * 100;
    const ratio = parseFloat(item.longShortRatio || 1);
    return {
      longRatio: Number(longRatio.toFixed(2)),
      shortRatio: Number(shortRatio.toFixed(2)),
      ratio: Number(ratio.toFixed(3))
    };
  } catch {
    return { longRatio: 50, shortRatio: 50, ratio: 1 };
  }
}

async function fetchOpenInterestUsd(symbol, markPrice) {
  try {
    const data = await fetchJson(`${FAPI_BASE}/fapi/v1/openInterest?symbol=${symbol}`);
    const contracts = parseFloat(data?.openInterest || 0);
    const oiUsd = contracts * markPrice;
    return {
      openInterestContracts: contracts,
      openInterestUsd: Number.isFinite(oiUsd) ? oiUsd : 0
    };
  } catch {
    return {
      openInterestContracts: 0,
      openInterestUsd: 0
    };
  }
}

export async function handler(event) {
  const requested = (event.queryStringParameters?.symbols || '')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^[A-Z0-9]{4,20}$/.test(s));

  const symbols = requested.length > 0 ? requested.slice(0, 20) : DEFAULT_SYMBOLS;
  const cacheKey = symbols.join(',');

  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=10'
      },
      body: JSON.stringify({
        source: 'cache',
        updatedAt: cached.updatedAt,
        summary: cached.summary,
        items: cached.items
      })
    };
  }

  try {
    const [premiumAll, tickersAll] = await Promise.all([
      fetchJson(`${FAPI_BASE}/fapi/v1/premiumIndex`),
      fetchJson(`${FAPI_BASE}/fapi/v1/ticker/24hr`)
    ]);

    const premiumMap = new Map();
    if (Array.isArray(premiumAll)) {
      for (const p of premiumAll) {
        if (p?.symbol) premiumMap.set(p.symbol, p);
      }
    }

    const tickerMap = new Map();
    if (Array.isArray(tickersAll)) {
      for (const t of tickersAll) {
        if (t?.symbol) tickerMap.set(t.symbol, t);
      }
    }

    const items = await Promise.all(
      symbols.map(async (symbol) => {
        const prem = premiumMap.get(symbol) || {};
        const tick = tickerMap.get(symbol) || {};

        const markPrice = parseFloat(prem.markPrice || tick.lastPrice || 0);
        const indexPrice = parseFloat(prem.indexPrice || markPrice || 0);
        const fundingRate = parseFloat(prem.lastFundingRate || 0); // например 0.0001 = 0.01%
        const fundingPercent = fundingRate * 100;
        // 3 начисления в сутки * 365 дней
        const annualizedFundingPercent = fundingPercent * 3 * 365;

        const priceChangePercent24h = parseFloat(tick.priceChangePercent || 0);
        const volume24hUsd = parseFloat(tick.quoteVolume || 0);

        const [oiData, lsData] = await Promise.all([
          fetchOpenInterestUsd(symbol, markPrice),
          fetchLongShortRatio(symbol)
        ]);

        const oiToVolRatio = volume24hUsd > 0 ? oiData.openInterestUsd / volume24hUsd : 0;
        const baseTicker = symbol.replace(/USDT$/, '');

        return {
          symbol,
          ticker: baseTicker,
          markPrice,
          indexPrice,
          priceChangePercent24h,
          fundingRate,
          fundingPercent,
          annualizedFundingPercent,
          nextFundingTime: Number(prem.nextFundingTime || 0),
          openInterestContracts: oiData.openInterestContracts,
          openInterestUsd: oiData.openInterestUsd,
          volume24hUsd,
          oiToVolRatio,
          longRatio: lsData.longRatio,
          shortRatio: lsData.shortRatio,
          longShortRatio: lsData.ratio,
          coinglassUrl: `https://www.coinglass.com/currencies/${baseTicker}`,
          binanceUrl: `https://www.binance.com/en/futures/${symbol}`
        };
      })
    );

    const totalOpenInterestUsd = items.reduce((acc, item) => acc + (item.openInterestUsd || 0), 0);
    const totalVolume24hUsd = items.reduce((acc, item) => acc + (item.volume24hUsd || 0), 0);
    const avgFundingPercent =
      items.length > 0
        ? items.reduce((acc, item) => acc + (item.fundingPercent || 0), 0) / items.length
        : 0;
    const avgLongRatio =
      items.length > 0
        ? items.reduce((acc, item) => acc + (item.longRatio || 50), 0) / items.length
        : 50;

    const summary = {
      count: items.length,
      totalOpenInterestUsd,
      totalVolume24hUsd,
      avgFundingPercent,
      avgLongRatio,
      avgShortRatio: Number((100 - avgLongRatio).toFixed(2))
    };

    const updatedAt = new Date().toISOString();
    cache.set(cacheKey, {
      timestamp: Date.now(),
      updatedAt,
      summary,
      items
    });

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=10'
      },
      body: JSON.stringify({
        source: 'api',
        updatedAt,
        summary,
        items
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'Ошибка получения деривативных данных',
        details: error.message
      })
    };
  }
}