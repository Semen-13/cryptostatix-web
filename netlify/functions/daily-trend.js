import { getStore } from '@netlify/blobs';
import axios from 'axios';
import { submitToGoogleIndex } from '../../src/utils/indexer.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const trendStoreName = 'trending-topics';
const marketDataMaxAgeMs = 2 * 60 * 60 * 1000;
const MIN_ARTICLE_TEXT_LENGTH = 2100;
const TARGET_ARTICLE_TEXT_LENGTH = 2500;
const MAX_ARTICLE_RETRIES = 3;
const TRANSLATION_ATTEMPTS = 5;
const RETRY_DELAYS_MS = [2000, 5000, 10000];
const OPENROUTER_TIMEOUT_MS = 60000;

function getRetryDelayMs(failedAttempt) {
  return RETRY_DELAYS_MS[Math.min(failedAttempt - 1, RETRY_DELAYS_MS.length - 1)];
}

function formatReadableUtcDate(isoString) {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  const formatted = date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    hour12: false
  });

  return `${formatted} UTC`;
}

function getVisibleTextLength(html = '') {
  return decodeHtmlEntities(
    String(html)
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  ).length;
}

function isArticleAcceptable(html, finishReason) {
  return finishReason !== 'length' && getVisibleTextLength(html) >= MIN_ARTICLE_TEXT_LENGTH;
}

