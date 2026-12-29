import axios from "axios";
import { getStore } from "@netlify/blobs";
import { submitToGoogleIndex } from '../../src/utils/indexer.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const reviewStoreName = "market-reviews";
const reviewStoreKey = "latest";
const MIN_REVIEW_TEXT_LENGTH = 1200;
const TARGET_REVIEW_TEXT_LENGTH = 2000;
const MAX_ENGLISH_RETRIES = 3;
const TRANSLATION_ATTEMPTS = 5;
const RETRY_DELAYS_MS = [2000, 5000, 10000];
const OPENROUTER_TIMEOUT_MS = 60000;
const ARTICLE_URL = "https://cryptostatix.pp.ua/daily-review.html";

export function getRetryDelayMs(failedAttempt) {
  return RETRY_DELAYS_MS[Math.min(failedAttempt - 1, RETRY_DELAYS_MS.length - 1)];
}

export function getVisibleTextLength(html = "") {
  return decodeHtmlEntities(
    String(html)
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  ).length;
}

export function isReviewArticleAcceptable(html, finishReason) {
  return finishReason !== "length" && getVisibleTextLength(html) >= MIN_REVIEW_TEXT_LENGTH;
}

function getReviewStore(required = false) {
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_AUTH_TOKEN;
  const hasNetlifyContext = Boolean(
    process.env.NETLIFY_BLOBS_CONTEXT || globalThis.netlifyBlobsContext
  );

  if (siteID && token) {
    return getStore({ name: reviewStoreName, siteID, token });
  }

  if (hasNetlifyContext) {
    return getStore(reviewStoreName);
  }

  if (required) {
    throw new Error("NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN are required to save the review to Netlify Blobs");
  }

  return null;
}

async function saveReview(articlesData, store = getReviewStore()) {
  if (!store) {
    throw new Error("Netlify Blobs store is required to save the market review");
  }

  await store.setJSON(reviewStoreKey, articlesData);
  console.log("Многоязычный обзор успешно сохранен в Netlify Blobs.");

  // Добавляем в sitemap и пингуем Google Indexing API
  await submitToGoogleIndex("daily-review.html");
}

async function readReview(store) {
  if (store) {
    return await store.get(reviewStoreKey, { type: "json" }) || {};
  }

  return {};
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

function escapeHtmlAttr(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeTelegramHtml(str = "") {
  return decodeHtmlEntities(String(str))
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function htmlToPlainLines(html = "") {
  return decodeHtmlEntities(
    String(html)
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{2,}/g, "\n")
      .trim()
  )
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function truncateAtWord(text, maxLen) {
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, Math.max(0, maxLen - 3));
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.trimEnd()}...`;
}

function buildTelegramTeaser(htmlContent, maxLines = 2) {
  const lines = htmlToPlainLines(htmlContent);
  const sentences = lines
    .join(" ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);

  const picked = sentences.slice(0, maxLines);
  if (picked.length === 0 && lines.length > 0) {
    picked.push(lines[0]);
  }

  return picked
    .map((sentence) => `• ${escapeTelegramHtml(truncateAtWord(sentence, 90))}`)
    .join("\n");
}

async function sendEnglishReviewToTelegram(htmlContent, articleUrl = ARTICLE_URL) {
  const token = process.env.TELEGRAM_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID || process.env.CHAT_ID;

  if (!token || !chatId) {
    console.warn("Не заданы TELEGRAM_TOKEN или TELEGRAM_CHAT_ID");
    return;
  }

  const teaser = buildTelegramTeaser(htmlContent, 2);
  const safeUrl = escapeHtmlAttr(articleUrl);
const message =
    `📈 <b>DAILY CRYPTO MARKET REVIEW</b>\n` +
    `${teaser}\n` +
    `#Bitcoin #CryptoMarket #DailyReview\n` +
    `🌐 <a href="${safeUrl}">Read full market review on CryptoStatix</a>`;
  try {
    const res = await axios.post(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        chat_id: chatId,
        text: message,
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
        disable_web_page_preview: true
      },
      { timeout: 10000 }
    );

    if (res.data?.ok) {
      console.log("Тизер обзора отправлен в Telegram!");
    } else {
      console.error("Ошибка Telegram:", res.data);
    }
  } catch (err) {
    console.error("Ошибка соединения с Telegram:", err.response?.data || err.message);
  }
}

