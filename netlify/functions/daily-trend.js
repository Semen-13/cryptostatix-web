import { getStore } from '@netlify/blobs';
import axios from 'axios';
import { submitToGoogleIndex } from '../../src/utils/indexer.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const trendStoreName = 'trending-topics';
const marketDataMaxAgeMs = 2 * 60 * 60 * 1000;
const MIN_ARTICLE_TEXT_LENGTH = 2400;
const TARGET_ARTICLE_TEXT_LENGTH = 2500;
const MAX_ARTICLE_RETRIES = 3;
const TRANSLATION_ATTEMPTS = 5;
const RETRY_DELAYS_MS = [2000, 5000, 10000];

function getRetryDelayMs(failedAttempt) {
  return RETRY_DELAYS_MS[Math.min(failedAttempt - 1, RETRY_DELAYS_MS.length - 1)];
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

  return {
    source: 'CoinGecko',
    fetchedAt: new Date(fetchedAt).toISOString(),
    priceUpdatedAt: Number.isFinite(priceUpdatedAt) && priceUpdatedAt > 0
      ? new Date(priceUpdatedAt * 1000).toISOString()
      : null,
    currentPriceUsd,
    change24hPct,
    volume24hUsd,
    candles: candles.map((candle) => ({
      timestamp: new Date(candle.timestamp).toISOString(),
      openUsd: candle.open,
      highUsd: candle.high,
      lowUsd: candle.low,
      closeUsd: candle.close
    })),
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
function decodeHtmlEntities(str = "") {
  return String(str)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function htmlToTelegramText(html = "") {
  return decodeHtmlEntities(
    String(html)
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n\n")
      .replace(/<li[^>]*>/gi, "• ")
      .replace(/<\/?(strong|b)>/gi, "<b>")
      .replace(/<\/?(em|i)>/gi, "<i>")
      .replace(/<(?!\/?(b|i|u|s|code|pre|a)\b)[^>]+>/gi, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

async function sendEnglishTrendToTelegram(htmlContent, ticker, priceChange) {
  const token = process.env.TELEGRAM_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID || process.env.CHAT_ID;

  if (!token || !chatId) {
    console.warn("Не заданы TELEGRAM_TOKEN или TELEGRAM_CHAT_ID");
    return;
  }

  const cleanText = htmlToTelegramText(htmlContent);
  const footer = `\n\n🌐 <a href="https://cryptostatix.pp.ua">Read full trend analysis on CryptoStatix</a>`;
  const header = `🔥 <b>TRENDING TOPIC: #${ticker} (${priceChange})</b>\n\n`;
  const maxBodyLength = 4000 - header.length - footer.length;

  const shortText =
    cleanText.length > maxBodyLength
      ? cleanText.slice(0, maxBodyLength).trimEnd() + "..."
      : cleanText;

  const message = `${header}${shortText}${footer}`;

  try {
    const res = await axios.post(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        chat_id: chatId,
        text: message,
        parse_mode: "HTML",
        disable_web_page_preview: false
      },
      { timeout: 10000 }
    );

    if (res.data?.ok) {
      console.log(`Английский обзор тренда (${ticker}) отправлен в Telegram!`);
    } else {
      console.error("Ошибка Telegram:", res.data);
    }
  } catch (err) {
    console.error("Ошибка соединения с Telegram:", err.response?.data || err.message);
  }
}

async function translateTopicArticle(englishContent, targetLanguage) {
  const systemPrompt = `You are a professional crypto translator. Translate the provided English topic article into professional ${targetLanguage}. Preserve all facts, HTML tags, numbers, prices, percentages, tickers, and market details exactly. Output ONLY the translated HTML. Do not include markdown, introductions, analysis, or thinking. Complete the entire translation without cutting it off.`;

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
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'http://localhost:8888',
            'X-Title': 'CryptoStatix PRO'
          }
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

      console.warn(`Перевод на ${targetLanguage} не прошёл проверку (попытка ${attempt}/${TRANSLATION_ATTEMPTS}).`);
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

async function runGeneration(store = getTrendStore()) {
  try {
    console.log('🚀 Запуск автопилота: Топ тема дня...');

    const openRouterApiKey = process.env.OPENROUTER_API_KEY;
    if (!openRouterApiKey) {
      console.error("OpenRouter API key is missing; publishing the no-topic notice.");
      return saveNoTopicNotice(store);
    }

 // ==========================================
    // ШАГ 1: ДЕТЕКТОР ТРЕНДОВ (CoinGecko API)
    // ==========================================
    console.log('Шаг 1: Поиск трендового актива через CoinGecko...');
    
    let selectedCoin = { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' };

    try {
      const cgTrendingRes = await axios.get('https://api.coingecko.com/api/v3/search/trending');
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
      console.warn("Не удалось получить тренды с CoinGecko, используем резервный актив (BTC):", cgError.message);
    }

    const selectedTicker = selectedCoin.symbol;
    console.log(`🎯 Выбран актив дня: ${selectedCoin.name} (${selectedTicker})`);

    let marketData;
    try {
      marketData = await fetchMarketData(selectedCoin.id);
    } catch (marketDataError) {
      console.error(`Не удалось получить актуальные данные ${selectedTicker}; статья не будет сгенерирована:`, marketDataError.message);
      return saveNoTopicNotice(store, selectedTicker);
    }

    const priceChange = `${marketData.change24hPct >= 0 ? '+' : ''}${marketData.change24hPct.toFixed(2)}%`;
    console.log(`Актуальная цена ${selectedTicker}: $${marketData.currentPriceUsd}; изменение за 24ч: ${priceChange}`);

    // ==========================================
    // ШАГ 2: ГЕНЕРАЦИЯ АНГЛИЙСКОЙ ВЕРСИИ ОБЗОРА
    // ==========================================
    console.log(`Шаг 2: Генерация обзора ${selectedTicker} по актуальным рыночным данным...`);

    const englishPrompt = `
Write a detailed, analytical cryptocurrency market review of about ${TARGET_ARTICLE_TEXT_LENGTH} visible characters, excluding HTML tags, focused on the trending asset ${selectedCoin.name} (${selectedTicker}). The final article must contain at least ${MIN_ARTICLE_TEXT_LENGTH} visible characters.
Use only the verified market data below. The data was fetched at ${marketData.fetchedAt} from ${marketData.source}:
${JSON.stringify(marketData, null, 2)}

Rules for factual accuracy:
- Use the exact current price, 24-hour change, 24-hour volume, candles, and calculated price levels from this data.
- Do not use remembered or guessed prices. Do not invent support/resistance levels, volume figures, RSI, open interest, or other indicators absent from the data.
- The listed support and resistance values are candidates calculated from 24-hour candle swing highs/lows and range extremes. If either list is empty, say no level was identified on that side instead of inventing one.
- Describe only price/volume movements that can be seen in the supplied candles. Do not call volume a surge unless the supplied data supports that claim.
- Mention the data timestamp, and make clear that the figures are a market snapshot, not a prediction.
CRITICAL FORMATTING RULE: DO NOT use any <h2>, <h1> or titles at the beginning. Start directly with the first paragraph using a <p> tag. Make it rich, analytical, and professional.
Output ONLY raw HTML content without markdown formatting blocks like \`\`\`html.
    `;

    let englishContent = "";
    let englishGenerationError;
    const totalEnglishAttempts = MAX_ARTICLE_RETRIES + 1;
    for (let attempt = 1; attempt <= totalEnglishAttempts; attempt++) {
      try {
        const responseEn = await axios.post(
          "https://openrouter.ai/api/v1/chat/completions",
          {
            model: "openrouter/free",
            messages: [
              { role: "system", content: "You are a professional crypto analyst. Treat the supplied market data as the only source of numerical facts. Do not invent prices, levels, volumes, or indicators. Output ONLY raw HTML starting directly with <p>." },
              { role: "user", content: englishPrompt }
            ],
            temperature: 0.4,
            max_tokens: 3000
          },
          {
            headers: {
              "Authorization": `Bearer ${openRouterApiKey}`,
              "Content-Type": "application/json",
              "HTTP-Referer": "http://localhost:8888",
              "X-Title": "CryptoStatix PRO"
            }
          }
        );

        const choice = responseEn.data?.choices?.[0];
        const generatedContent = (choice?.message?.content || choice?.text || "")
          .replace(/<think>[\s\S]*?<\/think>/gi, "")
          .replace(/```html/g, "")
          .replace(/```/g, "")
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
      console.warn("После исчерпания попыток публикуем уведомление об отсутствии темы дня.", englishGenerationError?.message || "");
      return saveNoTopicNotice(store, selectedTicker, priceChange);
    }
    console.log("Английская версия успешно подготовлена. Длина текста:", getVisibleTextLength(englishContent));
    await sendEnglishTrendToTelegram(englishContent, selectedTicker, priceChange);
    // ==========================================
    // ШАГ 3: ПЕРЕВОД НА РУССКИЙ (5 попыток)
    // ==========================================
    console.log("Ожидание перед переводом на русский...");
    await sleep(4000);

    let russianContent = "";
    let successRu = false;

    for (let i = 1; i <= TRANSLATION_ATTEMPTS; i++) {
      try {
        console.log(`Попытка перевода на русский (${i}/5)...`);
        const responseRu = await axios.post(
          "https://openrouter.ai/api/v1/chat/completions",
          {
            model: "openrouter/free",
            messages: [
              { 
                role: "system", 
                content: "You are a professional crypto translator. Translate the provided English text into professional Russian. Preserve every number, price, percentage, ticker, and market fact exactly; do not add, remove, or recalculate any. Output ONLY the translated HTML string. Do NOT include markdown code blocks, introductory phrases, analysis, or thinking process. Start directly with the HTML tags and ensure you complete the entire text without cutting off."
              },
              { role: "user", content: englishContent }
            ],
            temperature: 0.2,
            max_tokens: 8000,
            reasoning: { effort: 'none' }
          },
          {
            headers: {
              "Authorization": `Bearer ${openRouterApiKey}`,
              "Content-Type": "application/json",
              "HTTP-Referer": "http://localhost:8888",
              "X-Title": "CryptoStatix PRO"
            }
          }
        );
        
        const choiceRu = responseRu.data?.choices?.[0];
        russianContent = choiceRu?.message?.content || choiceRu?.text || "";

        russianContent = russianContent
          .replace(/<think>[\s\S]*?<\/think>/gi, "")
          .replace(/```html/gi, "")
          .replace(/```/g, "")
          .trim();

        const finishReason = choiceRu?.finish_reason;
        const isCutOff = finishReason === 'length';
        const endsWithHtmlTag = /<\/(p|ul|ol|li|div|h[3-6])>$/i.test(russianContent);

        if (russianContent && russianContent.length >= 100 && !isCutOff && endsWithHtmlTag) {
          successRu = true;
          break;
        }
        console.warn(`Повтор перевода (finish_reason: ${finishReason})...`);
        if (i < TRANSLATION_ATTEMPTS) await sleep(getRetryDelayMs(i));
      } catch (err) {
        console.warn(`Попытка перевода на русский (${i}/5) не удалась:`, err.response?.data || err.message);
        if (i < TRANSLATION_ATTEMPTS) await sleep(getRetryDelayMs(i));
      }
    }

    if (!successRu) {
      russianContent = null;
      console.warn("Не удалось подготовить русский перевод; статья будет опубликована с уведомлением о недоступном переводе.");
    }
    console.log("Русская версия успешно переведена!");
// ==========================================
    // ШАГ 4: ПЕРЕВОД НА УКРАИНСКИЙ (с авто-фолбэком на английский)
    // ==========================================
    console.log("Ожидание перед переводом на украинский...");
    await sleep(4000);

    let ukrainianContent = "";
    let successUa = false;

    for (let i = 1; i <= TRANSLATION_ATTEMPTS; i++) {
      try {
        console.log(`Попытка перевода на украинский (${i}/5)...`);
        const responseUa = await axios.post(
          "https://openrouter.ai/api/v1/chat/completions",
          {
            model: "openrouter/free",
            messages: [
              { 
                role: "system", 
                content: "You are a professional crypto translator. Translate the provided English text into professional Ukrainian. Preserve all HTML tags, numbers, prices, percentages, tickers, and market facts exactly; do not add, remove, or recalculate any. Output ONLY the translated HTML string. Do NOT include markdown code blocks, introductory phrases, analysis, or thinking process. Start directly with the HTML tags and ensure you complete the entire text without cutting off."
              },
              { role: "user", content: englishContent }
            ],
            temperature: 0.2,
            max_tokens: 8000,
            reasoning: { effort: 'none' }
          },
          {
            headers: {
              "Authorization": `Bearer ${openRouterApiKey}`,
              "Content-Type": "application/json",
              "HTTP-Referer": "http://localhost:8888",
              "X-Title": "CryptoStatix PRO"
            }
          }
        );
        
        const choiceUa = responseUa.data?.choices?.[0];
        ukrainianContent = choiceUa?.message?.content || choiceUa?.text || "";

        ukrainianContent = ukrainianContent
          .replace(/<think>[\s\S]*?<\/think>/gi, "")
          .replace(/```html/gi, "")
          .replace(/```/g, "")
          .trim();

        const finishReason = choiceUa?.finish_reason;
        const isCutOff = finishReason === 'length';
        const endsWithHtmlTag = /<\/(p|ul|ol|li|div|h[3-6])>$/i.test(ukrainianContent);

        if (ukrainianContent && ukrainianContent.length >= 100 && !isCutOff && endsWithHtmlTag) {
          successUa = true;
          break;
        }
        console.warn(`Повтор перевода (finish_reason: ${finishReason})...`);
        if (i < TRANSLATION_ATTEMPTS) await sleep(getRetryDelayMs(i));
      } catch (err) {
        console.warn(`Попытка ${i} не удалась:`, err.message);
        if (i < TRANSLATION_ATTEMPTS) await sleep(getRetryDelayMs(i));
      }
    }

    if (!successUa || !ukrainianContent) {
      ukrainianContent = null;
      console.warn("Не удалось подготовить украинский перевод; статья будет опубликована с уведомлением о недоступном переводе.");
    }
    // ==========================================
    // ШАГ 5: СОХРАНЕНИЕ В NETLIFY BLOBS (стор "trending-topics")
    // ==========================================
    const currentDate = new Date().toISOString().split('T')[0];
    const finalPayload = {
      status: 'published',
      ticker: selectedTicker,
      price_change: priceChange,
      market_data: marketData,
      date: currentDate,
      timestamp: new Date().toISOString(),
      translations: {
        en: {
          title: `Why ${selectedTicker} is Trending: Metrics & Market Analysis`,
          meta_description: `Explore why ${selectedTicker} is gaining momentum. Swappy AI analyzes key volume, RSI, and market trends on CryptoStatix PRO.`,
          content: englishContent
        },
        ru: {
          title: `Почему растет ${selectedTicker}: Анализ метрик и рыночного тренда`,
          meta_description: `Разбор причин роста ${selectedTicker}. ИИ Swappy проанализировал объемы, RSI сигналы и тренды на платформе CryptoStatix.`,
          content: russianContent
        },
        ua: {
          title: `Чому зростає ${selectedTicker}: Аналіз метрик та ринкового тренду`,
          meta_description: `Огляд причин руху ${selectedTicker}. ШІ Swappy проаналізував обсяги, RSI сигнали та тренди на CryptoStatix PRO.`,
          content: ukrainianContent
        }
      },
      translationStatus: {
        ru: russianContent ? 'available' : 'unavailable',
        ua: ukrainianContent ? 'available' : 'unavailable'
      }
    };

await saveTopic(finalPayload, store);

    // Добавляем в sitemap и пингуем Google Indexing API
    await submitToGoogleIndex(`trending/${selectedTicker.toLowerCase()}`);

    console.log('✅ Топ тема дня успешно сформирована!');

    return finalPayload;

  } catch (error) {
    console.error('❌ Ошибка в daily-trend:', error.message);
    throw error;
  }
}

export default async () => {
  try {
    const data = await readTopic();
    return new Response(JSON.stringify({ success: true, data }), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300'
      }
    });
  } catch (error) {
    console.error('❌ Ошибка чтения темы дня:', error.message);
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
    .catch((error) => {
      console.error('Ошибка запуска daily-trend из CLI:', error.message);
      process.exit(1);
    });
}
