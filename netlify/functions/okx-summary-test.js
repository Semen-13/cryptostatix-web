const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchOkxWithRetry(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "user-agent": "Mozilla/5.0",
          accept: "application/json",
        },
      });
      const text = await res.text();
      let parsed = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }

      const okxCode = parsed?.code ?? null;
      const isRateLimited = res.status === 429 || okxCode === "50011";

      if (isRateLimited && attempt < retries) {
        await sleep(600 * (attempt + 1));
        continue;
      }

      return {
        ok: res.ok && (okxCode === null || okxCode === "0"),
        status: res.status,
        okxCode,
        attempts: attempt + 1,
        data: parsed?.data ?? text.slice(0, 220),
      };
    } catch (err) {
      if (attempt < retries) {
        await sleep(600 * (attempt + 1));
        continue;
      }
      return {
        ok: false,
        status: 0,
        okxCode: null,
        attempts: attempt + 1,
        error: String(err?.message || err),
      };
    }
  }
}

export default async function handler() {
  const spot = await fetchOkxWithRetry(
    "https://www.okx.com/api/v5/market/ticker?instId=BTC-USDT"
  );
  await sleep(300);

  const oi = await fetchOkxWithRetry(
    "https://www.okx.com/api/v5/public/open-interest?instId=BTC-USDT-SWAP"
  );
  await sleep(300);

  const ls = await fetchOkxWithRetry(
    "https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio?ccy=BTC&period=1H"
  );

  const payload = {
    source: "okx",
    timestamp: new Date().toISOString(),
    spot,
    oi,
    ls,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=60, s-maxage=120",
    },
  });
}