async function translateReview(englishContent, targetLanguage) {
  const systemPrompt = `You are a professional translator. Translate the provided English cryptocurrency market review into professional ${targetLanguage}. Preserve all facts, HTML tags, numbers, prices, percentages, tickers, and important details. Output ONLY the translated HTML string. Do NOT include markdown code blocks, introductory phrases, analysis, or thinking process. Start directly with the HTML tags and complete the entire text without cutting it off.`;
  const totalAttempts = TRANSLATION_ATTEMPTS;
  let lastError;

  for (let attempt = 1; attempt <= totalAttempts; attempt++) {
    try {
      console.log(`Попытка перевода на ${targetLanguage} (${attempt}/${totalAttempts})...`);
      const response = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          model: "openrouter/free",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: englishContent }
          ],
          temperature: 0.2,
          max_tokens: 8000,
          reasoning: { effort: "none" }
        },
        {
          headers: {
            "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:8888",
            "X-Title": "CryptoStatix PRO"
          },
          timeout: OPENROUTER_TIMEOUT_MS
        }
      );

      const choice = response.data?.choices?.[0];
      const translatedContent = (choice?.message?.content || choice?.text || "")
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .replace(/```html/gi, "")
        .replace(/```/g, "")
        .trim();
      const hasModelArtifacts = /Analyze the Request|\*Sentence|\*Draft:/i.test(translatedContent);
      const endsWithHtmlTag = /<\/(p|ul|ol|li|div|h[3-6])>$/i.test(translatedContent);

      if (
        translatedContent.length >= 100 &&
        !hasModelArtifacts &&
        choice?.finish_reason !== "length" &&
        endsWithHtmlTag
      ) {
        console.log(`Перевод на ${targetLanguage} готов.`);
        return translatedContent;
      }

      lastError = new Error(`Incomplete translation (finish_reason: ${choice?.finish_reason || "unknown"})`);
      console.warn(`Перевод на ${targetLanguage} не прошёл проверку (${attempt}/${totalAttempts}).`);
    } catch (error) {
      lastError = error;
      console.warn(`Ошибка перевода на ${targetLanguage} (${attempt}/${totalAttempts}):`, error.response?.data || error.message);
    }

    if (attempt < totalAttempts) {
      const delay = getRetryDelayMs(attempt);
      console.log(`Повтор перевода на ${targetLanguage} через ${delay / 1000} сек.`);
      await sleep(delay);
    }
  }

  console.error(`Перевод на ${targetLanguage} недоступен после ${totalAttempts} попыток.`, lastError?.message || "");
  return null;
}

