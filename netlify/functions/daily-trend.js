import { getStore } from '@netlify/blobs';
import axios from 'axios';
import crypto from 'node:crypto';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const trendStoreName = 'trending-topics';
const marketDataMaxAgeMs = 2 * 60 * 60 * 1000;
const MIN_ARTICLE_TEXT_LENGTH = 1200;
const TARGET_ARTICLE_TEXT_LENGTH = 2000;
const MAX_ARTICLE_RETRIES = 3;
const TRANSLATION_ATTEMPTS = 5;
const RETRY_DELAYS_MS = [2000, 5000, 10000];
const OPENROUTER_TIMEOUT_MS = 35000;
const TOPIC_URL = 'https://cryptostatix.pp.ua/topic-day.html';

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

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function escapeHtmlAttr(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeTelegramHtml(str = '') {
  return decodeHtmlEntities(String(str))
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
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
      throw new Error(`CoinGecko returned invalid OHLC values at index ${index}`);
    }

    return { timestamp, open, high, low, close };
  }).sort((a, b) => a.timestamp - b.timestamp);

  if (candles.length < 3) {
    throw new Error('CoinGecko returned too few candles to calculate price levels');
  }

  return candles;
}

export function calculatePriceLevels(candles, currentPrice) {
  if (!Array.isArray(candles) || candles.length < 3 || !Number.isFinite(currentPrice)) {
    throw new Error('Valid candles and current price are required to calculate price levels');
  }

  const swingHighs = [];
  const swingLows = [];
  for (let index = 1; index < candles.length - 1; index++) {
    const previous = candles[index - 1];
    const current = candles[index];
    const next = candles[index + 1];

    if (current.high >= previous.high && current.high > next.high) {
      swingHighs.push(current.high);
    }
    if (current.low <= previous.low && current.low < next.low) {
      swingLows.push(current.low);
    }
  }

  const high24h = Math.max(...candles.map((candle) => candle.high));
  const low24h = Math.min(...candles.map((candle) => candle.low));
  const nearestLevels = (levels, isOnCorrectSide, sortDescending) => {
    const sorted = levels
      .filter((level) => isOnCorrectSide(level))
      .sort((a, b) => sortDescending ? b - a : a - b);

    return sorted.filter((level, index) =>
      index === 0 || Math.abs(level - sorted[index - 1]) / level > 0.001
    ).slice(0, 3);
  };

  return {
    high24h,
    low24h,
    support: nearestLevels([...swingLows, low24h], (level) => level < currentPrice, true),
    resistance: nearestLevels([...swingHighs, high24h], (level) => level > currentPrice, false)
  };
}

