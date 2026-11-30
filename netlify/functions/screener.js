// netlify/functions/screener.js

const cache = new Map();
const CACHE_TTL = 15 * 1000; // 15 секунд

const NETWORKS = {
  solana:   { gecko: 'solana',   dexscreener: 'solana',   dextools: 'solana' },
  eth:      { gecko: 'eth',      dexscreener: 'ethereum', dextools: 'ether' },
  base:     { gecko: 'base',     dexscreener: 'base',     dextools: 'base' },
  bsc:      { gecko: 'bsc',      dexscreener: 'bsc',      dextools: 'bnb' },
  ton:      { gecko: 'ton',      dexscreener: 'ton',      dextools: 'ton' },
  arbitrum: { gecko: 'arbitrum', dexscreener: 'arbitrum', dextools: 'arbitrum' }
};

export async function handler(event) {
  const chainKey = (event.queryStringParameters?.chain || 'solana').toLowerCase();
  const net = NETWORKS[chainKey];

  if (!net) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Неподдерживаемая сеть' })
    };
  }

  const cached = cache.get(chainKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'cache', chain: chainKey, pools: cached.data })
    };
  }

  try {
    const headers = { 'Accept': 'application/json;version=20230302' };

    // Берём свежие пулы + трендовые активные пулы, сразу с данными base_token (?include=base_token)
    const [newRes, trendingRes] = await Promise.all([
      fetch(`https://api.geckoterminal.com/api/v2/networks/${net.gecko}/new_pools?page=1&include=base_token`, { headers }),
      fetch(`https://api.geckoterminal.com/api/v2/networks/${net.gecko}/trending_pools?page=1&include=base_token`, { headers })
    ]);

    const newData = await newRes.json();
    const trendingData = await trendingRes.json();

    // Собираем словарь токенов из included (там лежат twitter_handle, telegram_handle, websites)
    const includedTokens = new Map();
    for (const inc of [...(newData.included || []), ...(trendingData.included || [])]) {
      if (inc.type === 'token' && inc.id) {
        includedTokens.set(inc.id, inc.attributes || {});
      }
    }

    // Объединяем пулы без дубликатов по адресу пула
    const seenPools = new Set();
    const rawPools = [];
    for (const item of [...(newData.data || []), ...(trendingData.data || [])]) {
      const addr = item.attributes?.address;
      if (addr && !seenPools.has(addr)) {
        seenPools.add(addr);
        rawPools.push(item);
      }
    }

    const tokenAddresses = new Set();
    const normalizedPools = rawPools.map((item) => {
      const attr = item.attributes;
      const baseTokenId = item.relationships?.base_token?.data?.id || '';
      const tokenAddress = baseTokenId.split('_')[1] || '';
      if (tokenAddress) tokenAddresses.add(tokenAddress);

      const tokenMeta = includedTokens.get(baseTokenId) || {};
      const socials = [];
      const websites = [];

      if (tokenMeta.twitter_handle) {
        socials.push({ type: 'twitter', url: `https://x.com/${tokenMeta.twitter_handle.replace(/^@/, '')}` });
      }
      if (tokenMeta.telegram_handle) {
        socials.push({ type: 'telegram', url: `https://t.me/${tokenMeta.telegram_handle.replace(/^@/, '')}` });
      }
      if (Array.isArray(tokenMeta.websites)) {
        tokenMeta.websites.forEach((u) => {
          if (u) websites.push({ label: 'WEB', url: u });
        });
      }

      const buysH1 = attr.transactions?.h1?.buys || 0;
      const sellsH1 = attr.transactions?.h1?.sells || 0;

      return {
        poolAddress: attr.address,
        tokenAddress,
        name: attr.name,
        dextoolsChain: net.dextools,
        createdAt: attr.pool_created_at,
        ageMinutes: Math.max(0, Math.floor((Date.now() - new Date(attr.pool_created_at).getTime()) / 60000)),
        priceUsd: parseFloat(attr.base_token_price_usd || 0),
        liquidityUsd: parseFloat(attr.reserve_in_usd || 0),
        fdvUsd: parseFloat(attr.fdv_usd || 0),
        volume: {
          m5: parseFloat(attr.volume_usd?.m5 || 0),
          h1: parseFloat(attr.volume_usd?.h1 || 0),
          h24: parseFloat(attr.volume_usd?.h24 || 0),
        },
        priceChange: {
          m5: parseFloat(attr.price_change_percentage?.m5 || 0),
          h1: parseFloat(attr.price_change_percentage?.h1 || 0),
          h24: parseFloat(attr.price_change_percentage?.h24 || 0),
        },
        txnsH1: {
          buys: buysH1,
          sells: sellsH1,
          total: buysH1 + sellsH1
        },
        imageUrl: tokenMeta.image_url || null,
        socials,
        websites
      };
    });

    // Дообогащаем соцсетями из DEX Screener (если у каких-то токенов в GeckoTerminal их не было)
    const allAddresses = Array.from(tokenAddresses);
    const infoMap = new Map();

    for (let i = 0; i < allAddresses.length; i += 30) {
      const batch = allAddresses.slice(i, i + 30).join(',');
      if (!batch) continue;
      try {
        const dexRes = await fetch(`https://api.dexscreener.com/tokens/v1/${net.dexscreener}/${batch}`);
        const dexPairs = await dexRes.json();

        if (Array.isArray(dexPairs)) {
          for (const pair of dexPairs) {
            const addr = pair.baseToken?.address?.toLowerCase();
            if (addr && pair.info && !infoMap.has(addr)) {
              infoMap.set(addr, pair.info);
            }
          }
        }
      } catch (e) {
        console.warn('DEX Screener enrichment skipped:', e.message);
      }
    }

    normalizedPools.forEach((pool) => {
      const info = infoMap.get(pool.tokenAddress.toLowerCase());
      if (info) {
        if (!pool.imageUrl && info.imageUrl) pool.imageUrl = info.imageUrl;
        if (pool.socials.length === 0 && Array.isArray(info.socials)) pool.socials = info.socials;
        if (pool.websites.length === 0 && Array.isArray(info.websites)) pool.websites = info.websites;
      }
    });

    cache.set(chainKey, { timestamp: Date.now(), data: normalizedPools });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'api', chain: chainKey, pools: normalizedPools })
    };

  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Ошибка получения данных скринера', details: error.message })
    };
  }
}