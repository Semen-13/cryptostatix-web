import { getStore } from '@netlify/blobs';

function getTrendStore() {
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_AUTH_TOKEN;
  const hasNetlifyContext = Boolean(
    process.env.NETLIFY_BLOBS_CONTEXT || globalThis.netlifyBlobsContext
  );

  if (siteID && token) {
    return getStore({ name: 'trending-topics', siteID, token });
  }

  if (hasNetlifyContext) {
    return getStore('trending-topics');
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
    const store = getTrendStore();
    const data = await store.get('latest', { type: 'json' });
    if (!data) {
      return new Response(JSON.stringify({ success: false, error: 'Topic not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }

    return new Response(JSON.stringify({ success: true, data }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  } catch (error) {
    console.error('Trending topic latest read error:', error);
    return new Response(JSON.stringify({ success: false, error: 'Unable to read trending topic from Netlify Blobs' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }
}