async function fetchMarketData(coinId) {
  const [priceResponse, ohlcResponse] = await Promise.all([
    axios.get('https://api.coingecko.com/api/v3/simple/price', {
      params: {
        ids: coinId,
        vs_currencies: 'usd',
        include_24hr_vol: true,
        include_24hr_change: true,
        include_last_updated_at: true
      },
      timeout: 15000
    }),
    axios.get(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(coinId)}/ohlc`, {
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

function buildCompactPromptMarketData(marketData) {
  return {
    source: marketData.source,
    fetchedAtReadable: marketData.fetchedAtReadable,
    priceUpdatedAtReadable: marketData.priceUpdatedAtReadable,
    currentPriceUsd: marketData.currentPriceUsd,
    change24hPct: marketData.change24hPct,
    volume24hUsd: marketData.volume24hUsd,
    levels: marketData.levels,
    recentCandles: Array.isArray(marketData.candles) ? marketData.candles.slice(-10) : []
  };
}

function getTrendStore(required = false) {
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_AUTH_TOKEN;

  if (siteID && token) {
    return getStore({ name: trendStoreName, siteID, token });
  }

  try {
    return getStore(trendStoreName);
  } catch (err) {
    if (required) {
      throw new Error(`Unable to initialize Netlify Blobs store "${trendStoreName}": ${err.message}`);
    }
    return null;
  }
}

async function saveTopic(topic, store) {
  const targetStore = store || getTrendStore(true);
  if (!targetStore) {
    throw new Error('Netlify Blobs store is required to save the trending topic');
  }

  await targetStore.setJSON('latest', topic);
  await targetStore.setJSON(`history/${topic.date}`, topic);
  console.log('Тема дня сохранена в Netlify Blobs.');
}

async function readTopic(store = getTrendStore(true)) {
  if (!store) {
    throw new Error('Netlify Blobs store is unavailable');
  }

  const raw = await store.get('latest', { type: 'text' });
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`Invalid JSON in Netlify Blobs "latest": ${err.message}`);
  }
}

function htmlToPlainLines(html = '') {
  return decodeHtmlEntities(
    String(html)
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{2,}/g, '\n')
      .trim()
  )
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function truncateAtWord(text, maxLen) {
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, Math.max(0, maxLen - 3));
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.trimEnd()}...`;
}

function buildTelegramTeaser(htmlContent, maxLines = 2) {
  const lines = htmlToPlainLines(htmlContent);
  const sentences = lines
    .join(' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);

  const picked = sentences.slice(0, maxLines);
  if (picked.length === 0 && lines.length > 0) {
    picked.push(lines[0]);
  }

  return picked
    .map((sentence) => `• ${escapeTelegramHtml(truncateAtWord(sentence, 90))}`)
    .join('\n');
}

function buildTopicTitles(ticker, priceChange, isPositive) {
  if (isPositive) {
    return {
      en: `Why ${ticker} is Trending: Metrics & Market Analysis`,
      ru: `Почему растет ${ticker}: Анализ метрик и рыночного тренда`,
      ua: `Чому зростає ${ticker}: Аналіз метрик та ринкового тренду`
    };
  }

  return {
    en: `${ticker} (${priceChange}) in Focus: Metrics & Price Action`,
    ru: `${ticker} (${priceChange}) в фокусе рынка: Анализ метрик и динамики`,
    ua: `${ticker} (${priceChange}) у фокусі ринку: Аналіз метрик та динаміки`
  };
}

async function sendEnglishTrendToTelegram(htmlContent, ticker, priceChange, articleUrl = TOPIC_URL) {
  const token = process.env.TELEGRAM_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID || process.env.CHAT_ID;

  if (!token || !chatId) {
    console.warn('Не заданы TELEGRAM_TOKEN или TELEGRAM_CHAT_ID');
    return;
  }

  const teaser = buildTelegramTeaser(htmlContent, 2);
  const safeTicker = escapeTelegramHtml(ticker);
  const safeChange = escapeTelegramHtml(priceChange);
  const safeUrl = escapeHtmlAttr(articleUrl);
  const message =
    `🔥 <b>#${safeTicker} (${safeChange})</b>\n` +
    `${teaser}\n` +
    `#Trending #Crypto #${safeTicker}\n` +
    `🌐 <a href="${safeUrl}">Read full trend analysis on CryptoStatix</a>`;

  // --- Формируем готовый текст и кнопку для X (лимит 280 символов) ---
  const cleanTicker = String(ticker || '').replace(/^[$#]+/, '').toUpperCase();
  const plainTeaser = teaser
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

  const xHeader = `🔥 $${cleanTicker} (${priceChange})\n`;
  const xArticleUrl = articleUrl.includes('?')
  ? `${articleUrl}&lang=en`
  : `${articleUrl}?lang=en`;
  const xFooter = `\n#Trending #Crypto $${cleanTicker}\n🌐 ${xArticleUrl}`;
  const xFooterCount = `\n#Trending #Crypto $${cleanTicker}\n🌐 https://t.co/12345678901234567`;
  const maxTeaserLen = Math.max(0, 280 - xHeader.length - xFooterCount.length);

  const shortTeaser = plainTeaser.length > maxTeaserLen
    ? plainTeaser.slice(0, Math.max(0, maxTeaserLen - 1)).trimEnd() + '…'
    : plainTeaser;

  const xIntentText = `${xHeader}${shortTeaser}${xFooter}`;
  const xPostUrl = `https://x.com/intent/post?text=${encodeURIComponent(xIntentText)}`;
  // ------------------------------------------------------------------

  try {
    const res = await axios.post(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
        disable_web_page_preview: true,
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: '🐦 Share on X',
                url: xPostUrl
              }
            ]
          ]
        }
      },
      { timeout: 10000 }
    );

    if (res.data?.ok) {
      console.log(`Тизер тренда (${ticker}) отправлен в Telegram с кнопкой для X!`);
    } else {
      console.error('Ошибка Telegram:', res.data);
    }
  } catch (err) {
    console.error('Ошибка соединения с Telegram:', err.response?.data || err.message);
  }
}

