import { getStore } from '@netlify/blobs';
import axios from 'axios';
import { submitToGoogleIndex } from '../../src/utils/indexer.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const trendStoreName = 'trending-topics';
const marketDataMaxAgeMs = 2 * 60 * 60 * 1000;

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
Write a detailed, analytical cryptocurrency market review focused on the trending asset ${selectedCoin.name} (${selectedTicker}).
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
    let emptyEnglishResponseReceived = false;
    for (let attempt = 1; attempt <= 3; attempt++) {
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
        englishContent = choice?.message?.content || choice?.text || "";
        englishContent = englishContent.replace(/```html/g, "").replace(/```/g, "").trim();

        if (englishContent) break;

        emptyEnglishResponseReceived = true;
        console.warn(`Получен пустой ответ при генерации английской версии (${attempt}/3).`);
      } catch (generationError) {
        englishGenerationError = generationError;
        console.warn(`Ошибка при генерации английской версии (${attempt}/3):`, generationError.response?.data || generationError.message);
      }

      if (attempt < 3) await sleep(3000);
    }

    if (!englishContent) {
      console.warn(
        emptyEnglishResponseReceived
          ? "После трех пустых ответов публикуем уведомление об отсутствии темы дня."
          : "Не удалось получить ответ от OpenRouter; публикуем уведомление об отсутствии темы дня.",
        englishGenerationError?.message || ""
      );
      return saveNoTopicNotice(store, selectedTicker, priceChange);
    }
    console.log("Английская версия успешно подготовлена. Длина:", englishContent.length);
await sendEnglishTrendToTelegram(englishContent, selectedTicker, priceChange);
    // ==========================================
    // ШАГ 3: ПЕРЕВОД НА РУССКИЙ (5 попыток)
    // ==========================================
    console.log("Ожидание перед переводом на русский...");
    await sleep(4000);

    let russianContent = "";
    let successRu = false;

    for (let i = 1; i <= 5; i++) {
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
            max_tokens: 4000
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
        await sleep(3000);
      } catch (err) {
        console.warn(`Попытка перевода на русский (${i}/5) не удалась:`, err.response?.data || err.message);
        await sleep(3000);
      }
    }

    if (!successRu) {
      console.warn("Не удалось подготовить русский перевод; публикуем уведомление об отсутствии темы дня.");
      return saveNoTopicNotice(store, selectedTicker, priceChange);
    }
    console.log("Русская версия успешно переведена!");
// ==========================================
    // ШАГ 4: ПЕРЕВОД НА УКРАИНСКИЙ (с авто-фолбэком на английский)
    // ==========================================
    console.log("Ожидание перед переводом на украинский...");
    await sleep(4000);

    let ukrainianContent = "";
    let successUa = false;

    for (let i = 1; i <= 5; i++) {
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
            max_tokens: 4000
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
        await sleep(3000);
      } catch (err) {
        console.warn(`Попытка ${i} не удалась:`, err.message);
        await sleep(3000);
      }
    }

    // БЕЗОПАСНЫЙ ФОЛБЭК: Если перевести так и не удалось, берем английскую версию
    if (!successUa || !ukrainianContent) {
      console.warn("⚠️ Не удалось перевести на украинский язык после 5 попыток. Используем английскую версию как фолбэк.");
      ukrainianContent = englishContent;
    } else {
      console.log("Украинская версия успешно переведена!");
    }
    // ==========================================
    // ШАГ 5: СОХРАНЕНИЕ В NETLIFY BLOBS (стор "trending-topics")
    // ==========================================
    const currentDate = new Date().toISOString().split('T')[0];
    const finalPayload = {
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
