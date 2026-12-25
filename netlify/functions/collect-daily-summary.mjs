import { runSummaryCollection } from "./_collect-summary.mjs";

export default async () => {
  const result = await runSummaryCollection();
  return new Response(JSON.stringify(result), {
    status: 200,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
};

export const config = {
  schedule: "0 7 * * *",
};