function percentEncode(str) {
  return encodeURIComponent(str).replace(/[!'()*]/g, (c) =>
    '%' + c.charCodeAt(0).toString(16).toUpperCase()
  );
}

function buildOAuthHeader(method, url, apiKey, apiSecret, accessToken, accessTokenSecret) {
  const oauth = {
    oauth_consumer_key: apiKey,
    oauth_nonce: crypto.randomBytes(16).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: accessToken,
    oauth_version: '1.0'
  };

  const paramString = Object.keys(oauth)
    .sort()
    .map((k) => `${percentEncode(k)}=${percentEncode(oauth[k])}`)
    .join('&');

  const signatureBase = `${method.toUpperCase()}&${percentEncode(url)}&${percentEncode(paramString)}`;
  const signingKey = `${percentEncode(apiSecret)}&${percentEncode(accessTokenSecret)}`;
  oauth.oauth_signature = crypto
    .createHmac('sha1', signingKey)
    .update(signatureBase)
    .digest('base64');

  const headerParts = Object.keys(oauth)
    .sort()
    .map((k) => `${percentEncode(k)}="${percentEncode(oauth[k])}"`)
    .join(', ');

  return `OAuth ${headerParts}`;
}

async function sendEnglishTrendToX(htmlContent, ticker, priceChange, articleUrl = TOPIC_URL) {
  const apiKey = process.env.X_API_KEY;
  const apiSecret = process.env.X_API_SECRET;
  const accessToken = process.env.X_ACCESS_TOKEN;
  const accessTokenSecret = process.env.X_ACCESS_TOKEN_SECRET;

  if (!apiKey || !apiSecret || !accessToken || !accessTokenSecret) {
    console.warn('Не заданы X API ключи — пропускаем публикацию в X');
    return;
  }

  const cleanTicker = String(ticker || '').replace(/^[$#]+/, '').toUpperCase();
  const teaser = buildTelegramTeaser(htmlContent, 2)
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

  const header = `🔥 $${cleanTicker} (${priceChange})\n`;
  const footer = `\n#Trending #Crypto $${cleanTicker}\n🌐 ${articleUrl}`;

  // X считает любой URL за 23 символа
  const urlPlaceholder = 'https://t.co/12345678901234567';
  const footerForCount = `\n#Trending #Crypto $${cleanTicker}\n🌐 ${urlPlaceholder}`;
  const maxTeaserLen = Math.max(0, 280 - header.length - footerForCount.length);

  let shortTeaser = teaser;
  if (shortTeaser.length > maxTeaserLen) {
    shortTeaser = shortTeaser.slice(0, Math.max(0, maxTeaserLen - 1)).trimEnd() + '…';
  }

  const text = `${header}${shortTeaser}${footer}`;
  const url = 'https://api.x.com/2/tweets';
  const authHeader = buildOAuthHeader('POST', url, apiKey, apiSecret, accessToken, accessTokenSecret);

  try {
    const res = await axios.post(
      url,
      { text },
      {
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    );
    console.log(`Тизер тренда (${ticker}) отправлен в X! id: ${res.data?.data?.id}`);
  } catch (err) {
    console.error('Ошибка отправки в X:', err.response?.data || err.message);
  }
}

async function translateTopicArticle(englishContent, targetLanguage, apiKey = process.env.OPENROUTER_API_KEY) {
  const systemPrompt = `You are a professional crypto translator. Translate the provided English topic article into professional ${targetLanguage}. Preserve every number, price, percentage, ticker, HTML tag, and market fact exactly; do not add, remove, or recalculate any. Output ONLY the translated HTML string. Do NOT include markdown code blocks, introductory phrases, analysis, or thinking process. Start directly with the HTML tags and ensure you complete the entire text without cutting it off.`;

  for (let attempt = 1; attempt <= TRANSLATION_ATTEMPTS; attempt++) {
    try {
      console.log(`Попытка перевода на ${targetLanguage} (${attempt}/${TRANSLATION_ATTEMPTS})...`);
      const response = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model: 'openrouter/free',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: englishContent }
          ],
          temperature: 0.2,
          max_tokens: 8000,
          reasoning: { effort: 'none' }
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'http://localhost:8888',
            'X-Title': 'CryptoStatix PRO'
          },
          timeout: OPENROUTER_TIMEOUT_MS
        }
      );

      const choice = response.data?.choices?.[0];
      const translatedContent = (choice?.message?.content || choice?.text || '')
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/```html/gi, '')
        .replace(/```/g, '')
        .trim();
      const endsWithHtmlTag = /<\/(p|ul|ol|li|div|h[3-6])>$/i.test(translatedContent);
      const hasModelArtifacts = /Analyze the Request|\*Sentence|\*Draft:/i.test(translatedContent);

      if (
        translatedContent.length >= 100
        && choice?.finish_reason !== 'length'
        && endsWithHtmlTag
        && !hasModelArtifacts
      ) {
        console.log(`Перевод на ${targetLanguage} готов.`);
        return translatedContent;
      }

      console.warn(`Повтор перевода (finish_reason: ${choice?.finish_reason || 'unknown'})...`);
    } catch (error) {
      console.warn(`Ошибка перевода на ${targetLanguage} (${attempt}/${TRANSLATION_ATTEMPTS}):`, error.response?.data || error.message);
    }

    if (attempt < TRANSLATION_ATTEMPTS) {
      const delay = getRetryDelayMs(attempt);
      console.log(`Повтор перевода на ${targetLanguage} через ${delay / 1000} сек.`);
      await sleep(delay);
    }
  }

  console.error(`Перевод на ${targetLanguage} недоступен после ${TRANSLATION_ATTEMPTS} попыток.`);
  return null;
}

