import { getStore } from "@netlify/blobs";

const CORS_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "*",
  "cache-control": "public, max-age=300",
};

export default async (request) => {
  try {
    const url = new URL(request.url);
    const coin = (url.searchParams.get("coin") || "BTCUSDT").toUpperCase();
    const date = url.searchParams.get("date");

    const store = getStore("coin-summaries");

    const meta = (await store.get("meta:latest", { type: "json" })) || {
      dates: [],
      coins: [],
      updatedAt: null,
    };

    const targetDate = date || meta.dates?.[0] || "latest";
    const market =
      (await store.get(`market:${targetDate}`, { type: "json" })) ||
      (await store.get("market:latest", { type: "json" })) ||
      null;

    const snapshot =
      (await store.get(`coin:${coin}:${targetDate}`, { type: "json" })) ||
      (await store.get(`coin:${coin}:latest`, { type: "json" })) ||
      null;

    if (!snapshot) {
      return new Response(
        JSON.stringify({
          error: "Snapshot not found",
          coin,
          date: targetDate,
          availableDates: meta.dates || [],
        }),
        { status: 404, headers: CORS_HEADERS }
      );
    }

    const archive = [];
    const datesToCheck = (meta.dates || []).slice(0, 14);
    const coinsToCheck = meta.coins?.length ? meta.coins : [coin];

    for (const d of datesToCheck) {
      for (const c of coinsToCheck) {
        const item = await store.get(`coin:${c}:${d}`, { type: "json" });
        if (item) {
          archive.push({
            date: d,
            coin: c,
            price: item.price,
            change: item.change,
            rsi: item.rsi,
            funding: item.funding,
          });
        }
      }
    }

    return new Response(
      JSON.stringify({
        coin,
        date: targetDate,
        updatedAt: snapshot.updatedAt || meta.updatedAt || null,
        availableDates: meta.dates || [targetDate],
        market,
        snapshot,
        archive,
      }),
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Failed to read daily report", details: err.message }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
};