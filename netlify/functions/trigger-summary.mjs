import { runSummaryCollection } from "./_collect-summary.mjs";

export default async (request) => {
  try {
    const url = new URL(request.url);
    const key = url.searchParams.get("key") || request.headers.get("x-trigger-key");
    const expectedKey = process.env.SUMMARY_TRIGGER_KEY;

    if (expectedKey && key !== expectedKey) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    }

    const result = await runSummaryCollection();
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err.message }),
      {
        status: 500,
        headers: { "content-type": "application/json; charset=utf-8" },
      }
    );
  }
};