export async function runGeneration(store = getTrendStore()) {
  try {
    console.log('🚀 Запуск автопилота: Топ тема дня...');

    const openRouterApiKey = process.env.OPENROUTER_API_KEY;
    if (!openRouterApiKey) {
      throw new Error('OPENROUTER_API_KEY is missing; keeping previous topic in Netlify Blobs.');
    }

    console.log('Шаг 1: Поиск трендового актива через CoinGecko...');

    let selectedCoin = { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' };

    try {
      const cgTrendingRes = await axios.get('https://api.coingecko.com/api/v3/search/trending', {
        timeout: 15000
      });
      const trendingCoins = cgTrendingRes.data.coins;

      if (trendingCoins && trendingCoins.length > 0) {
        const topCoin = trendingCoins[0].item;
        if (topCoin.id && topCoin.symbol) {
          selectedCoin = {
            id: topCoin.id,
            symbol: topCoin.symbol.toUpperCase(),
            name: topCoin.name || topCoin.symbol.toUpperCase()
          };
        }
      }
    } catch (cgError) {
      console.warn('Не удалось получить тренды с CoinGecko, используем резервный актив (BTC):', cgError.message);
    }

    const selectedTicker = selectedCoin.symbol;
    console.log(`🎯 Выбран актив дня: ${selectedCoin.name} (${selectedTicker})`);

    let marketData;
    try {
      marketData = await fetchMarketData(selectedCoin.id);
    } catch (marketDataError) {
      throw new Error(`Failed to fetch fresh market data for ${selectedTicker}; keeping previous topic: ${marketDataError.message}`);
    }

    const isPositive = marketData.change24hPct >= 0;
    const priceChange = `${isPositive ? '+' : ''}${marketData.change24hPct.toFixed(2)}%`;
    console.log(`Актуальная цена ${selectedTicker}: $${marketData.currentPriceUsd}; изменение за 24ч: ${priceChange}`);

    console.log(`Шаг 2: Генерация обзора ${selectedTicker} по актуальным рыночным данным...`);

    const snapshotTimeLabel = marketData.priceUpdatedAtReadable || marketData.fetchedAtReadable;
    const compactMarketData = buildCompactPromptMarketData(marketData);
    const englishPrompt = `
Write a detailed, analytical cryptocurrency market review of about ${TARGET_ARTICLE_TEXT_LENGTH} visible characters, excluding HTML tags, focused on the trending asset ${selectedCoin.name} (${selectedTicker}). The final article must contain at least ${MIN_ARTICLE_TEXT_LENGTH} visible characters.
Use only the verified market data below. The data was fetched at ${marketData.fetchedAtReadable} (latest price update: ${snapshotTimeLabel}) from ${marketData.source}:
${JSON.stringify(compactMarketData, null, 2)}

Rules for factual accuracy:
- Use the exact current price, 24-hour change, 24-hour volume, recent candles, and calculated price levels from this data.
- Always format dates and times using human-readable fields like ${marketData.fetchedAtReadable} or ${snapshotTimeLabel}; never write raw ISO timestamps like 2026-12-16T11:02:27.677Z.
- Do not use remembered or guessed prices. Do not invent support/resistance levels, volume figures, RSI, open interest, or other indicators absent from the data.
- The listed support and resistance values are candidates calculated from 24-hour candle swing highs/lows and range extremes. If either list is empty, say no level was identified on that side instead of inventing one.
- Describe only price/volume movements that can be seen in the supplied candles. Do not call volume a surge unless the supplied data supports that claim.
- Mention the human-readable data timestamp, and make clear that the figures are a market snapshot, not a prediction.
CRITICAL FORMATTING RULE: DO NOT use any <h2>, <h1> or titles at the beginning. Start directly with the first paragraph using a <p> tag. Make it rich, analytical, and professional.
Output ONLY raw HTML content without markdown formatting blocks like \`\`\`html.
    `;

    let englishContent = '';
    let englishGenerationError;
    const totalEnglishAttempts = MAX_ARTICLE_RETRIES + 1;
    for (let attempt = 1; attempt <= totalEnglishAttempts; attempt++) {
      try {
        const responseEn = await axios.post(
          'https://openrouter.ai/api/v1/chat/completions',
          {
            model: 'openrouter/free',
            messages: [
              { role: 'system', content: 'You are a professional crypto analyst. Treat the supplied market data as the only source of numerical facts. Do not invent prices, levels, volumes, or indicators, and always use human-readable timestamps instead of raw ISO strings. Output ONLY raw HTML starting directly with <p>.' },
              { role: 'user', content: englishPrompt }
            ],
            temperature: 0.4,
            max_tokens: 8000,
            reasoning: { effort: 'none' }
          },
          {
            headers: {
              Authorization: `Bearer ${openRouterApiKey}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': 'http://localhost:8888',
              'X-Title': 'CryptoStatix PRO'
            },
            timeout: OPENROUTER_TIMEOUT_MS
          }
        );

        const choice = responseEn.data?.choices?.[0];
        const generatedContent = (choice?.message?.content || choice?.text || '')
          .replace(/<think>[\s\S]*?<\/think>/gi, '')
          .replace(/```html/gi, '')
          .replace(/```/g, '')
          .trim();
        const visibleLength = getVisibleTextLength(generatedContent);

        if (!isArticleAcceptable(generatedContent, choice?.finish_reason)) {
          const reason = choice?.finish_reason === 'length'
            ? 'The generated article was cut off by the output token limit'
            : `Generated article is too short (${visibleLength}/${MIN_ARTICLE_TEXT_LENGTH} visible characters)`;
          throw new Error(reason);
        }

        englishContent = generatedContent;
        console.log(`Английская версия прошла проверку длины: ${visibleLength} символов.`);
      } catch (generationError) {
        englishGenerationError = generationError;
        console.warn(`Английская версия не прошла проверку (${attempt}/${totalEnglishAttempts}):`, generationError.response?.data || generationError.message);
      }

      if (englishContent) break;
      if (attempt < totalEnglishAttempts) {
        const delay = getRetryDelayMs(attempt);
        console.log(`Повторная генерация через ${delay / 1000} сек.`);
        await sleep(delay);
      }
    }

    if (!englishContent) {
      throw new Error(`Failed to generate a complete English topic article: ${englishGenerationError?.message || 'unknown error'}`);
    }
    console.log('Английская версия успешно подготовлена. Длина текста:', getVisibleTextLength(englishContent));

    console.log('Ожидание перед переводом на русский...');
    await sleep(4000);
    const russianContent = await translateTopicArticle(englishContent, 'Russian', openRouterApiKey);
    if (!russianContent) {
      console.warn('Не удалось подготовить русский перевод; используем английскую версию в качестве фолбэка.');
    }

    console.log('Ожидание перед переводом на украинский...');
    await sleep(4000);
    const ukrainianContent = await translateTopicArticle(englishContent, 'Ukrainian', openRouterApiKey);
    if (!ukrainianContent) {
      console.warn('Не удалось подготовить украинский перевод; используем английскую версию в качестве фолбэка.');
    }

    const currentDate = new Date().toISOString().split('T')[0];
    const titles = buildTopicTitles(selectedTicker, priceChange, isPositive);

    const finalPayload = {
      status: 'published',
      ticker: selectedTicker,
      price_change: priceChange,
      market_data: marketData,
      date: currentDate,
      timestamp: new Date().toISOString(),
      translations: {
        en: {
          title: titles.en,
          meta_description: `Explore why ${selectedTicker} is in focus (${priceChange}). Swappy AI analyzes key volume, price range, and market trends on CryptoStatix PRO.`,
          content: englishContent
        },
        ru: {
          title: titles.ru,
          meta_description: `Разбор динамики ${selectedTicker} (${priceChange}). ИИ Swappy проанализировал объемы, уровни и тренды на платформе CryptoStatix.`,
          content: russianContent && russianContent.trim() ? russianContent : englishContent
        },
        ua: {
          title: titles.ua,
          meta_description: `Огляд динаміки ${selectedTicker} (${priceChange}). ШІ Swappy проаналізував обсяги, рівні та тренди на CryptoStatix PRO.`,
          content: ukrainianContent && ukrainianContent.trim() ? ukrainianContent : englishContent
        }
      },
      translationStatus: {
        ru: russianContent ? 'available' : 'fallback_en',
        ua: ukrainianContent ? 'available' : 'fallback_en'
      }
    };

    // 1. Сначала сохраняем тему дня (EN/RU/UA) в Netlify Blobs
    await saveTopic(finalPayload, store);

    try {
      const { submitToGoogleIndex } = await import('../../src/utils/indexer.js');
      await submitToGoogleIndex('topic-day.html');
    } catch (indexErr) {
      console.warn('Не удалось отправить topic-day.html в Google Indexing API:', indexErr.message);
    }

  // 2. Затем отправляем в Telegram короткий тизер со ссылкой на страницу темы дня
    await sendEnglishTrendToTelegram(englishContent, selectedTicker, priceChange, TOPIC_URL);

    // 3. Дублируем короткий тизер в X (сбой X не должен ломать Telegram и Blobs)
   // await sendEnglishTrendToX(englishContent, selectedTicker, priceChange, TOPIC_URL);

    console.log('✅ Топ тема дня успешно сформирована!');
    return finalPayload;
  } catch (error) {
    console.error('❌ Ошибка в daily-trend:', error.message);
    throw error;
  }
}

export default async () => {
  try {
    const store = getTrendStore(true);
    const data = await readTopic(store);

    if (!data) {
      return new Response(JSON.stringify({ success: false, error: 'Topic not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ success: true, data }), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300'
      }
    });
  } catch (error) {
    console.error('❌ Ошибка чтения темы дня:', error);
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

if (process.argv[1] && process.argv[1].endsWith('daily-trend.js')) {
  const store = getTrendStore(Boolean(process.env.CI));
  runGeneration(store)
    .then((topic) => {
      console.log(`Тема дня (${topic.ticker}) создана и сохранена.`);
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('Ошибка запуска daily-trend из CLI:', error.message);
      try {
        const existing = await readTopic(store);
        if (existing) {
          console.log(`Сохранена предыдущая тема дня в Blobs (${existing.ticker || 'latest'}).`);
        }
      } catch (readErr) {
        console.warn('Не удалось прочитать предыдущую тему дня:', readErr.message);
      }
      process.exit(1);
    });
}