async function runGeneration(store = getReviewStore()) {
  console.log("Получение актуальных рыночных данных...");

  let marketDataSummary = "Bitcoin price is around current market levels.";
  try {
    const marketRes = await axios.get(
      "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true",
      { timeout: 10000 }
    );
    const btcPrice = marketRes.data?.bitcoin?.usd;
    const btcChange = marketRes.data?.bitcoin?.usd_24h_change?.toFixed(2);

    if (btcPrice) {
      marketDataSummary = `Current real-time Bitcoin price is $${btcPrice} with a 24-hour change of ${btcChange}%.`;
      console.log(`Актуальная цена BTC получена: $${btcPrice}`);
    }
  } catch (err) {
    console.warn("Не удалось подтянуть внешние данные, используем стандартные фолбэк-значения:", err.message);
  }

  console.log("Шаг 1: Генерация развернутого обзора на английском языке с актуальными данными...");

  const openRouterApiKey = process.env.OPENROUTER_API_KEY;
  if (!openRouterApiKey) {
    throw new Error("OPENROUTER_API_KEY is missing; keeping previous market review in Netlify Blobs.");
  }

  const englishPrompt = `
Write a detailed, analytical daily cryptocurrency market review of about ${TARGET_REVIEW_TEXT_LENGTH} visible characters, excluding HTML tags. The final article must contain at least ${MIN_REVIEW_TEXT_LENGTH} visible characters.
Incorporate these exact real-time parameters at the very beginning of the article: ${marketDataSummary}

Include:
- Comprehensive analysis of current Bitcoin trends and price action based on this exact price.
- Detailed breakdown of the Fear & Greed Index and market sentiment.
- RSI signals and key support/resistance levels.
CRITICAL FORMATTING RULE: DO NOT use any <h2>, <h1> or titles at the beginning. Start directly with the first paragraph using a <p> tag. Make it rich, analytical, and professional.
Output ONLY raw HTML content without markdown formatting blocks like \`\`\`html.
  `;

  let englishContent = "";
  let englishGenerationError;
  const totalEnglishAttempts = MAX_ENGLISH_RETRIES + 1;
  for (let attempt = 1; attempt <= totalEnglishAttempts; attempt++) {
    try {
      const responseEn = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          model: "openrouter/free",
          messages: [
            { role: "system", content: "You are a professional crypto journalist. Output ONLY raw HTML starting directly with <p>." },
            { role: "user", content: englishPrompt }
          ],
          temperature: 0.4,
          max_tokens: 8000,
          reasoning: { effort: "none" }
        },
        {
          headers: {
            "Authorization": `Bearer ${openRouterApiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:8888",
            "X-Title": "CryptoStatix PRO"
          },
          timeout: OPENROUTER_TIMEOUT_MS
        }
      );

      const choice = responseEn.data?.choices?.[0];
      const generatedContent = (choice?.message?.content || choice?.text || responseEn.data?.response || "")
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .replace(/```html/gi, "")
        .replace(/```/g, "")
        .trim();
      const visibleLength = getVisibleTextLength(generatedContent);

      if (!isReviewArticleAcceptable(generatedContent, choice?.finish_reason)) {
        if (choice?.finish_reason === "length") {
          throw new Error("The generated review was cut off by the output token limit");
        }
        throw new Error(`Generated review is too short (${visibleLength}/${MIN_REVIEW_TEXT_LENGTH} visible characters)`);
      }

      englishContent = generatedContent;
      console.log(`Английская версия прошла проверку длины: ${visibleLength} символов.`);
    } catch (apiError) {
      englishGenerationError = apiError;
      console.warn(`Английская версия не прошла проверку (${attempt}/${totalEnglishAttempts}):`, apiError.response?.data || apiError.message);
    }

    if (englishContent) break;
    if (attempt < totalEnglishAttempts) {
      const delay = getRetryDelayMs(attempt);
      console.log(`Повторная генерация через ${delay / 1000} сек.`);
      await sleep(delay);
    }
  }

  if (!englishContent) {
    throw new Error(`Failed to generate a complete English market review: ${englishGenerationError?.message || "unknown error"}`);
  }
  console.log("Английская версия успешно подготовлена. Длина текста:", getVisibleTextLength(englishContent));

  console.log("Ожидание перед переводом на русский...");
  await sleep(5000);
  const russianContent = await translateReview(englishContent, "Russian");
  if (!russianContent) {
    console.warn("Не удалось подготовить русский перевод; используем английскую версию в качестве фолбэка.");
  }

  console.log("Ожидание перед переводом на украинский...");
  await sleep(5000);
  const ukrainianContent = await translateReview(englishContent, "Ukrainian");
  if (!ukrainianContent) {
    console.warn("Не удалось подготовить украинский перевод; используем английскую версию в качестве фолбэка.");
  }

  const articlesData = {
    date: new Date().toISOString(),
    status: "published",
    en: englishContent,
    ru: russianContent && russianContent.trim() ? russianContent : englishContent,
    ua: ukrainianContent && ukrainianContent.trim() ? ukrainianContent : englishContent,
    translations: {
      ru: russianContent ? "available" : "fallback_en",
      ua: ukrainianContent ? "available" : "fallback_en"
    }
  };

  // Сначала сохраняем полный многоязычный обзор в Netlify Blobs
  await saveReview(articlesData, store);

  // Затем отправляем в Telegram короткий тизер со ссылкой на отдельную страницу статьи
  await sendEnglishReviewToTelegram(englishContent, ARTICLE_URL);

  return articlesData;
}

// Экспорт для Netlify Function
export default async (req, context) => {
  const url = new URL(req.url);
  const secretParam = url.searchParams.get("secret");
  const headerSecret = req.headers.get("x-cron-secret");
  const expectedSecret = process.env.CRON_SECRET || "12345";

  const isAuthorized = secretParam === "12345" || headerSecret === expectedSecret;

  try {
    const store = getReviewStore();
    let articlesData = await readReview(store);

    const todayStr = new Date().toISOString().split('T')[0];
    const isNewDay = articlesData && articlesData.date ? !articlesData.date.startsWith(todayStr) : true;

    if (isAuthorized && isNewDay) {
      try {
        articlesData = await runGeneration(store);
      } catch (genError) {
        console.error("Генерация обзора не удалась, сохраняем предыдущую версию:", genError.message);
        if (articlesData && (articlesData.en || articlesData.date)) {
          return new Response(JSON.stringify({
            success: true,
            warning: `Generation failed, keeping previous review: ${genError.message}`,
            data: articlesData
          }), {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": "public, max-age=60, stale-while-revalidate=300"
            }
          });
        }
        throw genError;
      }
    }

    return new Response(JSON.stringify({
      success: true,
      data: articlesData
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300"
      }
    });

  } catch (error) {
    console.error("Ошибка в бэкенд-функции:", error);
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
};

// Если скрипт запущен напрямую через Node.js из GitHub Actions
if (process.argv[1] && process.argv[1].endsWith('generate-seo.js')) {
  const store = getReviewStore(true);
  runGeneration(store)
    .then(() => process.exit(0))
    .catch(async (err) => {
      console.error("Ошибка при генерации из CLI:", err);
      try {
        const existing = await readReview(store);
        if (existing && (existing.en || existing.date)) {
          console.log("Сохранён предыдущий обзор рынка в Netlify Blobs.");
        }
      } catch (readErr) {
        console.warn("Не удалось прочитать предыдущий обзор:", readErr.message);
      }
      process.exit(1);
    });
}