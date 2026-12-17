import { getStore } from '@netlify/blobs';
import axios from 'axios';

const driversStoreName = 'market-drivers';

const MACRO_DRIVERS = [
  { code: 'US_CPI', name: 'US Consumer Price Index (CPI)', seriesId: 'CPIAUCSL' },
  { code: 'US_PPI', name: 'US Producer Price Index (PPI)', seriesId: 'PPIACO' },
  { code: 'US_NFP', name: 'US Nonfarm Payrolls (NFP)', seriesId: 'PAYEMS' },
  { code: 'US_PCE', name: 'US PCE Price Index', seriesId: 'PCEPI' },
  { code: 'US_FED_RATE', name: 'Federal Funds Effective Rate', seriesId: 'FEDFUNDS' }
];
const MIN_ARTICLE_TEXT_LENGTH = 1200;
const TARGET_ARTICLE_TEXT_LENGTH = 2000;
const MAX_ARTICLE_RETRIES = 3;
const TRANSLATION_ATTEMPTS = 5;
const RETRY_DELAYS_MS = [2000, 5000, 10000];

function getRetryDelayMs(failedAttempt) {
  return RETRY_DELAYS_MS[Math.min(failedAttempt - 1, RETRY_DELAYS_MS.length - 1)];
}

function formatUtcDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  const pad = (num) => String(num).padStart(2, '0');
  const day = pad(date.getUTCDate());
  const month = pad(date.getUTCMonth() + 1);
  const year = date.getUTCFullYear();
  const hours = pad(date.getUTCHours());
  const minutes = pad(date.getUTCMinutes());

  return `${day}.${month}.${year}, ${hours}:${minutes} (UTC)`;
}

function formatObservationDate(value) {
  if (!value) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  if (!match) return String(value);
  return `${match[3]}.${match[2]}.${match[1]}`;
}

function stripRawIsoTimestamps(html = '') {
  let formatted = String(html).replace(
    /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})\b/g,
    (match) => formatUtcDateTime(match)
  );
  return formatted.replace(
    /\b\d{4}-\d{2}-\d{2}\b/g,
    (match) => formatObservationDate(match)
  );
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

function getDriversStore(required = false) {
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_AUTH_TOKEN;
  const hasNetlifyContext = Boolean(
    process.env.NETLIFY_BLOBS_CONTEXT || globalThis.netlifyBlobsContext
  );

  if (siteID && token) {
    return getStore({ name: driversStoreName, siteID, token });
  }

  if (hasNetlifyContext) {
    return getStore(driversStoreName);
  }

  if (required) {
    throw new Error('NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN are required to access Netlify Blobs');
  }

  return null;
}

async function readDriverState(store) {
  if (!store) return { drivers: {} };
  const state = await store.get('state', { type: 'json' });
  return state && typeof state === 'object' ? state : { drivers: {} };
}

async function saveDriverState(store, state) {
  if (!store) {
    throw new Error('Netlify Blobs store is required to save driver state');
  }
  await store.setJSON('state', state);
}

async function fetchMacroDriver(
  seriesId = 'CPIAUCSL',
  driverCode = 'US_CPI',
  driverName = 'US Consumer Price Index (CPI)'
) {
  const apiKey = process.env.FRED_API_KEY;
  if (!apiKey) {
    throw new Error('FRED_API_KEY is not set');
  }

  const res = await axios.get('https://api.stlouisfed.org/fred/series/observations', {
    params: {
      series_id: seriesId,
      api_key: apiKey,
      file_type: 'json',
      sort_order: 'desc',
      limit: 5
    },
    timeout: 15000
  });

  const validObs = (res.data?.observations || []).filter(
    (obs) => obs.value !== '.' && Number.isFinite(Number(obs.value))
  );

  if (!validObs.length) {
    throw new Error(`No valid observations returned for ${seriesId}`);
  }

  const latest = validObs[0];
  const previous = validObs[1] || null;

  return {
    code: driverCode,
    name: driverName,
    seriesId,
    value: Number(latest.value),
    previous: previous ? Number(previous.value) : null,
    observationDate: latest.date,
    updatedAt: new Date().toISOString(),
    eventId: `${seriesId}_${latest.date}`
  };
}