export function normalizeOhlcCandles(rawCandles) {
  if (!Array.isArray(rawCandles)) {
    throw new Error('CoinGecko returned invalid OHLC candle data');
  }

  const candles = rawCandles.map((rawCandle, index) => {
    if (!Array.isArray(rawCandle) || rawCandle.length < 5) {
      throw new Error(`CoinGecko returned an incomplete OHLC candle at index ${index}`);
    }

    const [timestamp, open, high, low, close] = rawCandle.slice(0, 5).map(Number);
    if (
      ![timestamp, open, high, low, close].every(Number.isFinite)
      || timestamp <= 0
      || Math.min(open, high, low, close) <= 0
      || low > Math.min(open, close)
      || high < Math.max(open, close)
    ) {
      throw new Error(`CoinGecko returned invalid OHLC values at index ${index}`); }  return { timestamp, open, high, low, close }; }).sort((a, b) => a.timestamp - b.timestamp);  if (candles.length < 3) { throw new Error('CoinGecko returned too few candles to calculate price levels'); }  return candles; }  export function calculatePriceLevels(candles, currentPrice) { if (!Array.isArray(candles) \vert{}\vert{} candles.length < 3 \vert{}\vert{} !Number.isFinite(currentPrice)) { throw new Error('Valid candles and current price are required to calculate price levels'); }  const swingHighs = []; const swingLows = []; for (let index = 1; index < candles.length - 1; index++) { const previous = candles[index - 1]; const current = candles[index]; const next = candles[index + 1];  if (current.high >= previous.high && current.high > next.high) { swingHighs.push(current.high); } if (current.low <= previous.low && current.low < next.low) { swingLows.push(current.low); } }  const high24h = Math.max(...candles.map((candle) => candle.high)); const low24h = Math.min(...candles.map((candle) => candle.low)); const nearestLevels = (levels, isOnCorrectSide, sortDescending) => { const sorted = levels .filter((level) => isOnCorrectSide(level)) .sort((a, b) => sortDescending ? b - a : a - b);  return sorted.filter((level, index) => index === 0 \vert{}\vert{} Math.abs(level - sorted[index - 1]) / level > 0.001 ).slice(0, 3); };  return { high24h, low24h, support: nearestLevels([...swingLows, low24h], (level) => level < currentPrice, true), resistance: nearestLevels([...swingHighs, high24h], (level) => level > currentPrice, false) }; }  async function fetchMarketData(coinId) { const [priceResponse, ohlcResponse] = await Promise.all([ axios.get('https://api.coingecko.com/api/v3/simple/price', { params: { ids: coinId, vs_currencies: 'usd', include_24hr_vol: true, include_24hr_change: true, include_last_updated_at: true }, timeout: 15000 }), axios.get(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(coinId)}/ohlc`, {
      params: { vs_currency: 'usd', days: 1 },
      timeout: 15000
    })
  ]);

  const quote = priceResponse.data?.[coinId];
  if (
    quote?.usd == null
    || quote.usd_24h_change == null
    || quote.usd_24h_vol == null
  ) {
    throw new Error(`CoinGecko returned incomplete live market data for ${coinId}`);
  }

  const currentPriceUsd = Number(quote?.usd);
  const change24hPct = Number(quote?.usd_24h_change);
  const volume24hUsd = Number(quote?.usd_24h_vol);
  if (
    !Number.isFinite(currentPriceUsd) || currentPriceUsd <= 0
    || !Number.isFinite(change24hPct)
    || !Number.isFinite(volume24hUsd) || volume24hUsd < 0
  ) {
    throw new Error(`CoinGecko returned incomplete live market data for ${coinId}`);
  }

  const candles = normalizeOhlcCandles(ohlcResponse.data);
  const fetchedAt = Date.now();
  const lastCandle = candles[candles.length - 1];
  if (fetchedAt - lastCandle.timestamp > marketDataMaxAgeMs) {
    throw new Error(`CoinGecko OHLC data for ${coinId} is more than two hours old`);
  }

  const priceUpdatedAt = Number(quote.last_updated_at);
  if (
    Number.isFinite(priceUpdatedAt)
    && priceUpdatedAt > 0
    && fetchedAt - priceUpdatedAt * 1000 > marketDataMaxAgeMs
  ) {
    throw new Error(`CoinGecko price data for ${coinId} is more than two hours old`);
  }

  const fetchedAtIso = new Date(fetchedAt).toISOString();
  const priceUpdatedAtIso = Number.isFinite(priceUpdatedAt) && priceUpdatedAt > 0
    ? new Date(priceUpdatedAt * 1000).toISOString()
    : null;

  return {
    source: 'CoinGecko',
    fetchedAt: fetchedAtIso,
    fetchedAtReadable: formatReadableUtcDate(fetchedAtIso),
    priceUpdatedAt: priceUpdatedAtIso,
    priceUpdatedAtReadable: formatReadableUtcDate(priceUpdatedAtIso),
    currentPriceUsd,
    change24hPct,
    volume24hUsd,
    candles: candles.map((candle) => {
      const candleIso = new Date(candle.timestamp).toISOString();
      return {
        timestamp: formatReadableUtcDate(candleIso),
        openUsd: candle.open,
        highUsd: candle.high,
        lowUsd: candle.low,
        closeUsd: candle.close
      };
    }),
    levels: calculatePriceLevels(candles, currentPriceUsd)
  };
}

function getTrendStore(required = false) {
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_AUTH_TOKEN;
  const hasNetlifyContext = Boolean(
    process.env.NETLIFY_BLOBS_CONTEXT || globalThis.netlifyBlobsContext
  );

  if (siteID && token) {
    return getStore({ name: trendStoreName, siteID, token });
  }

  if (hasNetlifyContext) {
    return getStore(trendStoreName);
  }

  if (required) {
    throw new Error('NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN are required to save the topic to Netlify Blobs');
  }

  return null;
}

async function saveTopic(topic, store) {
  if (!store) {
    throw new Error('Netlify Blobs store is required to save the trending topic');
  }

  await store.setJSON('latest', topic);
  await store.setJSON(`history/${topic.date}`, topic);
  console.log('Тема дня сохранена в Netlify Blobs.');
}

async function saveNoTopicNotice(store, ticker = null, priceChange = null) {
  const currentDate = new Date().toISOString().split('T')[0];
  const topic = {
    status: 'unavailable',
    ticker,
    price_change: priceChange,
    date: currentDate,
    timestamp: new Date().toISOString(),
    translations: {
      en: {
        title: 'Topic of the Day Unavailable',
        meta_description: 'Today’s topic could not be prepared because reliable market data or the generation service was unavailable.',
        content: "<p>We couldn't prepare today's Topic of the Day because reliable market data or the generation service was unavailable. Please check back later.</p>"
      },
      ru: {
        title: 'Тема дня сегодня недоступна',
        meta_description: 'Не удалось подготовить тему дня: нет надёжных рыночных данных или сервис генерации временно недоступен.',
        content: '<p>Не удалось подготовить «Тему дня»: надёжные рыночные данные или сервис генерации временно недоступны. Попробуйте позже.</p>'
      },
      ua: {
        title: 'Тема дня сьогодні недоступна',
        meta_description: 'Не вдалося підготувати тему дня: немає надійних ринкових даних або сервіс генерації тимчасово недоступний.',
        content: '<p>Не вдалося підготувати «Тему дня»: надійні ринкові дані або сервіс генерації тимчасово недоступні. Спробуйте пізніше.</p>'
      }
    }
  };

  await saveTopic(topic, store);
  console.warn('Сохранено уведомление: сегодня темы дня не будет.');
  return topic;
}

async function readTopic(store = getTrendStore()) {
  if (store) {
    return await store.get('latest', { type: 'json' }) || null;
  }

  return null;
}

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function htmlToTelegramText(html = '') {
  return decodeHtmlEntities(
    String(html)
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n\n')
      .replace(/<li[^>]*>/gi, '• ')
      .replace(/<\/?(strong|b)>/gi, '<b>')
      .replace(/<\/?(em|i)>/gi, '<i>')
      .replace(/<(?!\/?(b|i|u|s|code|pre|a)\b)[^>]+>/gi, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  );
}

function truncateTelegramBody(text, maxLength) {
  if (text.length <= maxLength) {
    return text;
  }

  const sliced = text.slice(0, Math.max(0, maxLength - 3));
  const lastSpace = sliced.lastIndexOf(' ');
  const cleanCut = lastSpace > maxLength * 0.7 ? sliced.slice(0, lastSpace) : sliced;
  return `${cleanCut.trimEnd()}...`; }  function buildTopicTitles(ticker, priceChange, isPositive) { if (isPositive) { return { en: `Why ${ticker} is Trending: Metrics & Market Analysis`,
      ru: `Почему растет ${ticker}: Анализ метрик и рыночного тренда`, ua: `Чому зростає ${ticker}: Аналіз метрик та ринкового тренду`
    };
  }

  return {
    en: `${ticker} (${priceChange}) in Focus: Metrics & Price Action`,
    ru: `${ticker} (${priceChange}) в фокусе рынка: Анализ метрик и динамики`,
    ua: `${ticker} (${priceChange}) у фокусі ринку: Аналіз метрик та динаміки`
  };
}

async function sendEnglishTrendToTelegram(htmlContent, ticker, priceChange) {
  const token = process.env.TELEGRAM_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID || process.env.CHAT_ID;

  if (!token || !chatId) {
    console.warn('Не заданы TELEGRAM_TOKEN или TELEGRAM_CHAT_ID');
    return;
  }

  const cleanText = htmlToTelegramText(htmlContent);
  const footer = `\n\n🌐 <a href="https://cryptostatix.pp.ua">Read full trend analysis on CryptoStatix</a>`;
  const header = `🔥 <b>TRENDING TOPIC: #${ticker} (${priceChange})</b>\n\n`; const maxBodyLength = 4000 - header.length - footer.length;  const shortText = truncateTelegramBody(cleanText, maxBodyLength); const message = `${header}${shortText}${footer}`;

  try {
    const res = await axios.post(
      `https://api.telegram.org/bot${token}/sendMessage`, { chat_id: chatId, text: message, parse_mode: 'HTML', disable_web_page_preview: false }, { timeout: 10000 } );  if (res.data?.ok) { console.log(`Английский обзор тренда (${ticker}) отправлен в Telegram!`);
    } else {
      console.error('Ошибка Telegram:', res.data);
    }
  } catch (err) {
    console.error('Ошибка соединения с Telegram:', err.response?.data || err.message);
  }
}

async function translateTopicArticle(englishContent, targetLanguage, apiKey = process.env.OPENROUTER_API_KEY) {
  const systemPrompt = `You are a professional crypto translator. Translate the provided English topic article into professional ${targetLanguage}.