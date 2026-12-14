import { getStore } from '@netlify/blobs';

function getDriversStore() {
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_AUTH_TOKEN;
  const hasNetlifyContext = Boolean(
    process.env.NETLIFY_BLOBS_CONTEXT || globalThis.netlifyBlobsContext
  );

  if (siteID && token) {
    return getStore({ name: 'market-drivers', siteID, token });
  }

  if (hasNetlifyContext) {
    return getStore('market-drivers');
  }

  throw new Error('Netlify Blobs context is not configured');
}

export default async function handler(request) {
  if (request.method !== 'GET') {
    return new Response(JSON.stringify({ success: false, error: 'Method Not Allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json; charset=utf-8', Allow: 'GET' }
    });
  }

  try {
    const store = getDriversStore();
    const article = await store.get('latest', { type: 'json' });
    if (!article) {
      return new Response(JSON.stringify({ success: false, error: 'Market drivers article not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }

    return new Response(JSON.stringify({ success: true, article }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  } catch (error) {
    console.error('Market drivers latest read error:', error);
    return new Response(JSON.stringify({ success: false, error: 'Unable to read market drivers from Netlify Blobs' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }
}
