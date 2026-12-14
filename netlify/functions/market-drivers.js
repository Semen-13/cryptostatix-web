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

  const factSheet = {
    indicatorName: verifiedData.name,
    indicatorCode: verifiedData.code,
    seriesId: verifiedData.seriesId,
    observationDate: verifiedData.observationDate,
    fetchedAtUtc: verifiedData.updatedAt,
    actualValue: verifiedData.value,
    previousValue: verifiedData.previous,
    changeAbsolute: verifiedData.changeAbs,
    changePercent: verifiedData.changePct,
    cryptoContext: cryptoContext || 'Unavailable'
  };

  const englishPrompt = `
Write a concise, authoritative cryptocurrency market analysis article triggered by a new US macroeconomic release: ${verifiedData.name} (${verifiedData.code}).

Use ONLY the verified data below:
${JSON.stringify(factSheet, null, 2)}

Strict factual & formatting rules:
- Use the exact numbers from the JSON above (actualValue, previousValue, changeAbsolute, changePercent, and cryptoContext if present).
- Do NOT invent consensus forecasts, Fed officials' quotes, or news events that are not in the JSON.
- Explain clearly how this US macro reading affects USD liquidity, interest rate expectations, and crypto market risk appetite.
- Mention the observationDate and fetchedAtUtc timestamp so readers know this is a fresh data-driven update.
- CRITICAL FORMATTING RULE: Do NOT use <h1> or <h2> at the beginning. Start directly with the first paragraph using a <p> tag. Use clean HTML (<p>, <ul>, <li>, <strong>, <h3>) without markdown code blocks like \`\`\`html.
- End with a short <p> disclaimer noting this is informational analysis and not financial advice.
  `.trim();

  let englishContent = '';

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const responseEn = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model: 'openrouter/free',
          messages: [
            {
              role: 'system',
              content: 'You are a senior crypto macro analyst for CryptoStatix. Rely strictly on the supplied JSON figures. Never fabricate numbers or forecasts. Output ONLY raw HTML starting with <p>.'
            },
            { role: 'user', content: englishPrompt }
          ],
          temperature: 0.35,
          max_tokens: 2500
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
      const cleaned = raw
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/```html/gi, '')
        .replace(/```/g, '')
        .trim();

      if (cleaned && cleaned.length >= 150) {
        englishContent = cleaned;
        break;
      }
      console.warn(`Пустой/короткий ответ EN (${attempt}/3)`);
    } catch (err) {
      console.warn(`Ошибка генерации EN (${attempt}/3):`, err.response?.data || err.message);
    }

    if (attempt < 3) await sleep(3000);
  }

  if (!englishContent) {
    throw new Error('Failed to generate English market driver article after 3 attempts');
  }

  if (!englishContent.includes(String(verifiedData.value))) {
    throw new Error(`Number guardrail failed: actual value ${verifiedData.value} missing in EN article`);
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

async function translateDriverArticle(englishContent, targetLanguage, fallbackToEnglish = false) {
  const openRouterApiKey = process.env.OPENROUTER_API_KEY;
  if (!openRouterApiKey) {
    throw new Error('OPENROUTER_API_KEY is missing');
  }

  const systemPrompt = `You are a professional crypto and macro translator. Translate the provided English HTML text into professional ${targetLanguage}. Preserve every HTML tag, number, price, percentage, ticker, date, and market fact exactly; do not add, remove, or recalculate any. Output ONLY the translated HTML string. Do NOT include markdown code blocks, introductory phrases, analysis, or thinking process. Start directly with the HTML tags and complete the entire text without cutting off.`;

  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      await sleep(3000);
      console.log(`Перевод на ${targetLanguage} (попытка ${attempt}/5)...`);

      const res = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model: 'openrouter/free',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: englishContent }
          ],
          temperature: 0.2,
          max_tokens: 4000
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

      const choice = res.data?.choices?.[0];
      const raw = choice?.message?.content || choice?.text || '';
      const cleaned = raw
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/```html/gi, '')
        .replace(/```/g, '')
        .trim();

      const isCutOff = choice?.finish_reason === 'length';
      const endsWithHtmlTag = /<\/(p|ul|ol|li|div|h[3-6])>$/i.test(cleaned);

      if (cleaned && cleaned.length >= 100 && !isCutOff && endsWithHtmlTag) {
        console.log(`Перевод на ${targetLanguage} готов.`);
        return cleaned;
      }

      console.warn(`Повтор перевода на ${targetLanguage} (finish_reason: ${choice?.finish_reason})`);
    } catch (err) {
      console.warn(`Ошибка перевода на ${targetLanguage} (${attempt}/5):`, err.response?.data || err.message);
    }
  }

  if (fallbackToEnglish) {
    console.warn(`Фолбэк на английский текст для ${targetLanguage}.`);
    return englishContent;
  }

  throw new Error(`Failed to translate article to ${targetLanguage} after 5 attempts`);
}

async function saveDriverArticle(store, articlePayload) {
  if (!store) {
    throw new Error('Netlify Blobs store is required to save market driver article');
  }

  await store.setJSON('latest', articlePayload);
  await store.setJSON(`history/${articlePayload.eventId}`, articlePayload);
  console.log(`Статья драйвера сохранена в Blobs: latest и history/${articlePayload.eventId}`);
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
  const englishContent = await generateEnglishDriverArticle(verifiedData, cryptoContext);

  console.log('EN статья сгенерирована, длина:', englishContent.length);

  await sendDriverToTelegram(
    englishContent,
    verifiedData.code,
    verifiedData.value,
    verifiedData.observationDate
  );

  const russianContent = await translateDriverArticle(englishContent, 'Russian', false);
  const ukrainianContent = await translateDriverArticle(englishContent, 'Ukrainian', true);

  const articlePayload = {
    code: verifiedData.code,
    name: verifiedData.name,
    seriesId: verifiedData.seriesId,
    eventId: verifiedData.eventId,
    observationDate: verifiedData.observationDate,
    metrics: verifiedData,
    cryptoContext,
    timestamp: new Date().toISOString(),
    translations: {
      en: {
        title: `${verifiedData.name} Update (${verifiedData.observationDate}): Crypto Market Impact`,
        meta_description: `Data-driven analysis of ${verifiedData.name} (${verifiedData.value}) on ${verifiedData.observationDate} and its implications for crypto liquidity and risk appetite.`,
        content: englishContent
      },
      ru: {
        title: `Обновление ${verifiedData.name} (${verifiedData.observationDate}): влияние на крипторынок`,
        meta_description: `Разбор показателя ${verifiedData.name} (${verifiedData.value}) за ${verifiedData.observationDate} и его влияния на ликвидность и крипторынок.`,
        content: russianContent
      },
      ua: {
        title: `Оновлення ${verifiedData.name} (${verifiedData.observationDate}): вплив на крипторинок`,
        meta_description: `Аналіз показника ${verifiedData.name} (${verifiedData.value}) за ${verifiedData.observationDate} та його впливу на ліквідність і крипторинок.`,
        content: ukrainianContent
      }
    }
  };

  await saveDriverArticle(store, articlePayload);

  state.drivers = {
    ...state.drivers,
    [current.code]: {
      lastValue: Number(current.value),
      lastEventId: current.eventId || `${current.code}_${current.value}`,
      lastCheckedAt: new Date().toISOString()
    }
  };

  await saveDriverState(store, state);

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