function hasDriverUpdated(current, prevDriverState) {
  if (current.value === null || current.value === undefined || !Number.isFinite(Number(current.value))) {
    return { updated: false, reason: 'No valid numeric value' };
  }

  if (!prevDriverState) {
    return { updated: true, reason: 'First recorded value' };
  }

  if (current.eventId && prevDriverState.lastEventId === current.eventId) {
    return { updated: false, reason: `Event ${current.eventId} already processed` };
  }

  if (Number(prevDriverState.lastValue) === Number(current.value)) {
    return { updated: false, reason: 'Value has not changed' };
  }

  return { updated: true, reason: 'New value detected' };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 1. Сверка цифр и расчёт дельты до передачи в ИИ
function verifyAndEnrichMetrics(driverData) {
  const actual = Number(driverData.value);
  if (!Number.isFinite(actual) || actual <= 0) {
    throw new Error(`Invalid actual value for ${driverData.code}: ${driverData.value}`);
  }

  const previous = driverData.previous !== null && driverData.previous !== undefined
    ? Number(driverData.previous)
    : null;

  let changeAbs = null;
  let changePct = null;

  if (previous !== null && Number.isFinite(previous) && previous !== 0) {
    changeAbs = Number((actual - previous).toFixed(4));
    changePct = Number((((actual - previous) / Math.abs(previous)) * 100).toFixed(2));
  }

  return {
    ...driverData,
    value: actual,
    previous,
    changeAbs,
    changePct,
    direction: changeAbs === null ? 'neutral' : changeAbs > 0 ? 'up' : changeAbs < 0 ? 'down' : 'flat'
  };
}

// 2. Короткий снимок цены BTC для рыночного контекста
async function fetchCryptoContext() {
  try {
    const res = await axios.get('https://api.coingecko.com/api/v3/simple/price', {
      params: {
        ids: 'bitcoin',
        vs_currencies: 'usd',
        include_24hr_change: true
      },
      timeout: 10000
    });

    const btc = res.data?.bitcoin;
    if (!btc || !Number.isFinite(Number(btc.usd))) return null;

    return {
      btcPriceUsd: Number(btc.usd),
      btcChange24hPct: Number.isFinite(Number(btc.usd_24h_change))
        ? Number(btc.usd_24h_change.toFixed(2))
        : null
    };
  } catch (err) {
    console.warn('Не удалось получить фоновую цену BTC:', err.message);
    return null;
  }
}

// 3. Генерация английской статьи через OpenRouter
async function generateEnglishDriverArticle(verifiedData, cryptoContext) {
  const openRouterApiKey = process.env.OPENROUTER_API_KEY;
  if (!openRouterApiKey) {
    throw new Error('OPENROUTER_API_KEY is missing');
  }

  const fetchedAtUtcFormatted = formatUtcDateTime(verifiedData.updatedAt);

  const factSheet = {
    indicatorName: verifiedData.name,
    indicatorCode: verifiedData.code,
    seriesId: verifiedData.seriesId,
    observationDate: formatObservationDate(verifiedData.observationDate),
    fetchedAtUtc: fetchedAtUtcFormatted,
    actualValue: verifiedData.value,
    previousValue: verifiedData.previous,
    changeAbsolute: verifiedData.changeAbs,
    changePercent: verifiedData.changePct,
    cryptoContext: cryptoContext || 'Unavailable'
  };

const englishPrompt = `
Write an authoritative cryptocurrency market analysis article of about ${TARGET_ARTICLE_TEXT_LENGTH} visible characters (roughly 380–430 words, excluding HTML tags), triggered by a new US macroeconomic release: ${verifiedData.name} (${verifiedData.code}). The final article must contain at least ${MIN_ARTICLE_TEXT_LENGTH} visible characters and stay close to ${TARGET_ARTICLE_TEXT_LENGTH} characters without filler or repetition.

Use ONLY the verified data below:
${JSON.stringify(factSheet, null, 2)}

Structure the article into 4 balanced sections to reach ~${TARGET_ARTICLE_TEXT_LENGTH} visible characters naturally:
1. Opening summary (<p>): Report the exact ${verifiedData.name} figures (actualValue vs previousValue, changeAbsolute, changePercent), observationDate, fetchedAtUtc with "(UTC)", and the immediate market takeaway (~450–550 characters).
2. Macro & Liquidity Transmission (<h3> + <p>): Explain how this reading affects USD liquidity, Treasury yield pressure, and Federal Reserve rate-path expectations (~650–750 characters).
3. Crypto Market Implications (<h3> + <p> + <ul> with 3–4 concise bullet points): Analyze the impact on Bitcoin, high-beta altcoins, derivatives funding/leverage positioning, and overall risk appetite (~750–850 characters).
4. Market Outlook & Disclaimer (<h3> + <p> + closing disclaimer <p>): Summarize what macro and liquidity signals traders should monitor next, followed by a short <p> disclaimer noting this is informational analysis and not financial advice (~450–550 characters).

Strict factual & formatting rules:
- Use the exact numbers from the JSON above (actualValue, previousValue, changeAbsolute, changePercent, and cryptoContext if present).
- Do NOT invent consensus forecasts, Fed officials' quotes, price targets, or news events that are not in the JSON.
- Always include "(UTC)" in parentheses for timestamps and never output raw ISO timestamps like 2026-12-14T09:39:19.916Z.
- CRITICAL FORMATTING RULE: Do NOT use <h1> or <h2> anywhere. Start directly with the first paragraph using a <p> tag. Use clean HTML (<p>, <ul>, <li>, <strong>, <h3>) without markdown code blocks like \`\`\`html.
  `.trim();

  let englishContent = '';
  let lastGenerationError;
  const totalAttempts = MAX_ARTICLE_RETRIES + 1;

  for (let attempt = 1; attempt <= totalAttempts; attempt++) {
    try {
      const responseEn = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model: 'openrouter/free',
          messages: [
            {
              role: 'system',
              content: 'You are a senior crypto macro analyst for CryptoStatix. Rely strictly on the supplied JSON figures. Never fabricate numbers or forecasts. Never output raw ISO timestamps (like YYYY-MM-DDTHH:mm:ss.sssZ); always format timestamps with "(UTC)". Output ONLY raw HTML starting with <p>.'
            },
            { role: 'user', content: englishPrompt }
          ],
          temperature: 0.35,
          max_tokens: 4500
        },
        {
          headers: {
            Authorization: `Bearer ${openRouterApiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://cryptostatix.pp.ua',
            'X-Title': 'CryptoStatix PRO'
          },
          timeout: 30000
        }
      );

      const choice = responseEn.data?.choices?.[0];
      const raw = choice?.message?.content || choice?.text || '';
      const cleaned = stripRawIsoTimestamps(
        raw
          .replace(/<think>[\s\S]*?<\/think>/gi, '')
          .replace(/```html/gi, '')
          .replace(/```/g, '')
          .trim()
      );
      const visibleLength = getVisibleTextLength(cleaned);

      if (choice?.finish_reason === 'length') {
        throw new Error('Generated article was cut off by the output token limit');
      }
      if (visibleLength < MIN_ARTICLE_TEXT_LENGTH) {
        throw new Error(`Generated article is too short (${visibleLength}/${MIN_ARTICLE_TEXT_LENGTH} visible characters)`);
      }
      if (!cleaned.includes(String(verifiedData.value))) {
        throw new Error(`Number guardrail failed: actual value ${verifiedData.value} missing in EN article`);
      }

      englishContent = cleaned;
      console.log(`EN статья прошла проверку длины: ${visibleLength} символов.`);
    } catch (err) {
      lastGenerationError = err;
      console.warn(`Генерация EN не прошла проверку (${attempt}/${totalAttempts}):`, err.response?.data || err.message);
    }

    if (englishContent) break;
    if (attempt < totalAttempts) {
      const delay = getRetryDelayMs(attempt);
      console.log(`Повторная генерация через ${delay / 1000} сек.`);
      await sleep(delay);
    }
  }

  if (!englishContent) {
    throw new Error(`Failed to generate a complete English article after ${totalAttempts} attempts: ${lastGenerationError?.message || 'unknown error'}`);
  }

  return englishContent;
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

function escapeTelegramHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function htmlToTelegramText(html = '') {
  const prepared = String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi, (_, inner) => `\n\n<b>${inner.trim()}</b>\n`)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr)>/gi, '\n\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<(strong|b)>/gi, '<b>')
    .replace(/<\/(strong|b)>/gi, '</b>')
    .replace(/<(em|i)>/gi, '<i>')
    .replace(/<\/(em|i)>/gi, '</i>')
    .replace(/<(?!\/?(b|i|u|s|code|pre|a)\b)[^>]+>/gi, '');

  const decoded = decodeHtmlEntities(prepared);
  const safeText = escapeTelegramHtml(decoded)
    .replace(/&lt;(\/?(?:b|i|u|s|code|pre))&gt;/gi, '<$1>')
    .replace(/&lt;(a\b[^&]*?)&gt;/gi, (_, attrs) => `<${attrs.replace(/&quot;/g, '"')}>`)
    .replace(/&lt;\/a&gt;/gi, '</a>');

  return safeText
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function sendDriverToTelegram(htmlContent, driverCode, value, observationDate) {
  const token = process.env.TELEGRAM_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID || process.env.CHAT_ID;

  if (!token || !chatId) {
    console.warn('Не заданы TELEGRAM_TOKEN или TELEGRAM_CHAT_ID');
    return;
  }

  const cleanText = htmlToTelegramText(htmlContent);
  const footer = '\n\n🌐 <a href="https://cryptostatix.pp.ua">Read full macro driver analysis on CryptoStatix</a>';
  const header = `📊 <b>MARKET DRIVER UPDATE: #${driverCode}</b> (${value} | ${observationDate})\n\n`;
  const maxBodyLength = 4000 - header.length - footer.length;

  const shortText = cleanText.length > maxBodyLength
    ? cleanText.slice(0, maxBodyLength).trimEnd() + '...'
    : cleanText;

  const message = `${header}${shortText}${footer}`;

  try {
    const res = await axios.post(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
        disable_web_page_preview: false
      },
      { timeout: 10000 }
    );

    if (res.data?.ok) {
      console.log(`Английский разбор драйвера (${driverCode}) отправлен в Telegram.`);
    } else {
      console.error('Ошибка Telegram:', res.data);
    }
  } catch (err) {
    console.error('Ошибка соединения с Telegram:', err.response?.data || err.message);
  }
}

async function translateDriverArticle(englishContent, targetLanguage) {
  const openRouterApiKey = process.env.OPENROUTER_API_KEY;
  if (!openRouterApiKey) {
    throw new Error('OPENROUTER_API_KEY is missing');
  }

  const systemPrompt = `You are a professional crypto and macro translator. Translate the provided English HTML text into professional ${targetLanguage}. Preserve every HTML tag, number, price, percentage, ticker, date, and market fact exactly; do not add, remove, or recalculate any. Output ONLY the translated HTML string. Do NOT include markdown code blocks, introductory phrases, analysis, or thinking process. Start directly with the HTML tags and complete the entire text without cutting off.`;

  for (let attempt = 1; attempt <= TRANSLATION_ATTEMPTS; attempt++) {
    try {
      console.log(`Перевод на ${targetLanguage} (попытка ${attempt}/${TRANSLATION_ATTEMPTS})...`);

      const res = await axios.post(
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
            Authorization: `Bearer ${openRouterApiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://cryptostatix.pp.ua',
            'X-Title': 'CryptoStatix PRO'
          },
          timeout: 60000
        }
      );

      const choice = res.data?.choices?.[0];
      const raw = choice?.message?.content || choice?.text || '';
      const cleaned = stripRawIsoTimestamps(
        raw
          .replace(/<think>[\s\S]*?<\/think>/gi, '')
          .replace(/```html/gi, '')
          .replace(/```/g, '')
          .trim()
      );

      const isCutOff = choice?.finish_reason === 'length';
      const hasReasonableLength = cleaned.length >= Math.min(400, Math.floor(englishContent.length * 0.6));
      const endsWithHtmlTag = /<\/(p|ul|ol|li|div|h[3-6])>\s*$/i.test(cleaned);

      if (cleaned && hasReasonableLength && !isCutOff && endsWithHtmlTag) {
        console.log(`Перевод на ${targetLanguage} готов.`);
        return cleaned;
      }

      console.warn(`Повтор перевода на ${targetLanguage} (finish_reason: ${choice?.finish_reason})`);
    } catch (err) {
      console.warn(`Ошибка перевода на ${targetLanguage} (${attempt}/${TRANSLATION_ATTEMPTS}):`, err.response?.data || err.message);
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

async function saveDriverArticle(store, articlePayload) {
  if (!store) {
    throw new Error('Netlify Blobs store is required to save market driver article');
  }

  await store.setJSON('latest', articlePayload);
  await store.setJSON(`history/${articlePayload.eventId}`, articlePayload);
  console.log(`Статья драйвера сохранена в Blobs: latest и history/${articlePayload.eventId}`);
}

async function markDriverProcessed(store, state, current) {
  state.drivers = {
    ...state.drivers,
    [current.code]: {
      lastValue: Number(current.value),
      lastEventId: current.eventId || `${current.code}_${current.value}`,
      lastCheckedAt: new Date().toISOString()
    }
  };
  await saveDriverState(store, state);
}

async function saveNoDriverArticleNotice(store, state, verifiedData, cryptoContext, error) {
  const formattedObservationDate = formatObservationDate(verifiedData.observationDate);
  const articlePayload = {
    status: 'unavailable',
    code: verifiedData.code,
    name: verifiedData.name,
    seriesId: verifiedData.seriesId,
    eventId: verifiedData.eventId,
    observationDate: verifiedData.observationDate,
    formattedObservationDate,
    metrics: verifiedData,
    cryptoContext,
    timestamp: new Date().toISOString(),
    translations: {
      en: {
        title: 'Market driver article unavailable today',
        content: '<p>There will be no market-driver article today because a complete article could not be generated.</p>'
      },
      ru: {
        title: 'Сегодня статьи о драйверах рынка не будет',
        content: '<p>Сегодня статьи о драйверах рынка не будет: не удалось подготовить полноценный материал.</p>'
      },
      ua: {
        title: 'Сьогодні статті про драйвери ринку не буде',
        content: '<p>Сьогодні статті про драйвери ринку не буде: не вдалося підготувати повноцінний матеріал.</p>'
      }
    }
  };

  await saveDriverArticle(store, articlePayload);
  await markDriverProcessed(store, state, verifiedData);
  console.warn(`Сохранено уведомление об отсутствии статьи ${verifiedData.code}:`, error.message);
  return {
    code: verifiedData.code,
    triggered: true,
    articleAvailable: false,
    reason: 'article-generation-failed'
  };
}

async function processSingleDriver(store, state, driverCfg) {
  const current = await fetchMacroDriver(
    driverCfg.seriesId,
    driverCfg.code,
    driverCfg.name
  );
  const prevDriverState = state.drivers?.[driverCfg.code] || null;
  const check = hasDriverUpdated(current, prevDriverState);

  console.log(`Проверка драйвера ${driverCfg.code}:`, check);

  if (!check.updated) {
    return {
      code: driverCfg.code,
      triggered: false,
      reason: check.reason,
      current
    };
  }

  const verifiedData = verifyAndEnrichMetrics(current);
  const cryptoContext = await fetchCryptoContext();
  let englishContent;
  try {
    englishContent = await generateEnglishDriverArticle(verifiedData, cryptoContext);
  } catch (error) {
    console.error(`Не удалось создать статью ${verifiedData.code}:`, error.message);
    return {
      code: verifiedData.code,
      triggered: false,
      reason: `Generation failed, keeping previous article: ${error.message}`,
      current
    };
  }

  console.log('EN статья сгенерирована, длина текста:', getVisibleTextLength(englishContent));
  await sendDriverToTelegram(
    englishContent,
    verifiedData.code,
    verifiedData.value,
    formatObservationDate(verifiedData.observationDate)
  );

  const russianContent = await translateDriverArticle(englishContent, 'Russian');
  const ukrainianContent = await translateDriverArticle(englishContent, 'Ukrainian');
  const formattedObservationDate = formatObservationDate(verifiedData.observationDate);

  const articlePayload = {
    status: 'published',
    code: verifiedData.code,
    name: verifiedData.name,
    seriesId: verifiedData.seriesId,
    eventId: verifiedData.eventId,
    observationDate: verifiedData.observationDate,
    formattedObservationDate,
    metrics: verifiedData,
    cryptoContext,
    timestamp: new Date().toISOString(),
    translations: {
      en: {
        title: `${verifiedData.name} Update (${formattedObservationDate}): Crypto Market Impact`,
        meta_description: `Data-driven analysis of ${verifiedData.name} (${verifiedData.value}) on ${formattedObservationDate} and its implications for crypto liquidity and risk appetite.`,
        content: englishContent
      },
      ru: {
        title: `Обновление ${verifiedData.name} (${formattedObservationDate}): влияние на крипторынок`,
        meta_description: `Разбор показателя ${verifiedData.name} (${verifiedData.value}) за ${formattedObservationDate} и его влияния на ликвидность и крипторынок.`,
        content: russianContent
      },
      ua: {
        title: `Оновлення ${verifiedData.name} (${formattedObservationDate}): вплив на крипторинок`,
        meta_description: `Аналіз показника ${verifiedData.name} (${verifiedData.value}) за ${formattedObservationDate} та його впливу на ліквідність і крипторинок.`,
        content: ukrainianContent
      }
    },
    translationStatus: {
      ru: russianContent ? 'available' : 'unavailable',
      ua: ukrainianContent ? 'available' : 'unavailable'
    }
  };

  await saveDriverArticle(store, articlePayload);

  await markDriverProcessed(store, state, current);

  return {
    triggered: true,
    reason: check.reason,
    current
  };
}

export async function runDriverCheck(externalStore = null) {
  const store = externalStore || getDriversStore(false);
  const state = await readDriverState(store);
  const results = [];

  for (const driverCfg of MACRO_DRIVERS) {
    const res = await processSingleDriver(store, state, driverCfg);
    results.push(res);
  }

  const triggeredItems = results.filter((r) => r.triggered);

  return {
    triggered: triggeredItems.length > 0,
    triggeredCount: triggeredItems.length,
    results
  };
}

export default async () => {
  try {
    const result = await runDriverCheck();
    return new Response(JSON.stringify({ success: true, result }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Ошибка в market-drivers:', error.message);
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

if (process.argv[1] && process.argv[1].endsWith('market-drivers.js')) {
  const store = getDriversStore(Boolean(process.env.CI));
  runDriverCheck(store)
    .then((res) => {
      console.log('Готово:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Ошибка запуска из CLI:', err.message);
      process.exit(1);
    });
}