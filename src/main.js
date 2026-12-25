import './style.css'


/** * 2. ДАННЫЕ КРИПТОВАЛЮТ (TICKER)
 */
const coinIds = ['bitcoin', 'ethereum', 'tether', 'binancecoin', 'ripple', 'solana', 'cardano'];
const coinList = [
  { name: 'BTC', id: 'bitcoin' },
  { name: 'ETH', id: 'ethereum' },
  { name: 'USDT', id: 'tether' },
  { name: 'BNB', id: 'binancecoin' },
  { name: 'XRP', id: 'ripple' },
  { name: 'SOL', id: 'solana' },
  { name: 'ADA', id: 'cardano' }
];

async function updatePrices() {
  const tickerBox = document.getElementById('ticker-box');
  const tickerBoxCopy = document.getElementById('ticker-box-copy');
  if (!tickerBox || !tickerBoxCopy) return;

  try {
    const response = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${coinIds.join(',')}&vs_currencies=usd&include_24hr_change=true`);
    const data = await response.json();

    let htmlContent = '';
    coinList.forEach(coin => {
      const coinData = data[coin.id];
      if (!coinData) return;
      const price = coinData.usd;
      const change = coinData.usd_24h_change.toFixed(2);
      const changeClass = change >= 0 ? 'price-up' : 'price-down';
      const symbol = change >= 0 ? '+' : '';
      const formattedPrice = price < 1 ? price.toFixed(4) : price.toLocaleString();

      htmlContent += `
          <span class="coin">
            <span class="dot"></span>
            <span class="coin-name">${coin.name}</span> $${formattedPrice} 
            <small class="${changeClass}">${symbol}${change}%</small>
          </span>`;
    });

    tickerBox.innerHTML = htmlContent;
    tickerBoxCopy.innerHTML = htmlContent;
  } catch (error) {
    console.error("Ticker Error:", error);
  }
}
setInterval(updatePrices, 60000);
updatePrices();

let latestMarketDriversArticle = null;

const marketDriversMessages = {
  ENG: {
    loading: 'Loading the latest market drivers analysis...',
    unavailable: 'No market drivers article is available yet.',
    articleUnavailable: 'There will be no market drivers article today.',
    translationUnavailable: "Today's translation is unavailable. You can read the original in English.",
    viewEnglishOriginal: 'View the English original',
    error: 'Unable to load the market drivers article.',
    updated: 'Updated'
  },
  RUS: {
    loading: 'Загрузка последнего анализа драйверов крипторынка...',
    unavailable: 'Статья о драйверах крипторынка пока недоступна.',
    articleUnavailable: 'Сегодня статьи о драйверах рынка не будет.',
    translationUnavailable: 'Сегодня перевод недоступен. Вы можете прочитать оригинал на английском языке.',
    viewEnglishOriginal: 'Посмотреть оригинал на английском',
    error: 'Не удалось загрузить статью о драйверах крипторынка.',
    updated: 'Обновлено'
  },
  UKR: {
    loading: 'Завантаження останнього аналізу драйверів крипторинку...',
    unavailable: 'Стаття про драйвери крипторинку поки недоступна.',
    articleUnavailable: 'Сьогодні статті про драйвери ринку не буде.',
    translationUnavailable: 'Сьогодні переклад недоступний. Ви можете прочитати оригінал англійською мовою.',
    viewEnglishOriginal: 'Переглянути оригінал англійською',
    error: 'Не вдалося завантажити статтю про драйвери крипторинку.',
    updated: 'Оновлено'
  }
};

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

function formatArticleHtmlDates(html = '') {
  return String(html)
    .replace(
      /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})\b/g,
      (match) => formatUtcDateTime(match)
    )
    .replace(
      /\b\d{4}-\d{2}-\d{2}\b/g,
      (match) => formatObservationDate(match)
    );
}

function renderMarketDriversArticle(languageCode = localStorage.getItem('selectedLanguage') || 'ENG') {
  const container = document.getElementById('market-drivers-article-container');
  if (!container || !latestMarketDriversArticle) return;

  const selectedLanguage = languageCode;
  const language = { ENG: 'en', RUS: 'ru', UKR: 'ua' }[selectedLanguage] || 'en';
  const messages = marketDriversMessages[selectedLanguage] || marketDriversMessages.ENG;
  const translation = latestMarketDriversArticle.translations?.[language];

  if (latestMarketDriversArticle.status === 'unavailable') {
    container.innerHTML = translation?.content || messages.articleUnavailable;
    return;
  }

  if (!translation?.content) {
    const englishTranslation = latestMarketDriversArticle.translations?.en;
    if (language !== 'en' && englishTranslation?.content) {
      const notice = document.createElement('p');
      notice.textContent = messages.translationUnavailable;
      const originalButton = document.createElement('button');
      originalButton.type = 'button';
      originalButton.className = 'review-original-link';
      originalButton.textContent = messages.viewEnglishOriginal;
      originalButton.addEventListener('click', () => renderMarketDriversArticle('ENG'));
      container.replaceChildren(notice, originalButton);
      return;
    }

    container.textContent = messages.unavailable;
    return;
  }

  const title = document.createElement('h3');
  title.textContent = translation.title || latestMarketDriversArticle.name || '';
  const metadata = document.createElement('p');
  metadata.className = 'market-drivers-meta';
  const date = latestMarketDriversArticle.formattedObservationDate
    || formatObservationDate(latestMarketDriversArticle.observationDate);
  const updatedAt = latestMarketDriversArticle.timestamp
    ? formatUtcDateTime(latestMarketDriversArticle.timestamp)
    : '';
  metadata.textContent = [
    latestMarketDriversArticle.code,
    date,
    updatedAt ? `${marketDriversMessages[selectedLanguage]?.updated || marketDriversMessages.ENG.updated}: ${updatedAt}` : ''
  ].filter(Boolean).join(' · ');

  container.replaceChildren(title, metadata);
  const content = document.createElement('div');
  content.className = 'market-drivers-article';
  content.innerHTML = formatArticleHtmlDates(translation.content);
  container.append(content);
}

window.renderMarketDriversArticle = renderMarketDriversArticle;
window.loadMarketDrivers = async function loadMarketDrivers() {
  const container = document.getElementById('market-drivers-article-container');
  if (!container) return;

 const selectedLanguage = localStorage.getItem('selectedLanguage') || 'ENG';
  const messages = marketDriversMessages[selectedLanguage] || marketDriversMessages.ENG;
  container.textContent = messages.loading;

  try {
    const endpoint = window.location.hostname === 'localhost'
      ? 'http://localhost:5174/.netlify/functions/market-drivers-latest'
      : '/.netlify/functions/market-drivers-latest';
    const response = await fetch(endpoint, { cache: 'no-store' });
    const data = await response.json();

    if (response.status === 404) {
      latestMarketDriversArticle = null;
      container.textContent = messages.unavailable;
      return;
    }
    if (!response.ok || !data.success || !data.article) {
      throw new Error(data.error || `Server ${response.status}`);
    }

    latestMarketDriversArticle = data.article;
    renderMarketDriversArticle();
  } catch (error) {
    console.error('Market drivers article error:', error);
    container.textContent = `${messages.error} ${error.message}`;
  }
};

/** * 3. КОНФИГУРАЦИЯ АНАЛИТИКИ
 */
const terminologyTopics = [
  {
    id: 'trend',
    title: { ENG: 'Trend (Up / Down Trend)', RUS: 'Тренд (Up / Down Trend)', UKR: 'Тренд (Up / Down Trend)' },
    text: {
      ENG: 'A sustained directional movement of price upward or downward on a selected timeframe, in which the market consistently updates extremes in the direction of the move.',
      RUS: 'устойчивое направленное движение цены вверх или вниз на выбранном таймфрейме, при котором рынок последовательно обновляет экстремумы в сторону движения.',
      UKR: 'стійкий спрямований рух ціни вгору або вниз на вибраному таймфреймі, за якого ринок послідовно оновлює екстремуми в напрямку руху.'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'An uptrend makes higher highs and higher lows (HH / HL). A downtrend makes lower lows and lower highs (LL / LH).' },
        { label: 'Why it matters', text: 'It identifies the main market direction and helps find entries with the trend during pullbacks.' },
        { label: 'Common confusion', text: 'A few strong candles or a local 5-minute bounce is not a change of the higher-timeframe trend.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'В восходящем тренде каждый новый максимум выше предыдущего (HH), а каждый локальный минимум выше предыдущего (HL). В нисходящем тренде каждый новый минимум ниже предыдущего (LL), а каждый отскок ниже предыдущего максимума (LH).' },
        { label: 'Зачем знать', text: 'Помогает понимать главный вектор рынка на рабочем таймфрейме, искать входы «по ветру» на откатах и не пытаться остановить сильное движение без веской причины.' },
        { label: 'Частая путаница', text: 'Путать одну-две большие свечи или локальный отскок на 5m с разворотом всего тренда.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'У висхідному тренді кожен новий максимум вище попереднього (HH), а кожен локальний мінімум вище попереднього (HL). У низхідному тренді кожен новий мінімум нижче попереднього (LL), а кожен відскок нижче попереднього максимуму (LH).' },
        { label: 'Навіщо знати', text: 'Допомагає розуміти головний напрямок ринку на робочому таймфреймі, шукати входи за трендом на відкатах і не зупиняти сильний рух без вагомої причини.' },
        { label: 'Поширена плутанина', text: 'Сприймати кілька великих свічок або локальний відскок на 5m за розворот усього тренду.' }
      ]
    }
  },
  {
    id: 'range',
    title: { ENG: 'Range / Consolidation', RUS: 'Флэт / Консолидация / Боковик', UKR: 'Флет / Консолідація / Боковик' },
    text: {
      ENG: 'A market state in which price moves horizontally between support and resistance without a clear update of highs and lows.',
      RUS: 'состояние рынка, когда цена движется в горизонтальном коридоре между верхней и нижней границами без выраженного обновления максимумов и минимумов.',
      UKR: 'стан ринку, коли ціна рухається в горизонтальному коридорі між верхньою та нижньою межами без вираженого оновлення максимумів і мінімумів.'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'Price repeatedly reacts to the upper resistance and lower support boundaries, forming a trading range or accumulation/distribution zone.' },
        { label: 'Why it matters', text: 'It helps switch from a trend approach to range trading and avoid expecting a nonstop directional move.' },
        { label: 'Common confusion', text: 'Trading every small break of the range midpoint creates a series of stop-losses on a choppy market.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Цена многократно отбивается от верхней границы (сопротивления) и нижней границы (поддержки), формируя «коробку» или зону накопления/распределения. Внутри боковика хорошо работают сделки от границ внутрь диапазона.' },
        { label: 'Зачем знать', text: 'Помогает вовремя переключаться с трендового подхода на диапазонный и не ждать затяжного безоткатного движения там, где рынок копит силы.' },
        { label: 'Частая путаница', text: 'Пытаться торговать пробой внутри узкого боковика на каждом выходе за середину диапазона и собирать серию стопов на «пиле».' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Ціна багаторазово відбивається від верхньої межі (опору) і нижньої межі (підтримки), утворюючи «коробку» або зону накопичення/розподілу. Всередині боковика добре працюють угоди від меж внутрішнього діапазону.' },
        { label: 'Навіщо знати', text: 'Допомагає своєчасно перейти від трендового підходу до торгівлі в діапазоні й не чекати затяжного руху без відкатів.' },
        { label: 'Поширена плутанина', text: 'Торгувати кожен пробій середини вузького боковика та збирати серію стопів на «пилі».' }
      ]
    }
  },
  {
    id: 'support-resistance',
    title: { ENG: 'Support / Resistance', RUS: 'Уровень поддержки и сопротивления', UKR: 'Рівень підтримки та опору' },
    text: {
      ENG: 'A price area where price previously stopped, reversed, or encountered significant buying or selling interest.',
      RUS: 'ценовые зоны на графике, где в прошлом движение останавливалось, разворачивалось или встречало заметное скопление заявок покупателей или продавцов.',
      UKR: 'цінові зони на графіку, де раніше рух зупинявся, розвертався або зустрічав значне скупчення заявок покупців чи продавців.'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'Support is below price and previously stopped declines. Resistance is above price and previously stopped rallies.' },
        { label: 'Why it matters', text: 'It provides the chart structure for reactions, targets, and logical stop-loss areas.' },
        { label: 'Common confusion', text: 'Drawing dozens of lines on minor 5-minute moves instead of selecting meaningful zones from higher timeframes.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Поддержка — зона ниже текущей цены, где падение ранее тормозилось. Сопротивление — зона выше текущей цены, где рост упирался в продажи.' },
        { label: 'Зачем знать', text: 'Задаёт базовую разметку графика — где искать реакцию цены, куда ставить цели и за какими зонами прятать стоп-лосс.' },
        { label: 'Частая путаница', text: 'Чертить десятки линий на каждом мелком изгибе пятиминутного графика вместо 3–5 заметных зон со старших таймфреймов.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Підтримка — зона нижче поточної ціни, де падіння раніше сповільнювалося. Опір — зона вище поточної ціни, де ріст зустрічав продажі.' },
        { label: 'Навіщо знати', text: 'Задає базову розмітку графіка: де шукати реакцію ціни, куди ставити цілі та за якими зонами ховати стоп-лос.' },
        { label: 'Поширена плутанина', text: 'Креслити десятки ліній на кожному дрібному вигині п’ятихвилинного графіка замість кількох значущих зон зі старших таймфреймів.' }
      ]
    }
  },
  {
    id: 'role-reversal',
    title: { ENG: 'Role Reversal / S&R Flip', RUS: 'Зеркальный уровень', UKR: 'Дзеркальний рівень' },
    text: {
      ENG: 'A level that changes role after a confirmed break: former resistance becomes support, or former support becomes resistance.',
      RUS: 'уровень, который после уверенного пробоя меняет свою роль на противоположную — бывшее сопротивление становится поддержкой, а бывшая поддержка превращается в сопротивление.',
      UKR: 'рівень, який після впевненого пробою змінює свою роль на протилежну: колишній опір стає підтримкою, а колишня підтримка — опором.'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'After resistance is broken upward, price returns to the zone from above and holds it as support.' },
        { label: 'Why it matters', text: 'It provides a clear zone for joining a confirmed move instead of chasing a fast candle.' },
        { label: 'Common confusion', text: 'Calling a level reversed after a weak wick without a close and a meaningful reaction.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Цена пробивает потолок вверх, откатывается к зоне сверху и отталкивается дальше вверх — потолок стал полом.' },
        { label: 'Зачем знать', text: 'Один из понятных ориентиров для присоединения к движению после пробоя без погони за улетевшей свечой.' },
        { label: 'Частая путаница', text: 'Считать уровень зеркальным после слабого прокола одной тенью без закрепления и реакции цены.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Ціна пробиває стелю вгору, відкатується до зони зверху й відштовхується далі вгору — стеля стала підлогою.' },
        { label: 'Навіщо знати', text: 'Один із зрозумілих орієнтирів для приєднання до руху після пробою без погоні за пролетівшою свічкою.' },
        { label: 'Поширена плутанина', text: 'Вважати рівень дзеркальним після слабкого проколу однією тінню без закріплення та реакції ціни.' }
      ]
    }
  },
  {
    id: 'fakeout',
    title: { ENG: 'Fakeout / SFP', RUS: 'Ложный пробой', UKR: 'Хибний пробій' },
    text: {
      ENG: 'A move beyond an obvious level or previous extreme with a rapid return into the prior range.',
      RUS: 'выход цены за очевидный уровень или прошлый максимум/минимум с быстрым возвратом обратно в прежний диапазон.',
      UKR: 'вихід ціни за очевидний рівень або попередній максимум/мінімум із швидким поверненням назад у попередній діапазон.'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'A candle makes a long wick beyond the level and closes back inside the range.' },
        { label: 'Why it matters', text: 'It teaches traders not to enter at the first second of a break and reveals traps around obvious levels.' },
        { label: 'Common confusion', text: 'Confusing a fakeout with a deep retest or entering against it before price returns across the level.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'На графике это длинная тень свечи за уровнем с закрытием обратно внутри диапазона или быстрый возврат следующей свечой.' },
        { label: 'Зачем знать', text: 'Учит не прыгать в пробой на первой секунде прокола и понимать, почему очевидные уровни часто «прокалывают» перед движением.' },
        { label: 'Частая путаница', text: 'Путать ложный пробой с обычным глубоким ретестом или входить против импульса до того, как цена вернулась за уровень.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'На графіку це довга тінь свічки за рівнем із закриттям всередину діапазону або швидке повернення наступною свічкою.' },
        { label: 'Навіщо знати', text: 'Навчає не стрибати в пробій одразу після проколу й розуміти, чому очевидні рівні часто проколюють перед рухом.' },
        { label: 'Поширена плутанина', text: 'Плутати хибний пробій із звичайним глибоким ретестом або входити проти імпульсу до того, як ціна повернулася за рівень.' }
      ]
    }
  },
  {
    id: 'retest',
    title: { ENG: 'Retest', RUS: 'Ретест', UKR: 'Ретест' },
    text: {
      ENG: 'A return to a broken level or range boundary after an impulse move to test whether the new territory is being held.',
      RUS: 'возврат цены к пробитому уровню, границе диапазона или наклонной линии после импульсного выхода для проверки, удерживает ли рынок новую территорию.',
      UKR: 'повернення ціни до пробитого рівня, межі діапазону або похилої лінії після імпульсного виходу для перевірки, чи утримує ринок нову територію.'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'After resistance is broken upward, price returns to the broken zone and holds before continuing higher.' },
        { label: 'Why it matters', text: 'It offers a calmer second entry opportunity and helps filter false breaks.' },
        { label: 'Common confusion', text: 'Waiting for every break to retest; strong news or trend moves may continue without a return.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'После пробоя сопротивления вверх цена делает спокойный откат к границе пробитой зоны, встречает покупателей и продолжает рост.' },
        { label: 'Зачем знать', text: 'Дает второй, более спокойный шанс войти в движение и отфильтровать ложные пробои.' },
        { label: 'Частая путаница', text: 'Ждать ретест абсолютно каждого пробоя — на сильном новостном или трендовом импульсе цена может уйти без возврата.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Після пробою опору вгору ціна робить спокійний відкат до межі пробитої зони, зустрічає покупців і продовжує зростання.' },
        { label: 'Навіщо знати', text: 'Дає другий, спокійний шанс увійти в рух і відфільтрувати хибні пробої.' },
        { label: 'Поширена плутанина', text: 'Чекати ретест абсолютно кожного пробою — на сильному новинному або трендовому імпульсі ціна може піти без повернення.' }
      ]
    }
  },
  {
    id: 'structure-break',
    title: { ENG: 'Break of Structure / Change of Character', RUS: 'Слом структуры', UKR: 'Злам структури' },
    text: {
      ENG: 'A point where price breaks the previous sequence of highs and lows, confirming trend continuation or the first sign of reversal.',
      RUS: 'момент на графике, когда цена нарушает прежнюю последовательность максимумов и минимумов — либо подтверждает продолжение тренда (BOS), либо подаёт первый сигнал о смене направления (CHoCH).',
      UKR: 'момент на графіку, коли ціна порушує попередню послідовність максимумів і мінімумів — або підтверджує продовження тренду (BOS), або подає перший сигнал про зміну напрямку (CHoCH).'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'BOS confirms continuation by breaking a previous significant high or low. CHoCH shows the first potential reversal after the market breaks its recent opposing swing.' },
        { label: 'Why it matters', text: 'It helps see when the previous chart scenario has actually failed instead of guessing from feelings.' },
        { label: 'Common confusion', text: 'Searching for a global reversal on 1–5 minute charts while the higher-timeframe trend remains strong.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'BOS в восходящем тренде обновляет предыдущий значимый максимум. CHoCH после повышающихся минимумов ломает последний опорный минимум и является первым признаком разворота.' },
        { label: 'Зачем знать', text: 'Помогает объективно видеть, когда прежний сценарий на графике действительно сломан.' },
        { label: 'Частая путаница', text: 'Искать слом структуры на 1m–5m посреди сильного дневного тренда и принимать локальную коррекцию за глобальный разворот.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'BOS у висхідному тренді оновлює попередній значущий максимум. CHoCH після підвищувальних мінімумів пробиває останній опорний мінімум і є першим ознакою розвороту.' },
        { label: 'Навіщо знати', text: 'Допомагає об’єктивно бачити, коли попередній сценарій на графіку справді зламано.' },
        { label: 'Поширена плутанина', text: 'Шукати злам структури на 1m–5m посеред сильного денного тренду й приймати локальну корекцію за глобальний розворот.' }
      ]
    }
  },
  {
    id: 'impulse-pullback',
    title: { ENG: 'Impulse / Pullback', RUS: 'Импульс и коррекция', UKR: 'Імпульс і корекція' },
    text: {
      ENG: 'The two basic rhythms of a trend: a fast directional impulse and a slower counter-move for unloading and consolidation.',
      RUS: 'два базовых ритма любого тренда — импульс (быстрое движение в сторону основного вектора) и коррекция (более медленный откат против импульса для разгрузки и набора позиций).',
      UKR: 'два базові ритми будь-якого тренду — імпульс (швидкий рух у напрямку основного вектора) і корекція (повільніший відкат проти імпульсу для розвантаження та набору позицій).'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'Impulse candles are large and closed decisively with rising participation; pullback candles are smaller and often overlap with wicks.' },
        { label: 'Why it matters', text: 'It helps distinguish the main move from a temporary correction and choose entry near correction completion.' },
        { label: 'Common confusion', text: 'Selling a strong impulse because one candle is large, or buying at the very end of an impulse before correction begins.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Импульсные свечи крупные, с уверенным закрытием и повышенным объёмом. Коррекционные свечи мельче и могут пересекаться тенями.' },
        { label: 'Зачем знать', text: 'Помогает отличать основное движение от временного отката и выбирать момент входа при завершении коррекции.' },
        { label: 'Частая путаница', text: 'Продавать сильный импульс только потому, что «свеча слишком большая», или покупать в самом конце длинного импульса.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Імпульсні свічки великі, із впевненим закриттям і підвищеним обсягом. Корекційні свічки дрібніші й часто мають перекриття тінями.' },
        { label: 'Навіщо знати', text: 'Допомагає відрізняти основний рух від тимчасового відкату й обирати момент входу після завершення корекції.' },
        { label: 'Поширена плутанина', text: 'Продавати сильний імпульс лише через «занадто велику свічку» або купувати наприкінці довгого імпульсу.' }
      ]
    }
  },
  {
    id: 'squeeze',
    title: { ENG: 'Long / Short Squeeze', RUS: 'Сквиз', UKR: 'Сквіз' },
    text: {
      ENG: 'A rapid, cascading price move caused by forced closure of positions and stop-losses on the opposite side.',
      RUS: 'резкое, лавинообразное движение цены в одну сторону, вызванное принудительным закрытием (стопами и ликвидациями) трейдеров, перегруженных позициями в противоположную сторону.',
      UKR: 'різкий лавиноподібний рух ціни в один бік, спричинений примусовим закриттям (стопами й ліквідаціями) трейдерів, перевантажених позиціями в протилежний бік.'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'A short squeeze moves upward after resistance breaks and short liquidations accelerate buying. A long squeeze moves downward after long liquidations accelerate selling.' },
        { label: 'Why it matters', text: 'It explains sudden vertical candles and the risk of holding an overcrowded position without a stop.' },
        { label: 'Common confusion', text: 'Entering at the top or bottom of a squeeze candle when the liquidation fuel has already been exhausted.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Шорт-сквиз — пробой сопротивления вверх и каскад ликвидаций шортов. Лонг-сквиз — зеркальный пролив вниз на закрытиях лонгов.' },
        { label: 'Зачем знать', text: 'Объясняет природу внезапных «вертикальных» свечей в крипте и напоминает, почему опасно стоять без стопа в переполненной стороне.' },
        { label: 'Частая путаница', text: 'Входить на самой вершине или низине сквизовой свечи, когда топливо уже закончилось.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Шорт-сквіз — пробій опору вгору та каскад ліквідацій шортів. Лонг-сквіз — дзеркальне падіння вниз на закриттях лонгів.' },
        { label: 'Навіщо знати', text: 'Пояснює природу раптових «вертикальних» свічок у крипті та нагадує, чому небезпечно тримати позицію без стопу.' },
        { label: 'Поширена плутанина', text: 'Входити на вершині або дні сквізової свічки, коли паливо вже вичерпано.' }
      ]
    }
  },
  {
    id: 'timeframe',
    title: { ENG: 'Timeframe', RUS: 'Таймфрейм', UKR: 'Таймфрейм' },
    text: {
      ENG: 'The time period that forms one candle and the scale used to assess the market.',
      RUS: 'временной интервал, за который формируется одна свеча на графике (1m, 15m, 1h, 4h, 1D, 1W), и одновременно масштаб оценки рынка.',
      UKR: 'часовий інтервал, за який формується одна свічка на графіку (1m, 15m, 1h, 4h, 1D, 1W), і одночасно масштаб оцінки ринку.'
    },
    details: {
      ENG: [
        { label: 'Main hierarchy rule', text: 'The higher timeframe defines the primary trend and key zones. The lower timeframe is used only for entry and stop placement.' },
        { label: 'Typical use', text: 'Scalping: 15m–1h context, 5m chart, 1m entry. Intraday: 4h–1D context, 1h chart, 5–15m entry. Swing: 1D–1W context, 4h chart, 1h entry.' },
        { label: 'Common confusion', text: 'Watching 1–5 minute charts and panic-selling a weekly or swing position during an ordinary short-term pullback.' }
      ],
      RUS: [
        { label: 'Главное правило иерархии', text: 'Старший таймфрейм задаёт основной тренд, ключевые уровни и запас хода, а младший нужен для точной точки входа и короткого стопа.' },
        { label: 'Привязка к стилю торговли', text: 'Скальпинг: фон 15m–1h, рабочий график 5m, вход 1m. Интрадей: фон 4h–1D, рабочий график 1h, вход 5m–15m. Свинг: фон 1D–1W, рабочий график 4h, вход 1h.' },
        { label: 'Частая путаница', text: 'Искать позиционную или свинговую сделку по пятиминутному графику и паниковать на обычном откате.' }
      ],
      UKR: [
        { label: 'Головне правило ієрархії', text: 'Старший таймфрейм задає основний тренд, ключові рівні та запас ходу, а молодший потрібен для точної точки входу й короткого стопу.' },
        { label: 'Прив’язка до стилю торгівлі', text: 'Скальпінг: фон 15m–1h, робочий графік 5m, вход 1m. Інтрадей: фон 4h–1D, робочий графік 1h, вход 5m–15m. Свінг: фон 1D–1W, робочий графік 4h, вход 1h.' },
        { label: 'Поширена плутанина', text: 'Шукати позиційну або свінгову угоду за п’ятихвилинним графіком і панікувати під час звичайного відкату.' }
      ]
    }
  },
  {
    id: 'volatility',
    title: { ENG: 'Volatility', RUS: 'Волатильность', UKR: 'Волатильність' },
    text: {
      ENG: 'The degree of price variability over a selected period: how widely and quickly the price moves up and down.',
      RUS: 'степень изменчивости цены актива за определённый отрезок времени — насколько широко и быстро цена колеблется вверх и вниз.',
      UKR: 'ступінь змінності ціни активу за визначений відрізок часу — наскільки широко і швидко ціна коливається вгору та вниз.'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'Low volatility produces short candles and a narrow range. High volatility produces long candles, large wicks, and sharp moves.' },
        { label: 'Why it matters', text: 'Higher volatility usually requires a wider stop and smaller position size to preserve the same dollar risk.' },
        { label: 'Common confusion', text: 'Using the same position size and stop distance on a volatile altcoin as on a calm large-cap asset.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'При низкой волатильности свечи короткие. При высокой — длинные с большими тенями и резкими прострелами.' },
        { label: 'Зачем знать', text: 'Помогает подстраивать размер позиции, дистанцию стопа и выбор стратегии под характер монеты.' },
        { label: 'Частая путаница', text: 'Заходить в высоковолатильный альткоин тем же объёмом и с таким же коротким стопом, как на спокойном рынке.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'За низької волатильності свічки короткі. За високої — довгі з великими тінями й різкими проколами.' },
        { label: 'Навіщо знати', text: 'Допомагає підлаштовувати розмір позиції, дистанцію стопу та вибір стратегії під характер монети.' },
        { label: 'Поширена плутанина', text: 'Входити у високоволатильний альткоїн тим самим обсягом і з таким самим коротким стопом, як на спокійному ринку.' }
      ]
    }
  },
  {
    id: 'risk-reward',
    title: { ENG: 'Risk / Reward Ratio (R:R)', RUS: 'Соотношение риск/прибыль', UKR: 'Співвідношення ризик/прибуток' },
    text: {
      ENG: 'The proportion between the potential loss to the stop-loss and the potential profit to the take-profit.',
      RUS: 'пропорция между потенциальным убытком в сделке (дистанцией до стоп-лосса, принятой за 1R) и потенциальной прибылью до цели (тейк-профита).',
      UKR: 'пропорція між потенційним збитком в угоді (відстанню до стоп-лосу, прийнятою за 1R) і потенційним прибутком до цілі (тейк-профиту).'
    },
    details: {
      ENG: [
        { label: 'How it works', text: 'If stop-loss is $50 (1R) and the target is $150, the R:R ratio is 1:3.' },
        { label: 'Why it matters', text: 'With 1:3, even a 35–40% win rate can remain profitable over a sufficient sample.' },
        { label: 'Common confusion', text: 'Creating an artificial 1:5 by placing a tiny stop inside noise or a target behind unrealistic resistance.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Если стоп-лосс составляет $50 (1R), а цель — $150, соотношение равно 1:3.' },
        { label: 'Зачем знать', text: 'Главный фильтр качества сделки — помогает отсеивать входы, где риск больше или равен потенциальной награде.' },
        { label: 'Частая путаница', text: 'Искусственно рисовать красивое 1:5, ставя крошечный стоп в зоне рыночного шума или цель за реальные уровни сопротивления.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Якщо стоп-лос становить $50 (1R), а ціль — $150, співвідношення дорівнює 1:3.' },
        { label: 'Навіщо знати', text: 'Головний фільтр якості угоди — допомагає відсіювати входи, де ризик більший або дорівнює потенційній винагороді.' },
        { label: 'Поширена плутанина', text: 'Штучно малювати гарне 1:5, ставлячи крихітний стоп у зоні ринкового шуму або ціль за реальні рівні опору.' }
      ]
    }
  },
  {
    id: 'entry-sl-tp',
    title: { ENG: 'Entry / Stop-Loss / Take-Profit', RUS: 'Точка входа, Стоп-лосс и Тейк-профит', UKR: 'Точка входу, Стоп-лос і Тейк-профіт' },
    text: {
      ENG: 'The three core elements of a trading plan: entry price, loss-cancellation point, and planned profit target.',
      RUS: 'три базовых параметра торгового плана: цена открытия позиции (Entry), цена принудительной фиксации убытка (Stop-Loss) и цена фиксации запланированной прибыли (Take-Profit).',
      UKR: 'три базові параметри торгового плану: ціна відкриття позиції (Entry), ціна примусової фіксації збитку (Stop-Loss) і ціна фіксації запланованого прибутку (Take-Profit).'
    },
    details: {
      ENG: [
        { label: 'How it works', text: 'A complete plan defines entry, invalidation level, and target before opening the position.' },
        { label: 'Why it matters', text: 'It turns reactive trading into a managed process with predefined outcomes.' },
        { label: 'Common confusion', text: 'Entering with no clear exit and deciding “where to exit later” while emotions distort judgment.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Полноценный план задаёт все три точки до нажатия кнопки. Тейк-профит часто разбивают на несколько частей.' },
        { label: 'Зачем знать', text: 'Превращает торговлю из спонтанной реакции в управляемый процесс с заранее известным исходом.' },
        { label: 'Частая путаница', text: 'Входить в сделку с мыслью «посмотрю по ситуации, где выйти» — в моменте эмоции заставляют рано резать прибыль и пересиживать убыток.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Повноцінний план задає всі три точки до натискання кнопки. Тейк-профіт часто розбивають на кілька частин.' },
        { label: 'Навіщо знати', text: 'Перетворює торгівлю зі спонтанної реакції на контрольований процес із наперед відомим результатом.' },
        { label: 'Поширена плутанина', text: 'Входити в угоду з думкою «подивлюся за ситуацією, де виходити» — емоції змушують рано фіксувати прибуток і тримати збиток.' }
      ]
    }
  },
  {
    id: 'breakeven',
    title: { ENG: 'Breakeven (BE)', RUS: 'Безубыток', UKR: 'Беззбитковість' },
    text: {
      ENG: 'Moving the stop-loss to entry price after the position has moved sufficiently in profit, including fees.',
      RUS: 'перевод стоп-лосса в цену открытия позиции (с учётом комиссий) после того, как цена прошла достаточное расстояние в сторону прибыли.',
      UKR: 'переведення стоп-лосу в ціну відкриття позиції (з урахуванням комісій) після того, як ціна пройшла достатню відстань у бік прибутку.'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'After price moves 1R–1.5R toward the target and holds, the stop is moved to entry, so the trade can close at zero or continue profitably.' },
        { label: 'Why it matters', text: 'It reduces psychological pressure and protects existing favorable movement.' },
        { label: 'Common confusion', text: 'Moving to breakeven too early, before the position has enough room to clear normal market noise.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Например, цена прошла 1R–1.5R к цели и закрепилась — трейдер подтягивает стоп к цене входа.' },
        { label: 'Зачем знать', text: 'Помогает снижать психологическую нагрузку и защищать уже заработанное преимущество.' },
        { label: 'Частая путаница', text: 'Переводить стоп в безубыток слишком рано и выбиваться в ноль до основного движения к цели.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Наприклад, ціна пройшла 1R–1.5R до цілі й закріпилася — трейдер підтягує стоп до ціни входу.' },
        { label: 'Навіщо знати', text: 'Допомагає знижувати психологічне навантаження й захищати вже зароблену перевагу.' },
        { label: 'Поширена плутанина', text: 'Переводити стоп у беззбитковість занадто рано й виходити в нуль до основного руху до цілі.' }
      ]
    }
  },
  {
    id: 'drawdown',
    title: { ENG: 'Drawdown', RUS: 'Просадка', UKR: 'Просадка' },
    text: {
      ENG: 'A decline of account capital from a local high to a subsequent low as a result of losses or an unsuccessful period.',
      RUS: 'снижение капитала торгового счёта от его локального максимума до последующего минимума в результате серии убыточных сделок или неудачного периода.',
      UKR: 'зниження капіталу торгового рахунку від локального максимуму до наступного мінімуму внаслідок серії збиткових угод або невдалого періоду.'
    },
    details: {
      ENG: [
        { label: 'How it works', text: 'If capital rises to $1,000 and then falls to $850, the drawdown is 15%. A 10% loss requires an 11.1% gain to recover; a 50% loss requires 100%.' },
        { label: 'Why it matters', text: 'Drawdown control determines recovery speed and the survival of the trading account.' },
        { label: 'Common confusion', text: 'Trying to recover losses by sharply increasing position size or leverage.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Если счёт вырос до $1 000, затем опустился до $850 и позже восстановился, максимальная просадка составила 15%. После потери 10% нужно заработать 11.1%, а после потери 50% — уже 100%.' },
        { label: 'Зачем знать', text: 'Помогает воспринимать серию минусов как естественную часть статистики и контролировать глубину восстановления счёта.' },
        { label: 'Частая путаница', text: 'Пытаться отыграть просадку резким увеличением объёма или плеча и превращать рабочую просадку в критическую потерю депозита.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Якщо рахунок зріс до $1 000, потім опустився до $850 і відновився, максимальна просадка становила 15%. Після втрати 10% потрібно заробити 11.1%, а після втрати 50% — уже 100%.' },
        { label: 'Навіщо знати', text: 'Допомагає сприймати серію мінусів як природну частину статистики й контролювати глибину відновлення рахунку.' },
        { label: 'Поширена плутанина', text: 'Намагатися відіграти просадку різким збільшенням обсягу або плеча та перетворювати робочу просадку на критичну втрату депозиту.' }
      ]
    }
  }
];

/*
const duplicateTerminologyBlock = [
  {
    id: 'range',
    title: { ENG: 'Range / Consolidation', RUS: 'Флэт / Консолидация / Боковик', UKR: 'Флет / Консолідація / Боковик' },
    text: {
      ENG: 'A market state in which price moves horizontally between support and resistance without a clear update of highs and lows.',
      RUS: 'состояние рынка, когда цена движется в горизонтальном коридоре между верхней и нижней границами без выраженного обновления максимумов и минимумов.',
      UKR: 'стан ринку, коли ціна рухається в горизонтальному коридорі між верхньою та нижньою межами без вираженого оновлення максимумів і мінімумів.'
    },
    details: {
      ENG: [
        { label: 'How it works', text: 'Price repeatedly reacts to the upper resistance and lower support boundaries, forming a trading range or accumulation/distribution zone.' },
        { label: 'Why it matters', text: 'It helps switch from a trend approach to range trading and avoid expecting a nonstop directional move.' },
        { label: 'Common confusion', text: 'Trading every small break of the range midpoint creates a series of stop-losses on a choppy market.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Цена многократно отбивается от верхней границы (сопротивления) и нижней границы (поддержки), формируя «коробку» или зону накопления/распределения. Внутри боковика хорошо работают сделки от границ внутрь диапазона.' },
        { label: 'Зачем знать', text: 'Помогает вовремя переключаться с трендового подхода на диапазонный и не ждать затяжного безоткатного движения там, где рынок копит силы.' },
        { label: 'Частая путаница', text: 'Пытаться торговать пробой внутри узкого боковика на каждом выходе за середину диапазона и собирать серию стопов на «пиле».' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Ціна багаторазово відбивається від верхньої межі (опору) і нижньої межі (підтримки), утворюючи «коробку» або зону накопичення/розподілу.' },
        { label: 'Навіщо знати', text: 'Допомагає своєчасно перейти від трендового підходу до торгівлі в діапазоні й не чекати затяжного руху без відкатів.' },
        { label: 'Поширена плутанина', text: 'Торгувати кожен пробій середини вузького боковика та збирати серію стопів на «пилі».' }
      ]
    }
  },
  {
    id: 'support-resistance',
    title: { ENG: 'Support / Resistance', RUS: 'Уровень поддержки и сопротивления', UKR: 'Рівень підтримки та опору' },
    text: {
      ENG: 'A price area where price previously stopped, reversed, or encountered significant buying or selling interest.',
      RUS: 'ценовые зоны на графике, где в прошлом движение останавливалось, разворачивалось или встречало заметное скопление заявок покупателей или продавцов.',
      UKR: 'цінові зони на графіку, де раніше рух зупинявся, розвертався або зустрічав значне скупчення заявок покупців чи продавців.'
    },
    details: {
      ENG: [
        { label: 'How it works', text: 'Support is below price and previously stopped declines. Resistance is above price and previously stopped rallies.' },
        { label: 'Why it matters', text: 'It defines chart reaction zones, take-profit targets, and logical stop-loss areas.' },
        { label: 'Common confusion', text: 'Drawing dozens of lines on minor 5-minute moves instead of selecting a few meaningful zones from higher timeframes.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Поддержка — зона ниже текущей цены, где падение ранее тормозилось. Сопротивление — зона выше текущей цены, где рост ранее упирался в продажи.' },
        { label: 'Зачем знать', text: 'Задаёт базовую разметку графика — где логично искать реакцию цены, куда ставить цели и за какими зонами прятать стоп-лосс.' },
        { label: 'Частая путаница', text: 'Чертить десятки линий на каждом мелком изгибе пятиминутного графика вместо 3–5 заметных зон со старших таймфреймов.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Підтримка — зона нижче поточної ціни, де падіння раніше сповільнювалося. Опір — зона вище поточної ціни, де ріст раніше зустрічав продажі.' },
        { label: 'Навіщо знати', text: 'Задає базову розмітку графіка: де логічно шукати реакцію ціни, куди ставити цілі та за якими зонами ховати стоп-лос.' },
        { label: 'Поширена плутанина', text: 'Креслити десятки ліній на кожному дрібному вигині п’ятихвилинного графіка замість кількох значущих зон зі старших таймфреймів.' }
      ]
    }
  },
  {
    id: 'role-reversal',
    title: { ENG: 'Role Reversal / S&R Flip', RUS: 'Зеркальный уровень', UKR: 'Дзеркальний рівень' },
    text: {
      ENG: 'A level that changes role after a confirmed break: former resistance becomes support, or former support becomes resistance.',
      RUS: 'уровень, который после уверенного пробоя меняет свою роль на противоположную — бывшее сопротивление становится поддержкой, а бывшая поддержка превращается в сопротивление.',
      UKR: 'рівень, який після впевненого пробою змінює свою роль на протилежну: колишній опір стає підтримкою, а колишня підтримка — опором.'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'After price breaks resistance upward and returns to the same zone from above, it can hold and act as support.' },
        { label: 'Why it matters', text: 'It provides a clear zone for joining a confirmed move instead of chasing a fast candle.' },
        { label: 'Common confusion', text: 'Calling a level a flip after a weak candle wick without a close and meaningful reaction.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Цена пробивает потолок вверх, откатывается к зоне сверху и отталкивается дальше вверх — потолок стал полом. При пробое вниз пробитый пол при возврате снизу часто не пускает цену обратно.' },
        { label: 'Зачем знать', text: 'Один из самых понятных ориентиров для присоединения к движению после пробоя без погони за улетевшей свечой.' },
        { label: 'Частая путаница', text: 'Считать уровень зеркальным после слабого прокола одной тенью без закрепления и реакции цены.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Ціна пробиває стелю вгору, відкатується до зони зверху й відштовхується далі вгору — стеля стала підлогою. При пробої вниз пробита підлога при поверненні знизу часто не пускає ціну назад.' },
        { label: 'Навіщо знати', text: 'Один із зрозумілих орієнтирів для приєднання до руху після пробою без погоні за пролетівшою свічкою.' },
        { label: 'Поширена плутанина', text: 'Вважати рівень дзеркальним після слабкого проколу однією тінню без закріплення та реакції ціни.' }
      ]
    }
  },
  {
    id: 'fakeout',
    title: { ENG: 'Fakeout / SFP', RUS: 'Ложный пробой', UKR: 'Хибний пробій' },
    text: {
      ENG: 'A move beyond an obvious level or previous high/low with a rapid return into the prior range.',
      RUS: 'выход цены за очевидный уровень или прошлый максимум/минимум с быстрым возвратом обратно в прежний диапазон — рынок собирает стопы и ликвидность за границей, но не получает продолжения.',
      UKR: 'вихід ціни за очевидний рівень або попередній максимум/мінімум із швидким поверненням назад у попередній діапазон — ринок збирає стопи й ліквідність за межою, але продовження не отримує.'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'The candle produces a long wick beyond the level and closes back inside the range, often followed by reversal.' },
        { label: 'Why it matters', text: 'It teaches traders not to enter the first second of a break and helps identify a move back toward the opposite boundary.' },
        { label: 'Common confusion', text: 'Confusing a fakeout with a deep retest or entering against the move before price clearly returns back across the level.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'Часто это длинная тень свечи за уровнем с закрытием обратно внутри диапазона или быстрый возврат следующей свечой. Это ловушка для тех, кто входил на пробой без подтверждения.' },
        { label: 'Зачем знать', text: 'Учит не прыгать в пробой на первой секунде прокола и понимать, почему очевидные уровни часто «прокалывают» перед движением.' },
        { label: 'Частая путаница', text: 'Путать ложный пробой с обычным глубоким ретестом или входить против импульса до того, как цена реально вернулась за уровень.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Часто це довга тінь свічки за рівнем із закриттям всередину діапазону або швидке повернення наступною свічкою.' },
        { label: 'Навіщо знати', text: 'Навчає не стрибати в пробій одразу після проколу й розуміти, чому очевидні рівні часто проколюють перед рухом.' },
        { label: 'Поширена плутанина', text: 'Плутати хибний пробій із звичайним глибоким ретестом або входити проти імпульсу до того, як ціна реально повернулася за рівень.' }
      ]
    }
  },
  {
    id: 'retest',
    title: { ENG: 'Retest', RUS: 'Ретест', UKR: 'Ретест' },
    text: {
      ENG: 'A return of price to a broken level or range boundary after an impulse move to test whether the new territory is being held.',
      RUS: 'возврат цены к пробитому уровню, границе диапазона или наклонной линии после импульсного выхода для проверки, удерживает ли рынок новую территорию.',
      UKR: 'повернення ціни до пробитого рівня, межі діапазону або похилої лінії після імпульсного виходу для перевірки, чи утримує ринок нову територію.'
    },
    details: {
      ENG: [
        { label: 'How it looks', text: 'After resistance is broken, price pulls back to the broken zone and reacts before continuing.' },
        { label: 'Why it matters', text: 'It offers a calmer second entry opportunity and helps filter failed breaks.' },
        { label: 'Common confusion', text: 'Waiting for every break to retest; strong news or trend moves may continue without a return.' }
      ],
      RUS: [
        { label: 'Как выглядит на графике / в сделке', text: 'После пробоя сопротивления вверх цена делает откат к границе пробитой зоны, встречает покупателей и продолжает рост.' },
        { label: 'Зачем знать', text: 'Дает второй, более спокойный шанс войти в движение и отфильтровать ложные пробои.' },
        { label: 'Частая путаница', text: 'Ждать ретест абсолютно каждого пробоя — на сильном новостном или трендовом импульсе цена может уйти без возврата.' }
      ],
      UKR: [
        { label: 'Як виглядає на графіку / в угоді', text: 'Після пробою опору вгору ціна відкатується до межі пробитої зони, зустрічає покупців і продовжує зростання.' },
        { label: 'Навіщо знати', text: 'Дає другий, спокійний шанс увійти в рух і відфільтрувати хибні пробої.' },
        { label: 'Поширена плутанина', text: 'Чекати ретест кожного пробою — під час сильного новинного або трендового імпульсу ціна може піти без повернення.' }
      ]
    }
  },
];
*/

const cheatSheetTopics = [
  {
    id: 'fear-greed',
    title: {
      ENG: 'EMA (Exponential Moving Average)',
      RUS: 'EMA (Exponential Moving Average)',
      UKR: 'EMA (Exponential Moving Average)'
    },
    text: {
      ENG: 'A dynamic moving-average curve that gives more weight to recent price movements and reacts faster than a simple moving average.',
      RUS: 'Динамическая кривая скользящей средней, которая даёт больший вес свежим движениям цены и быстрее реагирует на смену темпа.',
      UKR: 'Динамічна крива ковзаючої середньої, яка надає більшу вагу нещодавнім рухам ціни та швидше реагує на зміну темпу.'
    },
    details: {
      ENG: [
        { label: 'How it works', text: 'EMA, or Exponential Moving Average, smooths price over a selected number of candles. It reacts faster to changing momentum because recent candles receive more weight.' },
        { label: 'Calculation', text: 'EMA is calculated recursively. The smoothing multiplier is alpha = 2 / (N + 1), where N is the indicator period. EMA(t) = Close(t) × alpha + EMA(t-1) × (1 - alpha). Shorter periods have a larger alpha and react more strongly to the latest candle.' },
        { label: 'Periods and behavior', text: 'EMA 7, 9, 12, and 20 are short-term lines for local momentum and pullbacks, but they may produce many false crossings in a sideways market. EMA 50 and 100 are useful medium-term trend references. EMA 200 is a common higher-timeframe trend filter and reaction zone.' },
        { label: 'How to read it', text: 'When price is above EMA and the line slopes upward, bullish priority is more likely. When price is below EMA and the line slopes downward, bearish priority is more likely. Fast/slow EMA crossings indicate changing momentum, but should be confirmed by market structure and volume.' },
        { label: 'Use in a trade', text: 'EMA helps identify trend direction, locate dynamic pullback zones, and avoid trading against strong momentum.' },
        { label: 'Common beginner mistake', text: 'Do not treat every EMA touch as an automatic entry signal or place a stop exactly on the EMA line, where normal market noise can trigger it.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Экспоненциальная скользящая средняя — динамическая кривая на графике, которая сглаживает цену за выбранное число свечей. Ей придают больший вес свежие движения цены, поэтому она реагирует быстрее обычного среднего.' },
        { label: 'Математика и расчёт', text: 'EMA считается рекурсивно. Множитель сглаживания alpha = 2 / (N + 1), где N — период индикатора. EMA(t) = Close(t) × alpha + EMA(t-1) × (1 - alpha). Чем меньше период N, тем больше alpha и тем сильнее последняя свеча тянет линию.' },
        { label: 'Периоды и как они ведут себя', text: 'Короткие EMA 7, 9, 12 и 20 быстро следуют за ценой и подходят для локального импульса и отката по тренду, но в боковике дают ложные пересечения. EMA 50 и EMA 100 служат среднесрочным ориентиром тренда. EMA 200 — тяжёлый рубеж старшего тренда и частая зона реакции на глубоких коррекциях.' },
        { label: 'Как читать на графике', text: 'Если цена выше EMA и линия направлена вверх, приоритет бычий. На откатах к EMA можно искать покупки. Если цена ниже EMA и линия смотрит вниз, приоритет медвежий. Пересечение быстрой EMA с медленной сигнализирует изменение импульса, поэтому нужны подтверждение структурой и объёмом.' },
        { label: 'Зачем нужно в сделке', text: 'EMA помогает определять направление тренда, находить динамические зоны отката и не торговать против сильного движения.' },
        { label: 'Частая ошибка новичка', text: 'Не стоит воспринимать любое касание EMA как автоматический сигнал входа или ставить стоп ровно на линию EMA: рыночный шум может легко его сносить.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Експоненційна ковзаюча середня — динамічна крива на графіку, яка згладжує ціну за вибране число свічок. Нещодавні рухи мають більшу вагу, тому індикатор реагує швидше за звичайне середнє.' },
        { label: 'Математика і розрахунок', text: 'EMA розраховується рекурсивно. Множник згладжування alpha = 2 / (N + 1), де N — період індикатора. EMA(t) = Close(t) × alpha + EMA(t-1) × (1 - alpha). Чим менший період N, тим більший alpha і тим сильніше остання свічка тягне лінію.' },
        { label: 'Періоди і поведінка', text: 'Короткі EMA 7, 9, 12 і 20 швидко слідкують за ціною й придатні для локального імпульсу та відкату за трендом, але в боковику дають хибні перетини. EMA 50 і EMA 100 служать середньостроковим орієнтиром тренду. EMA 200 — важливий рубіж старшого тренду та зона реакції на глибоких корекціях.' },
        { label: 'Як читати на графіку', text: 'Якщо ціна вище EMA і лінія спрямована вгору, бичачий приоритет імовірніший. На відкатах до EMA шукають покупки. Якщо ціна нижче EMA і лінія дивиться вниз, ведмежий приоритет імовірніший. Перетин швидкої та повільної EMA змінює баланс імпульсу, тому потрібне підтвердження структурою та обсягом.' },
        { label: 'Навіщо в угоді', text: 'EMA допомагає визначати напрямок тренду, знаходити динамічні зони відкату та уникати торгівлі проти сильного руху.' },
        { label: 'Поширена помилка новачка', text: 'Не варто сприймати кожен дотик EMA як автоматичний сигнал входу або ставити стоп точно на лінію EMA, адже ринковий шум легко його задіє.' }
      ]
    }
  },
  {
    id: 'rsi',
    title: { ENG: 'SMA (Simple Moving Average)', RUS: 'SMA (Simple Moving Average)', UKR: 'SMA (Simple Moving Average)' },
    text: {
      ENG: 'The arithmetic average of closing prices over the last N candles — a smoother, slower line that gives equal weight to every candle.',
      RUS: 'Среднее арифметическое цен закрытия за последние N свечей — более плавная и тяжёлая линия, где каждая свеча имеет одинаковый вес.',
      UKR: 'Середнє арифметичне цін закриття за останні N свічок — більш плавна і повільна лінія, де кожна свічка має однакову вагу.'
    },
    details: {
      ENG: [
        { label: 'How it works', text: 'SMA, or Simple Moving Average, is calculated from closing prices over a selected number of candles. Every candle inside the window has equal weight.' },
        { label: 'Calculation', text: 'SMA(N) = (Close1 + Close2 + ... + CloseN) / N. When an old candle leaves the window and a new one enters, both change the average equally.' },
        { label: 'Periods and behavior', text: 'SMA 10 and SMA 20 are relatively responsive but may lag sharply after reversals, especially compared with EMA. SMA 50 and SMA 100 smooth market structure and dynamic levels. SMA 200 is a classic long-term trend marker on 4-hour, daily, and weekly charts.' },
        { label: 'How to read it', text: 'An upward slope indicates an upward average trend; a downward slope indicates a bearish trend; a horizontal line indicates a sideways market. In a trend, price often remains above a rising SMA or below a falling SMA. Deep corrections may test the SMA as support or resistance.' },
        { label: 'Use in a trade', text: 'SMA provides a calm, smoothed view of the higher-timeframe background and helps distinguish a local bounce in a range from a complete trend.' },
        { label: 'Common beginner mistake', text: 'Do not use a short SMA for fast entries on volatile markets and expect immediate reaction. EMA is usually faster; SMA is better as a smoothed filter and higher-level reference.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'SMA — среднее арифметическое цен закрытия за последние N свечей. Это более плавная и тяжёлая линия, в которой каждая свеча в расчётном окне имеет одинаковый вес.' },
        { label: 'Математика и расчёт', text: 'SMA(N) = (Close1 + Close2 + ... + CloseN) / N. Старая свеча, выпадающая за пределы окна N, влияет на расчёт точно так же, как новая свеча, попадающая внутрь окна.' },
        { label: 'Периоды и как они ведут себя', text: 'SMA 10 и SMA 20 относятся к коротким периодам и быстрее реагируют на тренд, но заметно запаздывают при резких разворотах по сравнению с EMA. SMA 50 и SMA 100 дают сглаженный ориентир структуры и динамических уровней. SMA 200 на старших таймфреймах часто является крупной психологической и технической зоной.' },
        { label: 'Как читать на графике', text: 'Наклон линии показывает общий средний темп за выбранное окно: рост — восходящий фон, падение — нисходящий, горизонталь — боковик. В тренде цена часто держится над растущей SMA или под падающей SMA. При глубокой коррекции SMA может тестироваться как поддержка или сопротивление.' },
        { label: 'Зачем нужно в сделке', text: 'SMA даёт спокойный и сглаженный ориентир старшего фона. Она помогает не путать локальный отскок в боковике с полноценным трендом.' },
        { label: 'Частая ошибка новичка', text: 'Не стоит использовать короткую SMA для быстрых входов на волатильном рынке и удивляться запозданию сигналов. Для быстрой реакции лучше подходит EMA; SMA сильнее работает как сглаженный фильтр и старший ориентир.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'SMA — середнє арифметичне цін закриття за останні N свічок. Це більш плавна й повільна лінія, у розрахунковому вікні кожна свічка має однакову вагу.' },
        { label: 'Математика і розрахунок', text: 'SMA(N) = (Close1 + Close2 + ... + CloseN) / N. Стара свічка, що виходить за межі вікна N, впливає на розрахунок так само, як нова свічка, що входить у вікно.' },
        { label: 'Періоди і поведінка', text: 'SMA 10 і SMA 20 відносяться до коротких періодів і швидше реагують на тренд, але суттєво запізнюються при різких розворотах порівняно з EMA. SMA 50 і SMA 100 є згладженим орієнтиром структури та динамічних рівнів. SMA 200 на старших таймфреймах часто є великою психологічною та технічною зоною.' },
        { label: 'Як читати на графіку', text: 'Нахил лінії показує середній темп за вибране вікно: зростання — висхідний фон, падіння — низхідний, горизонталь — боковик. У тренді ціна часто утримується над зростаючою SMA або під падаючою SMA. При глибокій корекції SMA може тестуватися як підтримка чи опір.' },
        { label: 'Навіщо потрібно в угоді', text: 'SMA дає спокійний і згладжений орієнтир старшого фону та допомагає не плутати локальний відскок у боковику з повноцінним трендом.' },
        { label: 'Поширена помилка новачка', text: 'Не варто використовувати коротку SMA для швидких входів на волатильному ринку й очікувати миттєвої реакції. EMA зазвичай швидша, а SMA краще працює як згладжений фільтр і старший орієнтир.' }
      ]
    }
  },
  {
    id: 'vwap',
    title: { ENG: 'VWAP (Volume Weighted Average Price)', RUS: 'VWAP (Volume Weighted Average Price)', UKR: 'VWAP (Volume Weighted Average Price)' },
    text: {
      ENG: 'The average price of an asset over a selected calculation period (usually from the start of the trading day), weighted by volume — it shows the average price at which the main trading volume was executed.',
      RUS: 'Средняя цена актива за выбранный расчётный отрезок (обычно с начала торгового дня), взвешенная по объёму — показывает, по какой цене в среднем прошёл основной объём торгов.',
      UKR: 'Середня ціна активу за вибраний розрахунковий відрізок (зазвичай із початку торгового дня), зважена за обсягом — показує, за якою ціною в середньому пройшов основний обсяг торгів.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'VWAP is the volume-weighted average price of an asset over a selected calculation period (usually from the start of the trading day). It shows the average price at which the main trading volume was executed.' },
        { label: 'Mathematics and calculation', text: 'For each candle, the typical price is calculated as TP = (High + Low + Close) / 3. VWAP = Σ(TP_i × Volume_i) / ΣVolume_i. The logic is that a candle with huge volume pulls VWAP toward itself much more strongly than a quiet candle with a tiny volume.' },
        { label: 'Periods and behavior', text: 'The classic daily VWAP resets every 24 hours or at the start of the session: early in the cycle it can easily be broken through by any impulse because of the small accumulated volume; by the middle and end of the session it becomes a heavy magnet and support level because of the large traded volume behind it. Anchored VWAP is linked to a key candle (high, low, news release, or impulse start) and shows whether participants who opened positions from that point are on average in profit or loss. A weekly or monthly VWAP is a larger reference point for fair value and swing trading, as well as for assessing the overall buying or selling imbalance.' },
        { label: 'How to read it on the chart', text: 'When price is above VWAP, the session’s average buyer is in profit and buying initiative is more common (pullbacks to VWAP can be used to look for longs when structure confirms it). When price is below VWAP, the session’s average buyer is at a loss and selling pressure is stronger (retests of VWAP from below often act as resistance). A strong price move away from VWAP during an impulse is often followed by a return or consolidation near the line when the impulse loses strength.' },
        { label: 'Why it is needed in a trade', text: 'VWAP helps assess the session’s fair price, avoid buying after a strong move away from average volume, and find logical pullback zones during intraday trading.' },
        { label: 'Common beginner mistake', text: 'Do not trade VWAP as a rigid reversal line in every market condition — on a strong trending day, price can move along VWAP or stay away from it for hours, stopping out traders who short simply because price is far above VWAP.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Средняя цена актива за выбранный расчётный отрезок (обычно с начала торгового дня), взвешенная по объёму — показывает, по какой цене в среднем прошёл основной объём торгов.' },
        { label: 'Математика и расчёт', text: 'Для каждой свечи берётся типичная цена TP = (High + Low + Close) / 3. Накопленная сумма произведений типичной цены на объём делится на накопленный объём: VWAP = Σ(TP_i × Volume_i) / ΣVolume_i. Логика: свеча с огромным объёмом тянет VWAP к себе намного сильнее, чем тихая свеча с мизерным объёмом.' },
        { label: 'Периоды (интервалы) индикатора и как они себя ведут', text: 'Классический дневной VWAP (сброс каждые 24 часа / в начале сессии): с утра (в начале цикла) легко «прошивается» любым импульсом из-за малого накопленного объёма; к середине и концу сессии становится «тяжёлым» магнитом и опорным уровнем, так как за ним стоит большой проторгованный объём. Якорный Anchored VWAP (от конкретного события/экстремума): привязывается к важной свече (хай/лоу, выход новости, старт импульса) и показывает, в плюсе или в минусе в среднем находятся те, кто набирал позицию с этого момента. Недельный / месячный VWAP: более крупный ориентир справедливой стоимости для свинга и оценки глобального перекоса покупателей/продавцов.' },
        { label: 'Как читать на графике', text: 'Цена выше VWAP — средний покупатель сессии в плюсе, инициатива чаще у покупателей (откаты к VWAP ищут для лонга при наличии структуры). Цена ниже VWAP — средний покупатель сессии в минусе, давление продавцов сильнее (ретесты VWAP снизу часто дают сопротивление). Сильный отрыв цены от VWAP на импульсе часто сопровождается возвратом/консолидацией к линии, когда импульс выдыхается.' },
        { label: 'Зачем нужно в сделке', text: 'Помогает оценивать «справедливую» цену дня, не покупать на сильном отрыве от среднего объёма и находить логичные зоны отката в интрадее.' },
        { label: 'Частая ошибка новичка', text: 'Торговать VWAP как жёсткую линию разворота в любую погоду — на сильном трендовом дне цена может идти вдоль VWAP или уходить от него часами, снося тех, кто шортит «потому что высоко над VWAP».' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Середня ціна активу за вибраний розрахунковий відрізок (зазвичай із початку торгового дня), зважена за обсягом — показує, за якою ціною в середньому пройшов основний обсяг торгів.' },
        { label: 'Математика і розрахунок', text: 'Для кожної свічки береться типова ціна TP = (High + Low + Close) / 3. Накопичена сума добутків типової ціни на обсяг ділиться на накопичений обсяг: VWAP = Σ(TP_i × Volume_i) / ΣVolume_i. Логіка: свічка з величезним обсягом тягне VWAP до себе набагато сильніше, ніж тиха свічка з мізерним обсягом.' },
        { label: 'Періоди (інтервали) індикатора і як вони поводяться', text: 'Класичний денний VWAP (скидання кожні 24 години / на початку сесії): зранку (на початку циклу) його легко «пробиває» будь-який імпульс через малий накопичений обсяг; до середини й кінця сесії він стає «важким» магнітом та опорним рівнем, оскільки за ним стоїть великий проторгований обсяг. Якірний Anchored VWAP (від конкретної події/екстремуму): привʼязується до важливої свічки (хай/лоу, виходу новини, старту імпульсу) й показує, чи в середньому в плюсі чи в мінусі знаходяться ті, хто набирали позицію з цього моменту. Тижневий / місячний VWAP: більш крупний орієнтир справедливої вартості для свінгу та оцінки глобального перекосу покупців/продавців.' },
        { label: 'Як читати на графіку', text: 'Ціна вище VWAP — середній покупець сесії в плюсі, ініціатива найчастіше в покупців (відкати до VWAP шукають для лонгу за наявності структури). Ціна нижче VWAP — середній покупець сесії в мінусі, тиск продавців сильніший (ретести VWAP знизу часто стають опором). Сильне відхилення ціни від VWAP на імпульсі часто супроводжується поверненням/консолідацією до лінії, коли імпульс втрачає силу.' },
        { label: 'Навіщо потрібно в угоді', text: 'Допомагає оцінювати «справедливу» ціну дня, не купувати на сильному відхиленні від середнього обсягу та знаходити логічні зони відкату в інтрадеї.' },
        { label: 'Поширена помилка новачка', text: 'Торгувати VWAP як жорстку лінію розвороту за будь-яких умов — на сильному трендовому дні ціна може йти вздовж VWAP або віддалятися від нього годинами, зносячи тих, хто шортує «бо високо над VWAP».' }
      ]
    }
  },
  {
    id: 'macd',
    title: { ENG: 'MACD (Moving Average Convergence Divergence)', RUS: 'MACD (Moving Average Convergence Divergence)', UKR: 'MACD (Moving Average Convergence Divergence)' },
    text: {
      ENG: 'An indicator of momentum and trend that shows how quickly two exponential moving averages of different speeds converge or diverge, and how fast momentum itself is changing.',
      RUS: 'Индикатор импульса и тренда, который показывает, как сближаются или расходятся две экспоненциальные скользящие средние разной скорости, а также насколько быстро меняется сам импульс.',
      UKR: 'Індикатор імпульсу та тренду, який показує, як зближаються або розходяться дві експоненційні ковзаючі середні різної швидкості, а також наскільки швидко змінюється сам імпульс.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'MACD is a momentum and trend indicator that shows how two exponential moving averages of different speeds converge or diverge, as well as how quickly momentum itself is changing.' },
        { label: 'Mathematics and calculation', text: 'The MACD line equals the difference between the fast and slow EMA: MACD = EMA_fast − EMA_slow (the classic values are 12 and 26). The signal line equals the EMA of the MACD line: Signal = EMA_sig(MACD) (the classic value is 9). The histogram equals the difference between the MACD line and the signal line: Histogram = MACD − Signal. In practice, rising MACD above the signal line means momentum is accelerating upward; when the gap narrows, the histogram shrinks and momentum slows.' },
        { label: 'Periods and behavior', text: 'Fast settings such as 6/13/5 or 8/17/9 react faster to changes in momentum and pullbacks, but produce more false crossings in a sideways market. Standard settings of 12/26/9 offer a universal balance for most timeframes, from 15-minute to daily, without being overly erratic or hopelessly delayed. Slow settings such as 24/52/18 reduce noise and suit higher timeframes or larger swings, but signals arrive with noticeable delay.' },
        { label: 'How to read it on the chart', text: 'The position of the MACD line above or below the zero line shows where the average momentum sits (fast EMA above or below slow EMA). A crossing between MACD and the signal line indicates a change in local acceleration: upward means rising momentum, downward means falling momentum. Histogram contraction after a strong move indicates weakening momentum, sometimes together with divergence against price.' },
        { label: 'Why it is needed in a trade', text: 'MACD helps show whether a move is gaining strength or losing momentum, and can filter entries according to the direction of momentum.' },
        { label: 'Common beginner mistake', text: 'Do not treat every MACD line crossing in a narrow range as a ready-made trend signal. In sideways markets, the lines repeatedly overlap and can generate a series of false entries.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Индикатор импульса и тренда, который показывает, как сближаются или расходятся две экспоненциальные скользящие средние разной скорости, а также насколько быстро меняется сам импульс.' },
        { label: 'Математика и расчёт', text: 'Линия MACD = разница быстрой и медленной EMA: MACD = EMA_fast − EMA_slow (классика: 12 и 26). Сигнальная линия (Signal) = EMA от самой линии MACD: Signal = EMA_sig(MACD) (классика: 9). Гистограмма (Histogram) = разница между линией MACD и сигнальной линией: Hist = MACD − Signal. Логика: когда MACD растёт и уходит выше сигнальной, импульс ускоряется вверх; когда разрыв начинает сокращаться, гистограмма уменьшается — импульс замедляется.' },
        { label: 'Периоды (интервалы) индикатора и как они себя ведут', text: 'Быстрые настройки (например, 6, 13, 5 или 8, 17, 9): быстрее реагируют на смену импульса и откаты, но чаще дают ложные пересечения в боковике. Стандартные настройки (12, 26, 9): универсальный баланс для большинства таймфреймов (15m–1D) — не слишком дёрганый, но и не безнадёжно запаздывающий. Медленные настройки (например, 24, 52, 18): сглаживают шум и подходят для старших таймфреймов или более крупного свинга, но сигналы приходят с заметным опозданием.' },
        { label: 'Как читать на графике', text: 'Положение линии MACD выше/ниже нулевой линии показывает, где находится средний импульс (EMA fast выше или ниже EMA slow). Пересечение MACD и сигнальной линии указывает на смену локального ускорения (вверх — усиление роста, вниз — усиление снижения). Сужение гистограммы после сильного движения сигнализирует об ослаблении импульса (иногда с дивергенцией к цене).' },
        { label: 'Зачем нужно в сделке', text: 'Помогает увидеть, набирает движение силу или уже выдыхается, а также отфильтровать входы по направлению импульса.' },
        { label: 'Частая ошибка новичка', text: 'Воспринимать каждое пересечение линий MACD в узком флэте как готовый трендовый сигнал — в боковике линии постоянно переплетаются, принося серию ложных заходов.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Індикатор імпульсу та тренду, який показує, як зближаються або розходяться дві експоненційні ковзаючі середні різної швидкості, а також наскільки швидко змінюється сам імпульс.' },
        { label: 'Математика і розрахунок', text: 'Лінія MACD = різниця швидкої та повільної EMA: MACD = EMA_fast − EMA_slow (класика: 12 і 26). Сигнальна лінія (Signal) = EMA від самої лінії MACD: Signal = EMA_sig(MACD) (класика: 9). Гістограма (Histogram) = різниця між лінією MACD і сигнальною лінією: Hist = MACD − Signal. Логіка: коли MACD росте й відходить вище сигнальної лінії, імпульс прискорюється вгору; коли розрив починає скорочуватися, гістограма зменшується — імпульс уповільнюється.' },
        { label: 'Періоди (інтервали) індикатора і як вони поводяться', text: 'Швидкі налаштування (наприклад, 6, 13, 5 або 8, 17, 9): швидше реагують на зміну імпульсу та відкатів, але частіше дають хибні перетини в боковику. Стандартні налаштування (12, 26, 9): універсальний баланс для більшості таймфреймів (15m–1D) — не надто дрижачий, але й не безнадійно запізнілий. Повільні налаштування (наприклад, 24, 52, 18): згладжують шум і підходять для старших таймфреймів або більшого свінгу, але сигнали приходять із заметним запізненням.' },
        { label: 'Як читати на графіку', text: 'Положення лінії MACD вище/нижче нульової лінії показує, де знаходиться середній імпульс (EMA fast вище або нижче EMA slow). Перетин MACD і сигнальної лінії вказує на зміну локального прискорення (вгору — посилення росту, вниз — посилення падіння). Звуження гістограми після сильного руху сигналізує про ослаблення імпульсу (іноді з дивергенцією до ціни).' },
        { label: 'Навіщо потрібно в угоді', text: 'Допомагає побачити, чи набирає рух силу, чи вже втрачає імпульс, а також відфільтрувати входи за напрямком імпульсу.' },
        { label: 'Поширена помилка новачка', text: 'Сприймати кожен перетин ліній MACD у вузькому флеті як готовий трендовий сигнал — у боковику лінії постійно переплітаються, приносячи серію хибних входів.' }
      ]
    }
  },
  {
    id: 'adx',
    title: { ENG: 'ADX (Average Directional Index)', RUS: 'ADX (Average Directional Index)', UKR: 'ADX (Average Directional Index)' },
    text: {
      ENG: 'An indicator of trend strength on a scale from 0 to 100. It shows how strong directional movement is at the moment, but does not indicate whether the trend is up or down.',
      RUS: 'Индикатор силы тренда по шкале от 0 до 100, который показывает, насколько выражено направленное движение сейчас, но сам по себе не говорит, вверх тренд или вниз.',
      UKR: 'Індикатор сили тренду за шкалою від 0 до 100, який показує, наскільки виражений спрямований рух зараз, але сам по собі не каже, вгору тренд чи вниз.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'ADX measures trend strength on a scale from 0 to 100. It shows how strongly directional movement is present at the moment, but it does not indicate whether the trend is upward or downward.' },
        { label: 'Mathematics and calculation', text: 'First, current highs and lows are compared with previous ones to separate upward directional movement (+DM) and downward directional movement (-DM). After normalization by the average true range (ATR) over period N, this produces +DI and -DI. The directional movement index is DX = |+DI − (-DI)| / (+DI + (-DI)) × 100. ADX is the smoothed average of DX over period N, usually 14. The stronger and more consistently price updates extremes in one direction relative to volatility, the higher ADX becomes; in a range, directional dominance is small and ADX remains low.' },
        { label: 'Periods and behavior', text: 'A short period (ADX 7 or 10) reacts faster to the start or loss of momentum, but it can also jump on short-term impulses and spikes. The standard period (ADX 14) is the baseline for measuring trend strength and filtering range-bound markets on medium and higher charts. A longer period (ADX 21 or 28) is more smoothed and inertial and is useful on higher timeframes when local bursts need to be filtered out.' },
        { label: 'How to read it on the chart', text: 'A low ADX, usually below 20–25, means the market is often ranging or consolidating and trend momentum is weak. Rising ADX, especially above 25, means directional movement is forming or strengthening; the direction itself must be read from price, market structure, or +DI/-DI. A turn of ADX downward after a high peak often indicates slowing trend momentum and a move into a pullback or consolidation.' },
        { label: 'Why it is needed in a trade', text: 'ADX helps identify whether the current market regime is suitable for trend or breakout trading or whether it is better to switch to range-based strategies and avoid waiting for a sustained impulse.' },
        { label: 'Common beginner mistake', text: 'Do not assume that a rising ADX means “buy.” ADX rises during strong declines as well as strong rallies because it measures the strength of directional movement, not its direction.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Индикатор силы тренда по шкале от 0 до 100, который показывает, насколько выражено направленное движение сейчас, но сам по себе не говорит, вверх тренд или вниз.' },
        { label: 'Математика и расчёт', text: 'Сначала сравниваются текущие максимумы и минимумы с предыдущими, чтобы выделить направленное движение вверх (+DM) и вниз (-DM), делённое на истинный диапазон (ATR) за период N — так получаются индикаторы направления +DI и -DI. На их основе считается индекс направленного движения DX = |+DI - (-DI)| / (+DI + (-DI)) × 100. ADX — это сглаженное среднее значение DX за период N (обычно 14). Логика: чем сильнее и последовательнее цена обновляет экстремумы в одну сторону относительно волатильности, тем выше ADX; в боковике направленный перевес мал, и ADX держится низко.' },
        { label: 'Периоды (интервалы) индикатора и как они себя ведут', text: 'Короткий период (ADX 7 / ADX 10): быстрее реагирует на зарождение или затухание движения, но чаще подскакивает на кратковременных импульсах/шпилях. Стандартный период (ADX 14): базовый вариант для оценки силы тренда и фильтрации боковика на средних и старших графиках. Длинный период (ADX 21 / ADX 28): более сглаженный и инерционный; подходит для старших таймфреймов, когда нужно отсечь локальные всплески.' },
        { label: 'Как читать на графике', text: 'Низкий ADX (обычно ниже 20–25) — рынок чаще в боковике/консолидации, трендовый импульс слабый. Рост ADX (особенно выше 25) — формируется или усиливается направленное движение; направление при этом смотрят по цене, структуре или +DI / -DI. Разворот ADX вниз после высокого пика часто говорит о замедлении тренда и переходе в откат или консолидацию.' },
        { label: 'Зачем нужно в сделке', text: 'Помогает понять, какой режим рынка сейчас преобладает — стоит ли работать по тренду/пробою или лучше переключиться на диапазон и не ждать затяжного импульса.' },
        { label: 'Частая ошибка новичка', text: 'Думать, что растущий ADX означает «покупай» — ADX растёт и при сильном падении, потому что измеряет силу направленного движения, а не его знак.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Індикатор сили тренду за шкалою від 0 до 100, який показує, наскільки виражений спрямований рух зараз, але сам по собі не каже, вгору тренд чи вниз.' },
        { label: 'Математика і розрахунок', text: 'Спочатку порівнюються поточні максимуми та мінімуми з попередніми, щоб виділити спрямований рух вгору (+DM) і вниз (-DM), поділений на істинний діапазон (ATR) за період N — так отримуються індикатори напрямку +DI і -DI. На їх основі розраховується індекс спрямованого руху DX = |+DI - (-DI)| / (+DI + (-DI)) × 100. ADX — це згладжене середнє значення DX за період N (зазвичай 14). Логіка: чим сильніше й послідовніше ціна оновлює екстремуми в один бік відносно волатильності, тим вище ADX; у боковику спрямований перекіс малий, і ADX тримається низько.' },
        { label: 'Періоди (інтервали) індикатора і як вони поводяться', text: 'Короткий період (ADX 7 / ADX 10): швидше реагує на зародження або затухання руху, але частіше підскакує на короткострокових імпульсах/шпильках. Стандартний період (ADX 14): базовий варіант для оцінки сили тренду та фільтрації боковика на середніх і старших графіках. Довгий період (ADX 21 / ADX 28): більш згладжений та інерційний; підходить для старших таймфреймів, коли потрібно відсікти локальні сплески.' },
        { label: 'Як читати на графіку', text: 'Низький ADX (зазвичай нижче 20–25) — ринок найчастіше перебуває в боковику/консолідації, трендовий імпульс слабкий. Зростання ADX (особливо вище 25) — формується або посилюється спрямований рух; напрямок при цьому дивляться за ціною, структурою або +DI / -DI. Розворот ADX вниз після високого піку часто говорить про уповільнення тренду та перехід у відкат або консолідацію.' },
        { label: 'Навіщо потрібно в угоді', text: 'Допомагає зрозуміти, який режим ринку переважає зараз — чи варто працювати за трендом/пробоєм, чи краще перейти на діапазон і не чекати затяжного імпульсу.' },
        { label: 'Поширена помилка новачка', text: 'Думати, що зростаючий ADX означає «купуй» — ADX росте й під час сильного падіння, адже він вимірює силу спрямованого руху, а не його знак.' }
      ]
    }
  },
  {
    id: 'rsi',
    title: { ENG: 'RSI (Relative Strength Index)', RUS: 'RSI (Relative Strength Index)', UKR: 'RSI (Relative Strength Index)' },
    text: {
      ENG: 'A 0–100 oscillator that measures the speed and strength of recent price movements. It shows how strongly the market is overbought or oversold.',
      RUS: 'Осциллятор от 0 до 100, который измеряет скорость и силу последних движений цены — показывает, насколько сильно рынок «перегрет» покупками или «перепродан» продажами.',
      UKR: 'Осцилятор від 0 до 100, який вимірює швидкість і силу останніх рухів ціни — показує, наскільки сильно ринок «перегрітий» покупками або «перепроданий» продажами.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'RSI is a 0–100 oscillator that measures the speed and strength of recent price movements. It shows how strongly the market is overbought or oversold.' },
        { label: 'Mathematics and calculation', text: 'The average upward closing gain (Avg Gain) and average downward closing loss (Avg Loss) are calculated over the last N candles using Wilder’s smoothing method (RMA). Relative strength is RS = Avg Gain / Avg Loss. It is then converted to a 0–100 scale: RSI = 100 − 100 / (1 + RS). In practice, stronger and more frequent closing gains over the last N candles make RS rise and RSI approach 70–100; when declines dominate, RSI moves toward 0–30.' },
        { label: 'Periods and behavior', text: 'A short period (RSI 6/7/9) is very sensitive and quickly moves from 20 to 80 even during local pullbacks. It detects short-term overheating early but produces many false signals in a trend, often with 80/20 boundaries. The standard period (RSI 14) balances response speed and noise filtering and is the baseline for most charts, where the 70/30 zones, 50 balance level, and divergences are easiest to read. A long period (RSI 21/25) is smoother and less often reaches extreme zones, filtering small noise and fitting higher-timeframe context or larger swings, although it reacts more slowly to fast reversals.' },
        { label: 'How to read it on the chart', text: 'Above 70 (or 80 for a short RSI) indicates overbought conditions and a possible pullback or slowing growth. Below 30 (or 20 for a short RSI) indicates oversold conditions and a possible bounce or pause after a decline. The 50 level marks momentum balance: above it, buying pressure tends to dominate; below it, selling pressure tends to dominate. Divergence occurs when a new price extreme is not confirmed by RSI and can indicate weakening current momentum.' },
        { label: 'Why it is needed in a trade', text: 'RSI helps assess overheating before entry, find momentum exhaustion near levels, and detect divergences between price and movement strength.' },
        { label: 'Common beginner mistake', text: 'Do not treat an RSI move above 70 as an automatic “short now” signal or below 30 as an automatic “buy now” signal. A short period should not automatically use standard 70/30 thresholds, because every local move can then look like a reversal.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Осциллятор от 0 до 100, который измеряет скорость и силу последних движений цены — показывает, насколько сильно рынок «перегрет» покупками или «перепродан» продажами.' },
        { label: 'Математика и расчёт', text: 'Берётся средний рост закрытий вверх (Avg Gain) и средний спад закрытий вниз (Avg Loss) за последние N свечей (период индикатора), сглаженные методом Уайлдера (RMA). Считается относительная сила: RS = Avg Gain / Avg Loss. Переводится в шкалу 0–100: RSI = 100 - 100 / (1 + RS). Логика: чем сильнее и чаще цена закрывается в плюс за последние N свечей, тем выше RS и ближе RSI к 70–100; при преобладании падений значение уходит к 0–30.' },
        { label: 'Периоды (интервалы) индикатора и как они себя ведут', text: 'Короткий период (RSI 6 / RSI 7 / RSI 9): очень резкий и чувствительный, быстро бегает от 20 до 80 даже на локальных откатах; рано подсвечивает краткосрочный перегрев, но даёт много ложных сигналов в тренде (часто используют с границами 80 / 20). Стандартный период (RSI 14): золотая середина между скоростью реакции и фильтрацией шума — базовый вариант для большинства графиков; удобно читать зоны 70 / 30, баланс 50 и дивергенции. Длинный период (RSI 21 / RSI 25): плавный и сглаженный, реже заходит в крайние зоны и отсекает мелкий шум; лучше подходит для старшего фона и более крупных свингов, но запаздывает на быстрых разворотах.' },
        { label: 'Как читать на графике', text: 'Выше 70 (или 80 для короткого RSI) — зона перекупленности (возможен откат или замедление роста). Ниже 30 (или 20 для короткого RSI) — зона перепроданности (возможен отскок или пауза после падения). Уровень 50 — граница баланса импульса (выше чаще преобладают покупки, ниже — продажи). Дивергенция (расхождение нового экстремума цены и индикатора) — признак ослабления текущего импульса.' },
        { label: 'Зачем нужно в сделке', text: 'Помогает оценивать перегрев перед входом, искать точки затухания импульса у уровней и замечать расхождения между ценой и силой движения.' },
        { label: 'Частая ошибка новичка', text: 'Считать выход RSI выше 70 автоматическим сигналом «срочно шортить» (или ниже 30 — «срочно покупать»), а также ставить короткий период со стандартными порогами 70/30 и получать ложные развороты на каждом движении.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Осцилятор від 0 до 100, який вимірює швидкість і силу останніх рухів ціни — показує, наскільки сильно ринок «перегрітий» покупками або «перепроданий» продажами.' },
        { label: 'Математика і розрахунок', text: 'Береться середній ріст закриттів угору (Avg Gain) і середній спад закриттів униз (Avg Loss) за останні N свічок (період індикатора), згладжені методом Уайлдера (RMA). Розраховується відносна сила: RS = Avg Gain / Avg Loss. Потім вона переводиться в шкалу 0–100: RSI = 100 - 100 / (1 + RS). Логіка: чим сильніше й частіше ціна закривається в плюс за останні N свічок, тим вище RS і ближче RSI до 70–100; при переважанні падінь значення йде до 0–30.' },
        { label: 'Періоди (інтервали) індикатора і як вони поводяться', text: 'Короткий період (RSI 6 / RSI 7 / RSI 9): дуже різкий і чутливий, швидко бігає від 20 до 80 навіть на локальних відкатах; рано підсвічує короткострокове перегрівання, але дає багато хибних сигналів у тренді (часто використовують із межами 80 / 20). Стандартний період (RSI 14): золота середина між швидкістю реакції та фільтрацією шуму — базовий варіант для більшості графіків; зручно читати зони 70 / 30, баланс 50 і дивергенції. Довгий період (RSI 21 / RSI 25): плавний і згладжений, рідше заходить у крайні зони й відсікає дрібний шум; краще підходить для старшого фону та більших свінгів, але запізнюється на швидких розворотах.' },
        { label: 'Як читати на графіку', text: 'Вище 70 (або 80 для короткого RSI) — зона перекупленості (можливий відкат або уповільнення росту). Нижче 30 (або 20 для короткого RSI) — зона перепроданості (можливий відскок або пауза після падіння). Рівень 50 — межа балансу імпульсу (вище найчастіше переважають покупки, нижче — продажі). Дивергенція (розбіжність нового екстремуму ціни та індикатора) — ознака ослаблення поточного імпульсу.' },
        { label: 'Навіщо потрібно в угоді', text: 'Допомагає оцінювати перегрів перед входом, шукати точки затухання імпульсу біля рівнів і помічати розбіжності між ціною та силою руху.' },
        { label: 'Поширена помилка новачка', text: 'Вважати вихід RSI вище 70 автоматичним сигналом «терміново шортити» (або нижче 30 — «терміново купувати»), а також ставити короткий період зі стандартними порогами 70/30 і отримувати хибні розвороти на кожному руху.' }
      ]
    }
  },
  {
    id: 'stochastic-rsi',
    title: { ENG: 'Stochastic RSI', RUS: 'Stochastic RSI', UKR: 'Stochastic RSI' },
    text: {
      ENG: 'A faster, more sensitive 0–100 oscillator that applies the stochastic formula to RSI values instead of price, highlighting local reversal or pullback points within a wider move.',
      RUS: 'Более быстрый и чувствительный осциллятор (0–100), который применяет формулу стохастика не к самой цене, а к значениям RSI — показывает локальные точки разворота/отката внутри более широкого движения.',
      UKR: 'Швидший і чутливіший осцилятор (0–100), який застосовує формулу стохастика не до самої ціни, а до значень RSI — показує локальні точки розвороту/відкату всередині ширшого руху.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'Stochastic RSI is a faster and more sensitive 0–100 oscillator that applies the stochastic formula to RSI values rather than to price itself. It highlights local reversal or pullback points within a broader movement.' },
        { label: 'Mathematics and calculation', text: 'First, the base RSI is calculated over period N, usually 14. Then, within a window of M recent RSI values, often 14, its minimum (RSI_min) and maximum (RSI_max) are found. The fast line %K shows where the current RSI sits inside its recent range: %K = (RSI − RSI_min) / (RSI_max − RSI_min) × 100. The slow line %D is the smoothed average of %K, usually a 3-period SMA or EMA. Stochastic RSI reacts to even small changes inside RSI itself, so it reaches 80 or 20 faster than regular RSI.' },
        { label: 'Periods and behavior', text: 'Fast settings such as 8/8/3/3 or 14/14/3/3 on lower timeframes are highly active and can remain above 80 in strong growth or below 20 in strong declines. They help locate local pullbacks but create many false trend signals. The classic 14/14/3/3 setting provides a balanced speed and smoothness for assessing local impulse waves. Slower smoothing, through larger RSI/Stochastic windows or longer %D smoothing, reduces minor fluctuations in a range but delays the signals.' },
        { label: 'How to read it on the chart', text: 'Above 80 indicates local momentum overheating; below 20 indicates local oversold conditions. A %K/%D crossing in extreme zones — downward above 80 or upward below 20 — can hint at a local pullback or reversal, but it is stronger when supported by a level or market structure. In a strong trend, the indicator may stay at the top for longs or at the bottom for shorts, which indicates trend strength rather than a compulsory reversal.' },
        { label: 'Why it is needed in a trade', text: 'Stochastic RSI helps find more precise entries on pullbacks within a trend or at range boundaries when regular RSI has not yet reached its extremes.' },
        { label: 'Common beginner mistake', text: 'Do not confuse Stochastic RSI with regular RSI or open countertrend trades on every line crossing in the 80/20 zones. In a strong trend, this can lead to repeated stops.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Более быстрый и чувствительный осциллятор (0–100), который применяет формулу стохастика не к самой цене, а к значениям RSI — показывает локальные точки разворота/отката внутри более широкого движения.' },
        { label: 'Математика и расчёт', text: 'Сначала берётся базовый RSI за период N (обычно 14), затем в окне из M последних значений RSI (часто тоже 14) ищутся его минимум (RSI_min) и максимум (RSI_max). Быстрая линия %K показывает, где текущий RSI находится внутри своего недавнего диапазона: %K = (RSI - RSI_min) / (RSI_max - RSI_min) × 100. Медленная линия %D — это сглаженная средняя (обычно SMA или EMA с периодом 3) от линии %K. Логика: Stoch RSI реагирует на малейшие изменения внутри самого RSI, поэтому быстрее упирается в 80 или 20, чем обычный RSI.' },
        { label: 'Периоды (интервалы) индикатора и как они себя ведут', text: 'Быстрые настройки (например, 8, 8, 3, 3 или 14, 14, 3, 3 при младших ТФ): очень подвижные, быстро «залипают» у 80+ в сильном росте и у 20- в сильном падении; подходят для поиска локальных откатов, но много ложных сигналов в тренде. Средние настройки (классика 14, 14, 3, 3): базовый баланс скорости и плавности для оценки локальных импульсных волн. Более медленное сглаживание (увеличение окон RSI / Stoch или сглаживания %D): меньше мелких дёрганий в боковике, но сигналы приходят позже.' },
        { label: 'Как читать на графике', text: 'Выше 80 — зона локального перегрева импульса; ниже 20 — зона локальной перепроданности. Пересечение %K и %D в крайних зонах (выше 80 вниз или ниже 20 вверх) используют как подсказку о локальном откате/развороте, но желательно с опорой на уровень или структуру. В сильном тренде индикатор может долго держаться вверху (для лонга) или внизу (для шорта) — это признак силы движения, а не обязательного разворота.' },
        { label: 'Зачем нужно в сделке', text: 'Помогает находить более точные точки входа на откатах в тренде или у границ диапазона, когда обычный RSI ещё не дошёл до экстремумов.' },
        { label: 'Частая ошибка новичка', text: 'Путать Stochastic RSI с классическим RSI и открывать контртрендовые сделки на каждом пересечении линий в зонах 80/20 — на сильном тренде это приводит к постоянным стопам.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Швидший і чутливіший осцилятор (0–100), який застосовує формулу стохастика не до самої ціни, а до значень RSI — показує локальні точки розвороту/відкату всередині ширшого руху.' },
        { label: 'Математика і розрахунок', text: 'Спочатку береться базовий RSI за період N (зазвичай 14), потім у вікні з M останніх значень RSI (часто теж 14) знаходяться його мінімум (RSI_min) і максимум (RSI_max). Швидка лінія %K показує, де поточний RSI знаходиться всередині недавнього діапазону: %K = (RSI - RSI_min) / (RSI_max - RSI_min) × 100. Повільна лінія %D — це згладжене середнє (зазвичай SMA або EMA з періодом 3) від лінії %K. Логіка: Stoch RSI реагує на найменші зміни всередині самого RSI, тому швидше доходить до 80 або 20, ніж звичайний RSI.' },
        { label: 'Періоди (інтервали) індикатора і як вони поводяться', text: 'Швидкі налаштування (наприклад, 8, 8, 3, 3 або 14, 14, 3, 3 на молодших ТФ): дуже рухливі, швидко «залипають» вище 80 у сильному рості та нижче 20 у сильному падінні; підходять для пошуку локальних відкатів, але дають багато хибних сигналів у тренді. Середні налаштування (класика 14, 14, 3, 3): базовий баланс швидкості та плавності для оцінки локальних імпульсних хвиль. Повільніше згладжування (збільшення вікон RSI / Stoch або згладжування %D): менше дрібних дрижань у боковику, але сигнали приходять пізніше.' },
        { label: 'Як читати на графіку', text: 'Вище 80 — зона локального перегріву імпульсу; нижче 20 — зона локальної перепроданості. Перетин %K і %D у крайніх зонах (вище 80 вниз або нижче 20 вгору) використовують як підказку про локальний відкат/розворот, але бажано з опорою на рівень або структуру. У сильному тренді індикатор може довго триматися вгорі (для лонгу) або внизу (для шорту) — це ознака сили руху, а не обовʼязкового розвороту.' },
        { label: 'Навіщо потрібно в угоді', text: 'Допомагає знаходити точніші точки входу на відкатах у тренді або біля меж діапазону, коли звичайний RSI ще не дійшов до екстремумів.' },
        { label: 'Поширена помилка новачка', text: 'Плутати Stochastic RSI зі класичним RSI та відкривати контртрендові угоди на кожному перетині ліній у зонах 80/20 — у сильному тренді це призводить до постійних стопів.' }
      ]
    }
  },
  {
    id: 'bollinger-bands',
    title: { ENG: 'Bollinger Bands', RUS: 'Bollinger Bands (Полосы Боллинджера)', UKR: 'Bollinger Bands (Смуги Болінджера)' },
    text: {
      ENG: 'A dynamic price corridor with a central moving average and upper/lower boundaries that expand as volatility rises and contract during calm periods.',
      RUS: 'Динамический ценовой коридор из трёх линий — центральной скользящей средней и двух границ сверху/снизу, которые расширяются при росте волатильности и сужаются в спокойные периоды.',
      UKR: 'Динамічний ціновий коридор із трьох ліній — центральної ковзної середньої та двох меж зверху/знизу, які розширюються зі зростанням волатильності й звужуються в спокійні періоди.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'Bollinger Bands form a dynamic price corridor of three lines: a central moving average and upper/lower boundaries that expand when volatility rises and contract during calm periods.' },
        { label: 'Mathematics and calculation', text: 'The middle band is the simple moving average over N candles: MB = SMA_N. Standard deviation σ is calculated over the same N candles to measure how far prices usually deviate from SMA. The upper and lower bands use multiplier k, normally 2: UB = MB + kσ and LB = MB − kσ. When the market is calm, σ is small and the bands contract; after large candles, σ rises and the channel expands.' },
        { label: 'Periods and behavior', text: 'A short period, for example 10–14 with multiplier 1.5–2, reacts quickly to local spikes and pullbacks but is also more affected by short-term noise. The standard period is 20 with multiplier 2 and is a classic setting for most charts, showing the average volatility corridor and compression phases. A longer period, such as 50 with multiplier 2–2.5, creates a wider, calmer corridor for large volatility and higher-timeframe ranges, but responds more slowly to a change in market regime.' },
        { label: 'How to read it on the chart', text: 'A squeeze occurs when the corridor noticeably narrows, volatility has fallen, and the market may be preparing for a strong move in one direction. In a strong trend, price can travel along the upper or lower band, causing the channel to expand. A touch or break of a boundary followed by a return inside the band can indicate a pullback toward the middle line in a range or after weakening momentum.' },
        { label: 'Why it is needed in a trade', text: 'Bollinger Bands help spot periods of calm before an impulse, assess current volatility width, and avoid expecting a deep reversal where price is simply moving along the band in a trend.' },
        { label: 'Common beginner mistake', text: 'Do not interpret touching the upper band as “expensive, short now” or the lower band as “cheap, buy now.” In a strong trend, price can continue along or beyond a band and stop out countertrend entries.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Динамический ценовой коридор из трёх линий — центральной скользящей средней и двух границ сверху/снизу, которые расширяются при росте волатильности и сужаются в спокойные периоды.' },
        { label: 'Математика и расчёт', text: 'Средняя линия (Middle Band) = простая скользящая средняя за N свечей: MB = SMA_N. Считается стандартное отклонение цены (σ) за те же N свечей — показатель того, насколько сильно цены в среднем отклоняются от SMA. Верхняя и нижняя полосы строятся с множителем k (обычно k = 2): UB = MB + kσ, LB = MB - kσ. Логика: при спокойном рынке σ мал, и полосы сжимаются; при резких свечах σ растёт, и канал расширяется.' },
        { label: 'Периоды (интервалы) индикатора и как они себя ведут', text: 'Короткий период (например, 10–14 с множителем 1.5–2): канал быстрее реагирует на локальные всплески и откаты, но чаще расширяется/сужается от кратковременного шума. Стандартный период (20 и множитель 2): классическая настройка для большинства графиков — хорошо отражает средний коридор волатильности и фазы сжатия. Длинный период (например, 50 с множителем 2–2.5): более широкий и спокойный коридор для оценки крупной волатильности и старших диапазонов, но медленнее реагирует на смену режима.' },
        { label: 'Как читать на графике', text: 'Сжатие полос («сквиз»): коридор заметно сужается — волатильность упала, и рынок часто готовит сильный импульсный выход в одну из сторон. Хождение вдоль полосы: в сильном тренде цена может «идти по верхней полосе» (вверх) или «по нижней» (вниз), расширяя канал. Касание/выход за границу с возвратом внутрь: в боковике или на затухающем импульсе может указывать на откат к средней линии.' },
        { label: 'Зачем нужно в сделке', text: 'Помогает замечать моменты затишья перед импульсом, оценивать ширину текущей волатильности и не ждать глубокого разворота там, где цена просто «едет по полосе» в тренде.' },
        { label: 'Частая ошибка новичка', text: 'Воспринимать касание верхней полосы как «дорого, надо шортить», а нижней — как «дёшево, надо покупать» — при сильном тренде цена легко пробивает/ведёт по границе полосы, вынося контртрендовые входы.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Динамічний ціновий коридор із трьох ліній — центральної ковзної середньої та двох меж зверху/знизу, які розширюються зі зростанням волатильності й звужуються в спокійні періоди.' },
        { label: 'Математика і розрахунок', text: 'Середня лінія (Middle Band) = проста ковзаюча середня за N свічок: MB = SMA_N. Розраховується стандартне відхилення ціни (σ) за ті самі N свічок — показник того, наскільки сильно ціни в середньому відхиляються від SMA. Верхня та нижня смуги будуються з множником k (зазвичай k = 2): UB = MB + kσ, LB = MB - kσ. Логіка: у спокійному ринку σ мале, і смуги стискаються; при різких свічках σ росте, і канал розширюється.' },
        { label: 'Періоди (інтервали) індикатора і як вони поводяться', text: 'Короткий період (наприклад, 10–14 із множником 1.5–2): канал швидше реагує на локальні сплески та відкати, але частіше розширюється/звужується через короткостроковий шум. Стандартний період (20 і множник 2): класичне налаштування для більшості графіків — добре відображає середній коридор волатильності та фази стискання. Довгий період (наприклад, 50 із множником 2–2.5): ширший і спокійний коридор для оцінки великої волатильності та старших діапазонів, але повільніше реагує на зміну режиму.' },
        { label: 'Як читати на графіку', text: 'Стискання смуг («сквиз»): коридор заметно звужується — волатильність упала, і ринок часто готує сильний імпульсний вихід в один із боків. Рух вздовж смуги: у сильному тренді ціна може «йти по верхній смузі» (вгору) або «по нижній» (вниз), розширюючи канал. Дотик/вихід за межу з поверненням всередину: у боковику або на затухаючому імпульсі може вказувати на відкат до середньої лінії.' },
        { label: 'Навіщо потрібно в угоді', text: 'Допомагає помічати моменти затишшя перед імпульсом, оцінювати ширину поточної волатильності та не чекати глибокого розвороту там, де ціна просто «їде по смузі» в тренді.' },
        { label: 'Поширена помилка новачка', text: 'Сприймати дотик верхньої смуги як «дорого, треба шортити», а нижньої — як «дешево, треба купувати» — у сильному тренді ціна легко пробиває або йде вздовж межі смуги, зносячи контртрендові входи.' }
      ]
    }
  },
  {
    id: 'atr',
    title: { ENG: 'ATR (Average True Range)', RUS: 'ATR (Average True Range)', UKR: 'ATR (Average True Range)' },
    text: {
      ENG: 'An indicator of real volatility in price units (points/dollars) that shows the average candle range over a selected period, including gaps or jumps from the previous close.',
      RUS: 'Индикатор реальной волатильности в ценовых единицах (пунктах/долларах), который показывает, какой средний размах имеют свечи за выбранный период с учётом разрывов/прострелов от прошлого закрытия.',
      UKR: 'Індикатор реальної волатильності в цінових одиницях (пунктах/доларах), який показує, який середній розмах мають свічки за вибраний період з урахуванням розривів/прострілів від попереднього закриття.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'ATR is real volatility in price units (points/dollars). It shows the average candle range over a selected period, including gaps or jumps from the previous close.' },
        { label: 'Mathematics and calculation', text: 'For each candle, the True Range (TR) is the maximum of three values: TR = max(High − Low, |High − Close(t−1)|, |Low − Close(t−1)|). ATR is then the smoothed average of TR, usually calculated with Wilder’s RMA method over period N, with 14 being the standard setting. ATR does not indicate price direction — it measures the market’s current step size.' },
        { label: 'Periods and behavior', text: 'A short period (ATR 7 or 10) adjusts faster to sudden increases or decreases in volatility, but also reacts more sharply to individual abnormal candles. The standard period (ATR 14) is the baseline for current market noise and average candle range. A longer period (ATR 21 or 28) provides a smoother measure of background volatility and responds less to a short-term spike.' },
        { label: 'How to read it on the chart', text: 'A rising ATR means volatility is increasing: moves become wider and faster, so position size may need to be reduced. A falling ATR means the market is calming down and the oscillation range is contracting. The ATR value on a particular candle or section shows the asset’s approximate normal noise.' },
        { label: 'Why it is needed in a trade', text: 'ATR is one of the most practical tools for calculating stop-losses and targets. It helps place stops beyond normal market noise, for example using a fraction or multiple of ATR, and adjust position size for the resulting stop distance.' },
        { label: 'Common beginner mistake', text: 'Do not place a stop too close during a quiet period or ignore what happens when volatility rises: the same fixed stop in points may be triggered by ordinary price fluctuations. A wider stop also requires recalculating position size.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Индикатор реальной волатильности в ценовых единицах (пунктах/долларах), который показывает, какой средний размах имеют свечи за выбранный период с учётом разрывов/прострелов от прошлого закрытия.' },
        { label: 'Математика и расчёт', text: 'Сначала для каждой свечи считается истинный диапазон (True Range, TR) как максимум из трёх величин: TR = max(High - Low, |High - Close(t-1)|, |Low - Close(t-1)|). Затем ATR вычисляется как сглаженное среднее (чаще всего по методу Уайлдера RMA) значений TR за период N (стандартно 14). Логика: ATR не показывает направление цены — он измеряет только «размер шага» рынка на текущем интервале.' },
        { label: 'Периоды (интервалы) индикатора и как они себя ведут', text: 'Короткий период (ATR 7 / ATR 10): быстрее подстраивается под внезапные всплески или затишье волатильности, но сильнее дёргается на единичных аномальных свечах. Стандартный период (ATR 14): базовый ориентир текущего рыночного шума и среднего размаха свечей. Длинный период (ATR 21 / ATR 28): более сглаженный показатель фоновой волатильности, меньше реагирует на кратковременный всплеск.' },
        { label: 'Как читать на графике', text: 'Растущий ATR — волатильность увеличивается, движения становятся шире и быстрее (нужен более осторожный объём позиции). Падающий ATR — рынок успокаивается, амплитуда колебаний сжимается. Значение ATR на конкретной свече/участке показывает примерный «нормальный шум» актива.' },
        { label: 'Зачем нужно в сделке', text: 'Один из самых практичных инструментов для расчёта стоп-лосса и целей — помогает ставить стоп за пределами обычного рыночного шума (например, с учётом доли или кратности ATR) и подбирать размер позиции под этот стоп.' },
        { label: 'Частая ошибка новичка', text: 'Ставить стоп слишком близко в спокойный момент и не учитывать, что при росте волатильности (ATR) тот же стоп в пунктах начинает сносить обычным колебанием цены — либо забывать пересчитывать размер позиции при широком стопе.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Індикатор реальної волатильності в цінових одиницях (пунктах/доларах), який показує, який середній розмах мають свічки за вибраний період з урахуванням розривів/прострілів від попереднього закриття.' },
        { label: 'Математика і розрахунок', text: 'Спочатку для кожної свічки розраховується істинний діапазон (True Range, TR) як максимум із трьох величин: TR = max(High - Low, |High - Close(t-1)|, |Low - Close(t-1)|). Потім ATR розраховується як згладжене середнє (найчастіше методом Уайлдера RMA) значень TR за період N (стандартно 14). Логіка: ATR не показує напрямок ціни — він вимірює лише «розмір кроку» ринку на поточному інтервалі.' },
        { label: 'Періоди (інтервали) індикатора і як вони поводяться', text: 'Короткий період (ATR 7 / ATR 10): швидше пристосовується до раптових сплесків або затишшя волатильності, але сильніше дрижить на окремих аномальних свічках. Стандартний період (ATR 14): базовий орієнтир поточного ринкового шуму та середнього розмаху свічок. Довгий період (ATR 21 / ATR 28): більш згладжений показник фонової волатильності, менше реагує на короткостроковий сплеск.' },
        { label: 'Як читати на графіку', text: 'Зростаючий ATR — волатильність збільшується, рухи стають ширшими й швидшими (потрібно обережніше підбирати обсяг позиції). Падаючий ATR — ринок заспокоюється, амплітуда коливань стискається. Значення ATR на конкретній свічці/ділянці показує приблизний «нормальний шум» активу.' },
        { label: 'Навіщо потрібно в угоді', text: 'Один із найпрактичних інструментів для розрахунку стоп-лосу та цілей — допомагає ставити стоп за межами звичайного ринкового шуму (наприклад, з урахуванням частки або кратності ATR) і підбирати розмір позиції під цей стоп.' },
        { label: 'Поширена помилка новачка', text: 'Ставити стоп занадто близько у спокійний момент і не враховувати, що при зростанні волатильності (ATR) той самий стоп у пунктах починає зноситися звичайним коливанням ціни — або забувати перераховувати розмір позиції при широкому стопі.' }
      ]
    }
  },
  {
    id: 'keltner-channels',
    title: { ENG: 'Keltner Channels / Donchian Channels', RUS: 'Каналы Кельтнера / Каналы Дончиана', UKR: 'Канали Кельтнера / Канали Дончіана' },
    text: {
      ENG: 'Two different price-channel types: Keltner Channels build dynamic volatility boundaries around a moving average using ATR, while Donchian Channels show the highest highs and lowest lows over a selected number of candles.',
      RUS: 'Два разных типа ценовых каналов: канал Кельтнера строит динамические границы волатильности вокруг скользящей средней с помощью ATR, а канал Дончиана показывает чистые максимумы и минимумы за выбранное число свечей.',
      UKR: 'Два різні типи цінових каналів: канал Кельтнера будує динамічні межі волатильності навколо ковзаючої середньої за допомогою ATR, а канал Дончіана показує чисті максимуми та мінімуми за вибрану кількість свічок.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'Keltner Channels create dynamic volatility boundaries around a moving average using ATR. Donchian Channels show the highest highs and lowest lows over a selected number of candles.' },
        { label: 'Mathematics and calculation', text: 'For Keltner Channels, the central line is usually EMA_N, often 20, while the upper and lower boundaries use ATR_M, often 10 or 20, with multiplier k, often 1.5 or 2: Upper = EMA_N + k × ATR_M and Lower = EMA_N − k × ATR_M. For Donchian Channels, the upper line is the highest high over the last N candles, the lower line is the lowest low over the last N candles, and the middle line is often (Upper + Lower) / 2. Keltner relies on average price and ATR and responds more smoothly to volatility, while Donchian directly tracks extremes of the selected window.' },
        { label: 'Periods and behavior', text: 'Short periods of 10–14 show local exits and pullbacks faster, but also produce more false breaks on lower timeframes and in ranges. Medium periods around 20 are a classic balance: in Keltner they help assess trend pullbacks toward the EMA or bands, while in Donchian they highlight local range breaks. Long periods of 50 or more reflect larger extreme levels in Donchian or a wider trend corridor in Keltner. They filter small noise but confirm changes in direction later.' },
        { label: 'How to read it on the chart', text: 'For Keltner, movement inside a sloping channel indicates trend bias; pullbacks toward the central EMA or channel boundary are often used to seek trend entries. For Donchian, touching the upper boundary means a high over the last N candles has been updated, while touching the lower boundary means a low has been updated. An exit beyond the boundary is used as a breakout reference, and a return inside can indicate a false breakout.' },
        { label: 'Why it is needed in a trade', text: 'Both channels help formalize corridor boundaries: through volatility with Keltner or through actual candle extremes with Donchian. They are used for trend pullbacks and breakout setups.' },
        { label: 'Common beginner mistake', text: 'Do not treat every exit beyond a Keltner or Donchian boundary as a guaranteed start of a large trend. Confirm it with volume, market structure, and the higher-timeframe context.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Два разных типа ценовых каналов: канал Кельтнера строит динамические границы волатильности вокруг скользящей средней с помощью ATR, а канал Дончиана показывает чистые максимумы и минимумы за выбранное число свечей.' },
        { label: 'Математика и расчёт', text: 'Keltner Channels: центральная линия обычно EMA_N (часто 20), а верхняя и нижняя границы строятся через волатильность ATR за период M (часто 10 или 20) с множителем k (часто 1.5 или 2): Upper = EMA_N + k × ATR_M, Lower = EMA_N - k × ATR_M. Donchian Channels: верхняя линия = наивысший максимум (Highest High) за последние N свечей, нижняя линия = наименьший минимум (Lowest Low) за последние N свечей, средняя часто = (Upper + Lower) / 2. Логика: Кельтнер опирается на среднюю цену и ATR (плавнее реагирует на волатильность), а Дончиан напрямую фиксирует пробитые/удержанные экстремумы окна.' },
        { label: 'Периоды (интервалы) индикатора и как они себя ведут', text: 'Короткие периоды (10–14): быстрее показывают локальные выходы за границы и откаты, но чаще дают ложные пробои на младших таймфреймах и в боковике. Средние периоды (20): классика для оценки рабочего коридора — в Кельтнере удобно смотреть трендовые откаты к средней/полосам, в Дончиане — локальные пробои диапазона. Длинные периоды (50+): отражают более крупные уровни экстремумов (у Дончиана) или широкий трендовый коридор (у Кельтнера), меньше реагируют на мелкий шум, но позже фиксируют смену движения.' },
        { label: 'Как читать на графике', text: 'Keltner: движение внутри канала в сторону его наклона указывает на трендовый фон; откат к центральной EMA или границе канала часто используют для поиска входа по тренду. Donchian: касание верхней границы означает обновление максимума за N свечей, нижней — обновление минимума; выход за границу часто используют как ориентир пробоя, а возврат внутрь — как признак ложного пробоя.' },
        { label: 'Зачем нужно в сделке', text: 'Помогают формализовать границы коридора — через волатильность (Keltner) или через реальные экстремумы свечей (Donchian) — для работы с откатами и пробоями.' },
        { label: 'Частая ошибка новичка', text: 'Воспринимать любой выход за границу канала Дончиана или Кельтнера как гарантированный старт большого тренда без проверки объёма, структуры и старшего контекста.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Два різні типи цінових каналів: канал Кельтнера будує динамічні межі волатильності навколо ковзаючої середньої за допомогою ATR, а канал Дончіана показує чисті максимуми та мінімуми за вибрану кількість свічок.' },
        { label: 'Математика і розрахунок', text: 'Keltner Channels: центральна лінія зазвичай EMA_N (часто 20), а верхня й нижня межі будуються через волатильність ATR за період M (часто 10 або 20) із множником k (часто 1.5 або 2): Upper = EMA_N + k × ATR_M, Lower = EMA_N - k × ATR_M. Donchian Channels: верхня лінія = найвищий максимум (Highest High) за останні N свічок, нижня лінія = найнижчий мінімум (Lowest Low) за останні N свічок, середня часто = (Upper + Lower) / 2. Логіка: Кельтнер спирається на середню ціну та ATR (плавніше реагує на волатильність), а Дончіан напряму фіксує пробиті/утримані екстремуми вікна.' },
        { label: 'Періоди (інтервали) індикатора і як вони поводяться', text: 'Короткі періоди (10–14): швидше показують локальні виходи за межі та відкати, але частіше дають хибні пробої на молодших таймфреймах і в боковику. Середні періоди (20): класика для оцінки робочого коридору — у Кельтнера зручно дивитися трендові відкати до середньої/смуг, у Дончіана — локальні пробої діапазону. Довгі періоди (50+): відображають більші рівні екстремумів (у Дончіана) або широкий трендовий коридор (у Кельтнера), менше реагують на дрібний шум, але пізніше фіксують зміну руху.' },
        { label: 'Як читати на графіку', text: 'Keltner: рух всередині каналу в бік його нахилу вказує на трендовий фон; відкат до центральної EMA або межі каналу часто використовують для пошуку входу за трендом. Donchian: дотик верхньої межі означає оновлення максимуму за N свічок, нижньої — оновлення мінімуму; вихід за межу часто використовують як орієнтир пробою, а повернення всередину — як ознаку хибного пробою.' },
        { label: 'Навіщо потрібно в угоді', text: 'Допомагають формалізувати межі коридору — через волатильність (Keltner) або через реальні екстремуми свічок (Donchian) — для роботи з відкатами та пробоями.' },
        { label: 'Поширена помилка новачка', text: 'Сприймати будь-який вихід за межу каналу Дончіана або Кельтнера як гарантований старт великого тренду без перевірки обсягу, структури та старшого контексту.' }
      ]
    }
  },
  {
    id: 'volume-delta-cvd',
    title: { ENG: 'Volume and Delta / CVD', RUS: 'Volume и Delta / CVD', UKR: 'Volume і Delta / CVD' },
    text: {
      ENG: 'Volume shows the total traded volume for a candle, Delta shows the difference between aggressive market buys and market sells inside the candle, and Cumulative Volume Delta (CVD) is the running sum of that difference over time.',
      RUS: 'Volume показывает общий объём торгов за свечу, Delta — разницу между агрессивными рыночными покупками и рыночными продажами внутри свечи, а CVD (Cumulative Volume Delta) — накопленную сумму этой разницы во времени.',
      UKR: 'Volume показує загальний обсяг торгів за свічку, Delta — різницю між агресивними ринковими купівлями та ринковими продажами всередині свічки, а CVD (Cumulative Volume Delta) — накопичену суму цієї різниці в часі.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'Volume shows the total amount traded in a candle, measured in coins or dollars. Delta is the difference between aggressive market buys and market sells inside that candle. Cumulative Volume Delta (CVD) is the accumulated sum of Delta over time.' },
        { label: 'Mathematics and calculation', text: 'Volume = Buy Volume + Sell Volume. Delta = Buy Volume − Sell Volume, where Buy Volume consists of trades executed by market buyers at the ask and Sell Volume consists of trades executed by market sellers at the bid. CVD(t) = CVD(t−1) + Delta(t). Volume confirms participation; positive Delta indicates a market-buyer advantage, while CVD shows where aggression is shifting over a longer period.' },
        { label: 'Periods and calculation windows', text: 'Per-candle Volume and Delta on 1-minute to daily charts measure the strength of a specific candle, breakout, or reaction to a level. On 1-minute to 5-minute charts, they contain more noise from small market orders. Intraday CVD resets at the session or day boundary and shows who dominates through market aggression during the session. A broader or anchored CVD covers several days or starts from a key reversal and reflects medium-term accumulation of market aggression and potential divergences between price and order flow.' },
        { label: 'How to read it on the chart or in clusters', text: 'A breakout with high Volume and strong positive Delta confirms support from real aggressive buyers. Absorption occurs when Delta is strongly positive but price stalls or falls: a large seller with limit orders is absorbing the demand. The same logic applies in reverse to selling. A price/CVD divergence occurs when price makes a new high but CVD remains below its previous peak, showing that buyers are not supporting new highs with the same aggression.' },
        { label: 'Why it is needed in a trade', text: 'Volume and Delta help distinguish a genuine breakout from an empty push without volume and reveal moments when a limit-order player is stopping the impulse.' },
        { label: 'Common beginner mistake', text: 'Do not assume that negative Delta automatically means price will fall. Price can rise through limit buys or passive buy absorption even when Delta is negative.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Volume показывает общий объём торгов за свечу (сколько монет или долларов проторговано), Delta — разницу между агрессивными рыночными покупками и рыночными продажами внутри свечи, а CVD (Cumulative Volume Delta) — накопленную сумму этой разницы во времени.' },
        { label: 'Математика и расчёт', text: 'Volume = V_buy + V_sell — сумма всех сделок по рынку за свечу. Delta = V_buy - V_sell, где V_buy — объём сделок, исполненных рыночными покупками по цене Ask (удары по продавцам), а V_sell — рыночными продажами по цене Bid (удары по покупателям). CVD_t = CVD_{t-1} + Delta_t — накопленный итог дельты от выбранной точки отсчёта. Логика: высокий Volume подтверждает участие игроков, положительная Delta показывает перевес рыночных покупателей, а CVD показывает, куда смещается агрессия на дистанции.' },
        { label: 'Периоды (интервалы) и расчётные окна', text: 'Посвечный Volume и Delta (1m–1D): оценивают силу конкретной свечи, пробоя или реакции на уровне в моменте; на младших ТФ (1m–5m) много шума от мелких рыночных ордеров. Внутридневной CVD (сброс за сессию/день): показывает, кто доминирует по рыночным ударам в рамках текущих суток; удобен для интрадея и поиска поглощения. Сквозной / якорный CVD (за несколько дней или от ключевого разворота): отражает среднесрочное накопление рыночной агрессии и помогает искать крупные дивергенции между ценой и потоком ордеров.' },
        { label: 'Как читать на графике / в кластерах', text: 'Пробой уровня на высоком Volume и сильной положительной Delta подтверждает, что движение поддержано реальными агрессивными покупками. Абсорбция (поглощение): Delta сильно положительная (много покупок по рынку), но цена стоит на месте или падает — значит, крупный продавец лимитными заявками поглощает весь спрос (и зеркально для продаж). Дивергенция цены и CVD: цена обновляет максимум, а CVD ниже прошлого пика — новые максимумы делаются уже без прежней агрессии покупателей.' },
        { label: 'Зачем нужно в сделке', text: 'Помогает отличать истинный пробой от пустого прокола без объёма и замечать моменты, когда лимитный игрок останавливает импульс.' },
        { label: 'Частая ошибка новичка', text: 'Считать, что отрицательная Delta автоматически означает «цена сейчас упадёт» — если цену толкают вверх лимитными заявками или пассивным откупом, рынок может расти даже при отрицательной дельте.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Volume показує загальний обсяг торгів за свічку (скільки монет або доларів проторговано), Delta — різницю між агресивними ринковими купівлями та ринковими продажами всередині свічки, а CVD (Cumulative Volume Delta) — накопичену суму цієї різниці в часі.' },
        { label: 'Математика і розрахунок', text: 'Volume = V_buy + V_sell — сума всіх угод за ринком за свічку. Delta = V_buy - V_sell, де V_buy — обсяг угод, виконаних ринковими купівлями за ціною Ask (удари по продавцях), а V_sell — ринковими продажами за ціною Bid (удари по покупцях). CVD_t = CVD_{t-1} + Delta_t — накопичений підсумок дельти від вибраної точки відліку. Логіка: високий Volume підтверджує участь гравців, позитивна Delta показує перевагу ринкових покупців, а CVD показує, куди зміщується агресія на дистанції.' },
        { label: 'Періоди (інтервали) і розрахункові вікна', text: 'Посвічковий Volume і Delta (1m–1D): оцінюють силу конкретної свічки, пробою або реакції на рівні в моменті; на молодших ТФ (1m–5m) багато шуму від дрібних ринкових ордерів. Внутрішньоденний CVD (скидання за сесію/день): показує, хто домінує за ринковими ударами протягом поточної доби; зручний для інтрадею та пошуку поглинання. Сквозний / якірний CVD (за кілька днів або від ключового розвороту): відображає середньострокове накопичення ринкової агресії та допомагає знаходити великі дивергенції між ціною та потоком ордерів.' },
        { label: 'Як читати на графіку / у кластерах', text: 'Пробій рівня на високому Volume та сильній позитивній Delta підтверджує, що рух підтриманий реальними агресивними покупками. Абсорбція (поглинання): Delta сильно позитивна (багато покупок за ринком), але ціна стоїть на місці або падає — значить, великий продавець лімітними заявками поглинає весь попит (і дзеркально для продажів). Дивергенція ціни та CVD: ціна оновлює максимум, а CVD нижче попереднього піку — нові максимуми створюються вже без попередньої агресії покупців.' },
        { label: 'Навіщо потрібно в угоді', text: 'Допомагає відрізняти справжній пробій від порожнього проколу без обсягу та помічати моменти, коли лімітний гравець зупиняє імпульс.' },
        { label: 'Поширена помилка новачка', text: 'Вважати, що негативна Delta автоматично означає «ціна зараз упаде» — якщо ціну тягнуть вгору лімітними заявками або пасивним відкупом, ринок може зростати навіть за негативної дельти.' }
      ]
    }
  },
  {
    id: 'volume-profile',
    title: { ENG: 'Volume Profile (POC, VAH, VAL)', RUS: 'Volume Profile (POC, VAH, VAL)', UKR: 'Volume Profile (POC, VAH, VAL)' },
    text: {
      ENG: 'A horizontal histogram showing how much volume was traded at each price level over a selected period. It highlights zones of accepted or “fair” price and low-volume gaps through which price can move quickly.',
      RUS: 'Горизонтальная гистограмма, которая показывает, сколько объёма было проторговано на каждом ценовом уровне за выбранный отрезок времени — выделяет зоны, где рынку было комфортно торговаться («справедливая цена»), и «пустоты», которые цена пролетала быстро.',
      UKR: 'Горизонтальна гістограма, яка показує, скільки обсягу було проторговано на кожному ціновому рівні за вибраний відрізок часу — виділяє зони, де ринку було комфортно торгуватися («справедлива ціна»), і «пустоти», які ціна пролітала швидко.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'Volume Profile is a horizontal histogram showing how much volume was traded at each price level over a selected period. It highlights zones where trading was comfortable for the market (a “fair” price) and low-volume gaps through which price moved quickly.' },
        { label: 'Mathematics and calculation', text: 'The selected price range is divided into horizontal buckets or ticks, and the volume of trades executed at each level is added together. POC (Point of Control) is the price level with the maximum traded volume in the profile. VA (Value Area) is the price range around POC containing a standard 70% of total volume for the selected period. VAH (Value Area High) and VAL (Value Area Low) are the upper and lower boundaries of that 70% Value Area.' },
        { label: 'Periods and construction windows', text: 'A session or daily profile is built for each trading day and helps trade intraday activity around previous POC, VAH, and VAL levels. A weekly or monthly profile shows larger balance zones that act as strong swing-trading magnets and boundaries. A fixed-range profile is anchored manually to a specific range or impulse wave to reveal the control point of that exact accumulation.' },
        { label: 'How to read it on the chart', text: 'HVN nodes and POC represent balance and attraction zones where price often slows, rejects, or becomes range-bound. LVN nodes or low-volume gaps indicate areas with few trades, so price can move through them quickly toward the next volume node. Leaving the Value Area and holding above VAH or below VAL is a common signal that the market is leaving balance for directional movement.' },
        { label: 'Why it is needed in a trade', text: 'Volume Profile provides objective horizontal support and resistance zones based on actual traded volume rather than subjective lines.' },
        { label: 'Common beginner mistake', text: 'Do not draw a volume profile over a random chart section without linking it to the logic of a range or session, or expect an ideal bounce from POC during a strong trend with no pullback.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Горизонтальная гистограмма, которая показывает, сколько объёма было проторговано на каждом ценовом уровне за выбранный отрезок времени — выделяет зоны, где рынку было комфортно торговаться («справедливая цена»), и «пустоты», которые цена пролетала быстро.' },
        { label: 'Математика и расчёт', text: 'Весь ценовой диапазон выбранного участка делится на горизонтальные ценовые шаги (бакеты/тики), и для каждого уровня суммируется весь объём сделок, прошедших по этой цене. POC (Point of Control): ценовой уровень с максимальным проторгованным объёмом в профиле. VA (Value Area — зона стоимости): диапазон цен вокруг POC, в котором прошло 70% (стандартно) всего объёма выбранного периода. VAH (Value Area High) и VAL (Value Area Low): верхняя и нижняя границы зоны стоимости (70% объёма).' },
        { label: 'Периоды (интервалы) и окна построения', text: 'Сессионный / дневной профиль (Session / Daily VP): строится за каждые сутки; помогает работать внутри дня от вчерашних POC, VAH и VAL. Недельный / месячный профиль (Weekly / Monthly VP): показывает крупные зоны баланса старшего порядка, которые выступают сильными магнитами и рубежами в свинге. Фиксированный диапазон (Fixed Range VP): натягивается вручную на конкретный боковик или импульсную волну, чтобы увидеть точку контроля именно этого накопления.' },
        { label: 'Как читать на графике', text: 'HVN (узлы высокого объёма) и POC: зоны баланса и притяжения — цена часто тормозит у них, отбивается или «залипает» вокруг. LVN (узлы низкого объёма / «пустоты»): зоны, где было мало сделок — при пробое в такую область цена часто проходит её быстро до следующего объёмного узла. Выход из Value Area и закрепление за VAH/VAL: сигнал выхода из баланса в направленное движение.' },
        { label: 'Зачем нужно в сделке', text: 'Даёт объективные горизонтальные зоны поддержки/сопротивления, основанные на реальном проторгованном объёме, а не на субъективных линиях.' },
        { label: 'Частая ошибка новичка', text: 'Натягивать профиль объёма на случайный кусок графика без привязки к логике диапазона или сессии, либо ждать идеального отскока от POC в момент сильного безоткатного тренда.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Горизонтальна гістограма, яка показує, скільки обсягу було проторговано на кожному ціновому рівні за вибраний відрізок часу — виділяє зони, де ринку було комфортно торгуватися («справедлива ціна»), і «пустоти», які ціна пролітала швидко.' },
        { label: 'Математика і розрахунок', text: 'Весь ціновий діапазон вибраної ділянки ділиться на горизонтальні цінові кроки (бакети/тики), і для кожного рівня сумується весь обсяг угод, що пройшли за цією ціною. POC (Point of Control): ціновий рівень із максимальним проторгованим обсягом у профілі. VA (Value Area — зона вартості): діапазон цін навколо POC, у якому пройшло 70% (стандартно) всього обсягу вибраного періоду. VAH (Value Area High) і VAL (Value Area Low): верхня та нижня межі зони вартості (70% обсягу).' },
        { label: 'Періоди (інтервали) і вікна побудови', text: 'Сесійний / денний профіль (Session / Daily VP): будується за кожну добу; допомагає працювати всередині дня від попередніх POC, VAH і VAL. Тижневий / місячний профіль (Weekly / Monthly VP): показує великі зони балансу старшого порядку, які виступають сильними магнітами та рубежами у свінгу. Фіксований діапазон (Fixed Range VP): натягується вручну на конкретний боковик або імпульсну хвилю, щоб побачити точку контролю саме цього накопичення.' },
        { label: 'Як читати на графіку', text: 'HVN (вузли високого обсягу) і POC: зони балансу та тяжіння — ціна часто гальмує біля них, відбивається або «залипає» навколо. LVN (вузли низького обсягу / «пустоти»): зони, де було мало угод — під час пробою в таку область ціна часто проходить її швидко до наступного обсягового вузла. Вихід із Value Area і закріплення за VAH/VAL: сигнал виходу з балансу в спрямований рух.' },
        { label: 'Навіщо потрібно в угоді', text: 'Дає обʼєктивні горизонтальні зони підтримки/опору, засновані на реальному проторгованому обсязі, а не на субʼєктивних лініях.' },
        { label: 'Поширена помилка новачка', text: 'Натягувати профіль обсягу на випадкову ділянку графіка без привʼязки до логіки діапазону або сесії, або чекати ідеального відскоку від POC під час сильного безвідкатного тренду.' }
      ]
    }
  },
  {
    id: 'open-interest',
    title: { ENG: 'Open Interest (OI)', RUS: 'Open Interest (OI — Открытый интерес)', UKR: 'Open Interest (OI — Відкритий інтерес)' },
    text: {
      ENG: 'The total number of open futures or derivatives contracts for an asset that have not yet been closed or liquidated. It shows whether new money and positions are entering the market or participants are closing old trades.',
      RUS: 'Общее количество открытых фьючерсных/деривативных контрактов по монете в данный момент, которые ещё не закрыты и не ликвидированы — показывает, приходят ли в рынок новые деньги и позиции или участники просто закрывают старые сделки.',
      UKR: 'Загальна кількість відкритих фʼючерсних/деривативних контрактів монети на цей момент, які ще не закриті й не ліквідовані — показує, чи надходять у ринок нові гроші та позиції, чи учасники просто закривають старі угоди.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'Open Interest is the total number of open futures or derivatives contracts for an asset that have not yet been closed or liquidated. It shows whether new money and positions are entering the market or participants are closing old trades.' },
        { label: 'Mathematics and calculation', text: 'When a new contract is opened, a buyer/long and seller/short are both created and OI increases by +1. When both parties close existing positions, OI decreases by −1. When one participant closes a position and a new participant opens one in its place, OI remains unchanged at 0. Volume counts all trades during a period, including closes and transfers, while OI shows the net change in the number of open positions.' },
        { label: 'Periods and horizons', text: 'Lower intervals of 5–15 minutes show sudden intraday increases in position building or cascade liquidations during an impulse. Medium intervals of 1–4 hours are the main working scale for determining whether a trend or breakout is supported by new contracts. Daily and multi-day OI trends show overall market leverage; a record-high OI in a range often precedes a strong squeeze.' },
        { label: 'How to read it on the chart or terminal', text: 'Price up + OI up means new positions are entering in support of growth, a strong impulse until overheating. Price up + OI down means growth comes mainly from closing shorts (a short squeeze), rather than new longs. Price down + OI up means new shorts are opening and selling pressure is increasing. Price down + OI down means old longs are closing or being liquidated through capitulation or position unloading.' },
        { label: 'Why it is needed in a trade', text: 'OI helps distinguish a live trend supported by capital inflow from a move caused mainly by closing stop losses and reveals potential market overheating by leverage.' },
        { label: 'Common beginner mistake', text: 'Do not confuse Open Interest with trading Volume or assume that rising OI means everyone is buying. Every contract always includes a long and a short. Use the combined signal of Price + OI + Funding/Delta.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Общее количество открытых фьючерсных/деривативных контрактов по монете в данный момент, которые ещё не закрыты и не ликвидированы — показывает, приходят ли в рынок новые деньги и позиции или участники просто закрывают старые сделки.' },
        { label: 'Математика и расчёт', text: 'Каждый новый открытый контракт требует двух сторон (покупателя/лонг и продавца/шорт) и увеличивает OI на +1. Когда обе стороны закрывают существующие позиции, OI уменьшается на -1. Когда один участник закрывает позицию, а новый открывает на его месте, OI не меняется (0). Логика: Volume считает все сделки за период (включая закрытия и перепродажи), а OI показывает именно чистое изменение числа открытых позиций.' },
        { label: 'Периоды (интервалы) и горизонты оценки', text: 'Младшие интервалы (5m–15m): показывают резкие внутридневные всплески набора позиций или каскадные закрытия/ликвидации на импульсе. Средние интервалы (1h–4h): основной рабочий масштаб для оценки того, поддерживается ли тренд или пробой притоком новых контрактов. Дневные/многодневные тренды OI: показывают общее накопление кредитного плеча на рынке — высокий рекордный OI в боковике часто предшествует сильному выносу («сквизу»).' },
        { label: 'Как читать на графике / в терминале', text: 'Цена растёт + OI растёт: в рынок заходят новые позиции в поддержку роста (сильный импульс, пока не перегреется). Цена растёт + OI падает: рост идёт в основном за счёт закрытия старых шортов (шорт-сквиз), а не притока новых лонгов. Цена падает + OI растёт: открываются новые шорты, давление продавцов усиливается. Цена падает + OI падает: закрываются/ликвидируются старые лонги (капитуляция/разгрузка позиций).' },
        { label: 'Зачем нужно в сделке', text: 'Помогает отличать живой тренд с притоком капитала от движения на закрытии чужих стопов и заранее видеть перегрев рынка плечами.' },
        { label: 'Частая ошибка новичка', text: 'Путать Open Interest с объёмом торгов (Volume) или думать, что рост OI означает «все покупают» — в каждом контракте всегда равное число лонгов и шортов, важна связка Цена + OI + Фандинг/Дельта.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Загальна кількість відкритих фʼючерсних/деривативних контрактів монети на цей момент, які ще не закриті й не ліквідовані — показує, чи надходять у ринок нові гроші та позиції, чи учасники просто закривають старі угоди.' },
        { label: 'Математика і розрахунок', text: 'Кожен новий відкритий контракт потребує двох сторін (покупця/лонгу та продавця/шорту) і збільшує OI на +1. Коли обидві сторони закривають наявні позиції, OI зменшується на -1. Коли один учасник закриває позицію, а новий відкриває на її місці, OI не змінюється (0). Логіка: Volume рахує всі угоди за період (включно із закриттями та перепродажами), а OI показує саме чисту зміну кількості відкритих позицій.' },
        { label: 'Періоди (інтервали) і горизонти оцінки', text: 'Молодші інтервали (5m–15m): показують різкі внутрішньоденні сплески набору позицій або каскадні закриття/ліквідації на імпульсі. Середні інтервали (1h–4h): основний робочий масштаб для оцінки того, чи підтримується тренд або пробій притоком нових контрактів. Денні/багатоденні тренди OI: показують загальне накопичення кредитного плеча на ринку — високий рекордний OI у боковику часто передує сильному виносу («сквизу»).' },
        { label: 'Як читати на графіку / у терміналі', text: 'Ціна росте + OI росте: у ринок заходять нові позиції на підтримку росту (сильний імпульс, доки не перегріється). Ціна росте + OI падає: ріст йде переважно за рахунок закриття старих шортів (шорт-сквиз), а не притоку нових лонгів. Ціна падає + OI росте: відкриваються нові шорти, тиск продавців посилюється. Ціна падає + OI падає: закриваються/ліквідуються старі лонги (капітуляція/розвантаження позицій).' },
        { label: 'Навіщо потрібно в угоді', text: 'Допомагає відрізняти живий тренд із притоком капіталу від руху на закритті чужих стопів і заздалегідь бачити перегрів ринку плечем.' },
        { label: 'Поширена помилка новачка', text: 'Плутати Open Interest з обсягом торгів (Volume) або думати, що зростання OI означає «усі купують» — у кожному контракті завжди однакова кількість лонгів і шортів, важлива комбінація Ціна + OI + Фандинг/Дельта.' }
      ]
    }
  },
  {
    id: 'funding-rate',
    title: { ENG: 'Funding Rate', RUS: 'Funding Rate (Ставка финансирования / Фандинг)', UKR: 'Funding Rate (Ставка фінансування / Фандинг)' },
    text: {
      ENG: 'A periodic payment between holders of longs and shorts on perpetual futures. It keeps the futures price close to spot and acts as a barometer of market imbalance.',
      RUS: 'Периодический платёж между держателями лонгов и шортов на бессрочных фьючерсах, который удерживает цену фьючерса рядом со спотовой ценой и одновременно служит барометром перекоса толпы.',
      UKR: 'Періодична виплата між власниками лонгів і шортів на безстрокових фʼючерсах, яка тримає ціну фʼючерсу поруч зі спотовою ціною та одночасно служить барометром перекосу натовпу.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'Funding Rate is a periodic payment between holders of longs and shorts on perpetual futures. It keeps the futures price close to the spot index and also acts as a barometer of market imbalance.' },
        { label: 'Mathematics and calculation', text: 'Funding is calculated from the premium index, showing how much the perpetual futures price trades above or below the spot index, plus a small base interest rate, usually 0.01% per 8 hours on most exchanges. Funding Payment = Position Value × Funding Rate, where Position Value is the full nominal position size including leverage. If futures trade above spot and demand for longs is high, the rate is positive and longs pay shorts. If futures trade below spot, the rate is negative and shorts pay longs.' },
        { label: 'Payment intervals and observation', text: 'The standard interval is every 8 hours on most pairs. It is important to watch 15–30 minutes before payment, when traders often close or reopen positions. Accelerated intervals of 4, 2, or 1 hour may be used on volatile or strongly unbalanced coins, and holding costs can then increase 2–8 times. Over several days, consistently high positive funding indicates crowded longs, while deeply negative funding indicates crowded shorts.' },
        { label: 'How to read it in the terminal', text: 'Near the base level, around +0.01%, the market is usually calm and balanced without a critical bias. Strongly positive funding of +0.05% or more per 8 hours means leveraged longs are crowded and the risk of a sharp downside move to liquidate longs rises. Strongly negative funding of −0.05% or less per 8 hours means shorts are crowded and the risk of a sharp short squeeze upward rises.' },
        { label: 'Why it is needed in a trade', text: 'Funding helps avoid joining crowded positions during peaks of euphoria or panic, accounts for hidden futures holding costs, and identifies opportunities in delta-neutral strategies.' },
        { label: 'Common beginner mistake', text: 'Do not hold a large leveraged position for several days during high funding without noticing how 4–8-hour payments gradually consume margin or profit.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Периодический платёж между держателями лонгов и шортов на бессрочных фьючерсах, который удерживает цену фьючерса рядом со спотовой ценой и одновременно служит барометром перекоса толпы.' },
        { label: 'Математика и расчёт', text: 'Считается из индекса премии (насколько цена бессрочного фьючерса торгуется выше или ниже спотового индекса) плюс небольшая базовая процентная ставка (обычно 0.01% за 8 часов на большинстве бирж). Сумма платежа в конкретную выплату: Funding Payment = Position Value × Funding Rate, где Position Value — полный номинальный размер позиции с учётом плеча. Логика: если фьючерс дороже спота (много желающих лонговать), ставка положительная — лонги платят шортам; если фьючерс дешевле спота, ставка отрицательная — шорты платят лонгам.' },
        { label: 'Периоды (интервалы) выплат и наблюдения', text: 'Стандартный интервал (каждые 8 часов): классика для большинства пар; важно следить за ставкой за 15–30 минут до времени выплаты, когда трейдеры массово закрывают или переоткрывают позиции. Ускоренные интервалы (каждые 4 часа, 2 часа или 1 час): биржи включают их на волатильных или сильно перекошенных монетах — расход на удержание позиции в таком режиме вырастает в 2–8 раз. Динамика за несколько дней: устойчиво высокий положительный фандинг говорит о переполненном лонге, устойчиво глубоко отрицательный — о переполненном шорте.' },
        { label: 'Как читать в терминале', text: 'Около базового уровня (+0.01%): спокойный, сбалансированный рынок без критического перекоса. Сильно положительный (+0.05% и выше за 8ч): толпа перегружена лонгами с плечом — растёт риск резкого пролива вниз для выноса лонгов. Сильно отрицательный (-0.05% и ниже за 8ч): толпа активно шортит — повышается риск резкого шорт-сквиза вверх.' },
        { label: 'Зачем нужно в сделке', text: 'Помогает не становиться в переполненную толпу на пике эйфории/паники, учитывать скрытую комиссию за удержание фьючерса и искать возможности в дельта-нейтральных связках.' },
        { label: 'Частая ошибка новичка', text: 'Держать крупную позицию с плечом несколько дней при высоком фандинге и не замечать, как выплаты каждые 4–8 часов незаметно съедают маржу или профит.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Періодична виплата між власниками лонгів і шортів на безстрокових фʼючерсах, яка тримає ціну фʼючерсу поруч зі спотовою ціною та одночасно служить барометром перекосу натовпу.' },
        { label: 'Математика і розрахунок', text: 'Розраховується із індексу премії (наскільки ціна безстрокового фʼючерсу торгується вище або нижче спотового індексу) плюс невелика базова процентна ставка (зазвичай 0.01% за 8 годин на більшості бірж). Сума виплати за конкретний період: Funding Payment = Position Value × Funding Rate, де Position Value — повний номінальний розмір позиції з урахуванням плеча. Логіка: якщо фʼючерс дорожчий за спот (багато охочих лонгувати), ставка позитивна — лонги платять шортам; якщо фʼючерс дешевший за спот, ставка негативна — шорти платять лонгам.' },
        { label: 'Періоди (інтервали) виплат і спостереження', text: 'Стандартний інтервал (кожні 8 годин): класика для більшості пар; важливо стежити за ставкою за 15–30 хвилин до часу виплати, коли трейдери масово закривають або пере відкривають позиції. Прискорені інтервали (кожні 4 години, 2 години або 1 година): біржі використовують їх на волатильних або сильно перекошених монетах — витрати на утримання позиції в такому режимі зростають у 2–8 разів. Динаміка за кілька днів: стійко високий позитивний фандинг говорить про переповнений лонг, стійко глибоко негативний — про переповнений шорт.' },
        { label: 'Як читати в терміналі', text: 'Біля базового рівня (+0.01%): спокійний, збалансований ринок без критичного перекосу. Сильно позитивний (+0.05% і вище за 8год): натовп перевантажений лонгами з плечем — зростає ризик різкого прольоту вниз для винесення лонгів. Сильно негативний (-0.05% і нижче за 8год): натовп активно шортує — підвищується ризик різкого шорт-сквизу вгору.' },
        { label: 'Навіщо потрібно в угоді', text: 'Допомагає не стати частиною переповненого натовпу на піку ейфорії/паніки, враховувати приховану комісію за утримання фʼючерсу та знаходити можливості в дельта-нейтральних звʼязках.' },
        { label: 'Поширена помилка новачка', text: 'Тримати велику позицію з плечем кілька днів за високого фандинга і не помічати, як виплати кожні 4–8 годин непомітно зʼїдають маржу або прибуток.' }
      ]
    }
  },
  {
    id: 'long-short-ratio',
    title: { ENG: 'Long / Short Ratio', RUS: 'Long / Short Ratio (Соотношение лонгов и шортов)', UKR: 'Long / Short Ratio (Співвідношення лонгів і шортів)' },
    text: {
      ENG: 'A metric showing the proportion of long and short positions in the market by account count, top-trader accounts, or taker volume. It helps identify which side market expectations are leaning toward.',
      RUS: 'Метрика, которая показывает пропорцию длинных и коротких позиций на рынке (по числу счетов, по топ-трейдерам или по объёму тейкеров) — помогает увидеть, в какую сторону перекошены ожидания большинства участников.',
      UKR: 'Метрика, яка показує пропорцію довгих і коротких позицій на ринку (за кількістю рахунків, за топ-трейдерами або за обсягом тейкерів) — допомагає побачити, у який бік перекошені очікування більшості учасників.'
    },
    details: {
      ENG: [
        { label: 'What it means in simple terms', text: 'Long / Short Ratio shows the proportion of long and short positions by account count, top-trader accounts or position volume, or taker volume. It helps reveal which side market expectations are leaning toward.' },
        { label: 'Mathematics and calculation', text: 'In standard form, it is the ratio of the long share or number to the short share or number: L/S Ratio = %Long / %Short. For example, 68% Long and 32% Short equals a ratio of 68/32 = 2.12. Global Accounts L/S reflects all account counts, giving each account equal weight regardless of deposit size. Top Traders L/S uses accounts or position volume among the exchange’s largest traders.' },
        { label: 'Periods and horizons', text: 'Short-term intervals of 5 minutes to 1 hour show rapid crowd reactions to a candle or news event, such as buying the green candle or catching a falling knife. Medium-term intervals of 4 hours to 1 day provide a more reliable view of accumulated sentiment and a sustained account imbalance before a large move.' },
        { label: 'How to read it in the terminal', text: 'Around 1.0, or 50%/50%, indicates a balance of opinions. A strong long bias, for example above 2.0–2.5 or over 70% long accounts, during weak growth or a decline means the crowd may be catching a bottom or overcrowding longs, creating fuel for further downside. A strong short bias, below 0.6 or over 65% short positions, while price holds can provide fuel for an upward short squeeze.' },
        { label: 'Why it is needed in a trade', text: 'It acts as a crowd-sentiment contrarian indicator, helping traders avoid blindly following retail accounts and identify where liquidation fuel may be concentrated.' },
        { label: 'Common beginner mistake', text: 'Do not trade against the Long/Short Ratio alone and without market structure or volume. The crowd may stay skewed for a long time while the trend moves in its direction. A reversal usually requires a break or a squeeze.' }
      ],
      RUS: [
        { label: 'Что это простыми словами', text: 'Метрика, которая показывает пропорцию длинных и коротких позиций на рынке (по числу счетов, по топ-трейдерам или по объёму тейкеров) — помогает увидеть, в какую сторону перекошены ожидания большинства участников.' },
        { label: 'Математика и расчёт', text: 'В классическом виде считается как отношение доли/числа лонгов к доле/числу шортов: L/S Ratio = %Long / %Short (либо отображается в процентах, например 68% Long / 32% Short, что даёт коэффициент 2.12). Важные разновидности на биржах: Global Accounts L/S — соотношение по числу всех счетов (отражает настроение массовой розницы, так как у каждого счёта вес = 1 независимо от депозита); Top Traders L/S (Accounts / Positions) — соотношение по счетам или объёму позиций крупнейших трейдеров биржи.' },
        { label: 'Периоды (интервалы) и горизонты оценки', text: 'Краткосрочные (5m–1h): показывают быструю реакцию толпы на свечу или новость (например, массовое «запрыгивание» в лонг на зелёной свече или попытки ловить нож на падении). Среднесрочные (4h–1D): более надёжный индикатор накопленного сентимента — видно, как формируется устойчивый перекос счетов перед крупным движением.' },
        { label: 'Как читать в терминале', text: 'Значение около 1.0 (50% / 50%) — баланс мнений по счетам. Сильный перекос в лонги (например, > 2.0–2.5 или 70%+ счетов в лонге) при слабом росте или падении цены — толпа «ловит дно» или перегружена лонгами, что создаёт топливо для дальнейшего снижения. Сильный перекос в шорты (< 0.6 или 65%+ в шорте) при удержании цены — топливо для шорт-сквиза вверх.' },
        { label: 'Зачем нужно в сделке', text: 'Служит контр-индикатором настроений толпы — помогает не идти слепо за большинством розничных счетов и понимать, где скопилось больше всего топлива для ликвидаций.' },
        { label: 'Частая ошибка новичка', text: 'Торговать против Long/Short Ratio в одиночку без структуры и объёма — толпа может оставаться в перекосе долго, пока тренд идёт в её сторону, а разворот происходит только после слома или выноса.' }
      ],
      UKR: [
        { label: 'Що це простими словами', text: 'Метрика, яка показує пропорцію довгих і коротких позицій на ринку (за кількістю рахунків, за топ-трейдерами або за обсягом тейкерів) — допомагає побачити, у який бік перекошені очікування більшості учасників.' },
        { label: 'Математика і розрахунок', text: 'У класичному вигляді розраховується як відношення частки/кількості лонгів до частки/кількості шортів: L/S Ratio = %Long / %Short (або відображається у відсотках, наприклад 68% Long / 32% Short, що дає коефіцієнт 2.12). Важливі різновиди на біржах: Global Accounts L/S — співвідношення за кількістю всіх рахунків (відображає настрій масової роздрібної аудиторії, оскільки кожен рахунок має вагу = 1 незалежно від депозиту); Top Traders L/S (Accounts / Positions) — співвідношення за рахунками або обсягом позицій найбільших трейдерів біржі.' },
        { label: 'Періоди (інтервали) і горизонти оцінки', text: 'Короткострокові (5m–1h): показують швидку реакцію натовпу на свічку або новину (наприклад, масове «застрибування» в лонг на зелений свічці або спроби ловити падаючий нож). Середньострокові (4h–1D): надійніший індикатор накопиченого сентименту — видно, як формується стійкий перекіс рахунків перед великим рухом.' },
        { label: 'Як читати в терміналі', text: 'Значення близько 1.0 (50% / 50%) — баланс думок за рахунками. Сильний перекіс у лонги (наприклад, > 2.0–2.5 або 70%+ рахунків у лонгу) при слабкому рості або падінні ціни — натовп «ловить дно» або перевантажений лонгами, що створює паливо для подальшого зниження. Сильний перекіс у шорти (< 0.6 або 65%+ у шорті) при утриманні ціни — паливо для шорт-сквизу вгору.' },
        { label: 'Навіщо потрібно в угоді', text: 'Слугує контріндикатором настроїв натовпу — допомагає не йти сліпо за більшістю роздрібних рахунків і розуміти, де зосереджено найбільше паливо для ліквідацій.' },
        { label: 'Поширена помилка новачка', text: 'Торгувати проти Long/Short Ratio самостійно без структури та обсягу — натовп може залишатися в перекосі довго, доки тренд йде в його бік, а розворот відбувається лише після зламу або винесення.' }
      ]
    }
  }
];

const marketMechanicsTopics = [
  {
    title: {
      ENG: 'Order Book (DOM) and Time & Sales',
      RUS: 'Ордербук (Стакан / DOM) и лента сделок (Time & Sales)',
      UKR: 'Ордербук (Стакан / DOM) і стрічка угод (Time & Sales)'
    },
    text: {
      ENG: '<strong>In simple terms:</strong> the order book shows all currently open limit orders to buy (<code>Bid</code>) and sell (<code>Ask</code>) at different prices, while Time & Sales lists trades that have already been executed on the market, one after another.',
      RUS: '<strong>Что это простыми словами:</strong> стакан показывает все открытые лимитные заявки на покупку (<code>Bid</code>) и продажу (<code>Ask</code>) по разным ценам прямо сейчас, а лента сделок — уже исполненные сделки, прошедшие по рынку одна за другой.',
      UKR: '<strong>Що це простими словами:</strong> стакан показує всі відкриті лімітні заявки на купівлю (<code>Bid</code>) і продаж (<code>Ask</code>) за різними цінами просто зараз, а стрічка угод — уже виконані угоди, що проходять на ринку одна за одною.'
    },
    details: {
      ENG: [
        { label: 'How it works in the terminal', text: '• The green section (<code>Bids</code>) shows orders from participants willing to buy with a limit order at the quoted price or lower.<br>• The red section (<code>Asks</code>) shows orders from participants willing to sell with a limit order at the quoted price or higher.<br>• The tape (<code>Trades</code>) records every executed trade: its price, volume, and aggressor side (a market buy or sell).' },
        { label: 'What to watch before entering', text: '• Large limit orders (“walls”) where price stalls, and whether they are pulled at the last moment as price approaches (<code>spoofing</code> / liquidity withdrawal).<br>• A sudden acceleration in the trade tape as price approaches a level, which can indicate aggressive participation.' },
        { label: 'Why it is useful in a trade', text: 'It helps you see local market depth, assess order density near the current price, and choose a limit or market entry more precisely.' },
        { label: 'Common beginner mistake', text: 'Treating every large limit-order wall as “unbreakable concrete support” — a strong market impulse or an order being pulled in a fraction of a second can change the picture.' }
      ],
      RUS: [
        { label: 'Как устроено в терминале', text: '• Зелёная часть (<code>Bids</code>) — заявки тех, кто готов купить лимитом по указанной цене или ниже.<br>• Красная часть (<code>Asks</code>) — заявки тех, кто готов продать лимитом по указанной цене или выше.<br>• Лента (<code>Trades</code>) фиксирует каждую прошедшую сделку: цену, объём и сторону инициатора (рыночная покупка или продажа).' },
        { label: 'На что смотреть перед входом', text: '• На крупные лимитные заявки («стенки»), у которых цена тормозит, и на то, убирают ли их в последний момент перед подходом цены (<code>spoofing</code> / снятие ликвидности).<br>• На резкое ускорение ленты сделок на подходе к уровню — это часто говорит об агрессивном входе участников.' },
        { label: 'Зачем нужно в сделке', text: 'Помогает видеть локальную глубину рынка, оценивать плотность заявок рядом с текущей ценой и точнее выбирать лимитный или рыночный вход.' },
        { label: 'Частая ошибка новичка', text: 'Считать каждую большую лимитную стенку в стакане «непробиваемой железобетонной опорой» — крупный рыночный импульс или снятие заявки в доли секунды меняют картину.' }
      ],
      UKR: [
        { label: 'Як це влаштовано в терміналі', text: '• Зелена частина (<code>Bids</code>) — заявки тих, хто готовий купити лімітним ордером за вказаною ціною або нижче.<br>• Червона частина (<code>Asks</code>) — заявки тих, хто готовий продати лімітним ордером за вказаною ціною або вище.<br>• Стрічка (<code>Trades</code>) фіксує кожну виконану угоду: ціну, обсяг і сторону ініціатора (ринкова купівля або продаж).' },
        { label: 'На що звертати увагу перед входом', text: '• На великі лімітні заявки («стіни»), біля яких ціна сповільнюється, і на те, чи прибирають їх в останній момент перед наближенням ціни (<code>spoofing</code> / зняття ліквідності).<br>• На різке прискорення стрічки угод під час наближення ціни до рівня — це часто свідчить про агресивний вхід учасників.' },
        { label: 'Навіщо це потрібно в угоді', text: 'Допомагає бачити локальну глибину ринку, оцінювати щільність заявок поруч із поточною ціною та точніше обирати лімітний або ринковий вхід.' },
        { label: 'Поширена помилка новачка', text: 'Вважати кожну велику лімітну стіну в стакані «непробивною залізобетонною опорою» — сильний ринковий імпульс або зняття заявки за частки секунди змінюють картину.' }
      ]
    }
  },
  {
    title: {
      ENG: 'Limit, Market, and Stop Orders (Limit, Market, Stop / TP-SL)',
      RUS: 'Лимитные, рыночные и стоп-ордера (Limit, Market, Stop / TP-SL)',
      UKR: 'Лімітні, ринкові та стоп-ордери (Limit, Market, Stop / TP-SL)'
    },
    text: {
      ENG: '<strong>In simple terms:</strong> order types control entry and exit: a <strong>limit</strong> order waits for the requested price or better, a <strong>market</strong> order executes immediately against available order-book liquidity, and a <strong>stop</strong> order activates only when its trigger is reached.',
      RUS: '<strong>Что это простыми словами:</strong> инструменты управления входом и выходом: <strong>лимитный</strong> ордер ждёт нужную цену или лучше, <strong>рыночный</strong> исполняется сразу по доступным заявкам в стакане, а <strong>стоп-ордер</strong> активируется только при достижении заданного триггера.',
      UKR: '<strong>Що це простими словами:</strong> інструменти керування входом і виходом: <strong>лімітний</strong> ордер чекає на потрібну ціну або кращу, <strong>ринковий</strong> виконується одразу за доступними заявками в стакані, а <strong>стоп-ордер</strong> активується лише після досягнення заданого тригера.'
    },
    details: {
      ENG: [
        { label: 'How it works in the terminal', text: '• <strong>Limit:</strong> places an order in the book; it often gets the lower maker fee, but may never fill if price does not reach it or skips past it.<br>• <strong>Market:</strong> executes against the best available orders in the book right away; it usually has the higher taker fee, but ensures the order is filled.<br>• <strong>Stop / TP-SL:</strong> waits for a trigger price (<code>Stop</code>), then submits a market (<code>Stop-Market</code>) or limit (<code>Stop-Limit</code>) order for entry, take-profit, or stop-loss.' },
        { label: 'What to watch before entering', text: '• The order type used for a stop-loss: in a fast move, a limit stop may not fill if price passes the level, while a stop-market closes the position at prices currently available in the book.<br>• The difference between <code>Maker / Taker</code> fees when trading frequently in scalping or intraday strategies.' },
        { label: 'Why it is useful in a trade', text: 'It gives you control over entry price, fees, and limiting losses when the market moves sharply.' },
        { label: 'Common beginner mistake', text: 'Using a limit order for a stop-loss on a volatile coin to save on fees: during a sharp drop, the order may remain unfilled while the loss keeps growing.' }
      ],
      RUS: [
        { label: 'Как устроено в терминале', text: '• <strong>Limit:</strong> ставит заявку в стакан; часто даёт комиссию мейкера (ниже), но может не исполниться вообще, если цена не дойдёт или проскочит мимо.<br>• <strong>Market:</strong> бьёт по лучшим заявкам в стакане здесь и сейчас; обычно имеет комиссию тейкера (выше), но гарантирует факт входа/выхода.<br>• <strong>Stop / TP-SL:</strong> ждёт триггерную цену (<code>Stop</code>), после чего выставляет рыночный (<code>Stop-Market</code>) или лимитный (<code>Stop-Limit</code>) ордер на вход, тейк-профит или стоп-лосс.' },
        { label: 'На что смотреть перед входом', text: '• На тип ордера для стоп-лосса: на быстром движении лимитный стоп может не исполниться, если цена пролетит уровень, тогда как стоп-маркет закроет позицию по текущим ценам стакана.<br>• На разницу комиссий <code>Maker / Taker</code> при частых сделках в скальпинге и интрадее.' },
        { label: 'Зачем нужно в сделке', text: 'Даёт контроль над точкой входа, комиссиями и гарантированным ограничением убытка при резком движении.' },
        { label: 'Частая ошибка новичка', text: 'Ставить стоп-лосс лимитным ордером на волатильной монете в надежде сэкономить на комиссии — при резком проливе ордер остаётся неисполненным, а убыток растёт.' }
      ],
      UKR: [
        { label: 'Як це влаштовано в терміналі', text: '• <strong>Limit:</strong> розміщує заявку в стакані; часто дає нижчу комісію мейкера, але може взагалі не виконатися, якщо ціна не дійде до неї або проскочить повз.<br>• <strong>Market:</strong> виконується за найкращими доступними заявками в стакані тут і зараз; зазвичай має вищу комісію тейкера, але забезпечує факт входу чи виходу.<br>• <strong>Stop / TP-SL:</strong> чекає на ціну-тригер (<code>Stop</code>), після чого виставляє ринковий (<code>Stop-Market</code>) або лімітний (<code>Stop-Limit</code>) ордер для входу, тейк-профіту чи стоп-лосу.' },
        { label: 'На що звертати увагу перед входом', text: '• На тип ордера для стоп-лосу: під час швидкого руху лімітний стоп може не виконатися, якщо ціна пройде рівень, тоді як стоп-маркет закриє позицію за поточними цінами стакана.<br>• На різницю комісій <code>Maker / Taker</code> за частих угод у скальпінгу та внутрішньоденній торгівлі.' },
        { label: 'Навіщо це потрібно в угоді', text: 'Дає змогу контролювати точку входу, комісії та обмеження збитку під час різкого руху.' },
        { label: 'Поширена помилка новачка', text: 'Ставити стоп-лос лімітним ордером на волатильній монеті, сподіваючись заощадити на комісії: під час різкого падіння ордер може залишитися невиконаним, а збиток зростатиме.' }
      ]
    }
  },
  {
    title: {
      ENG: 'Spread & Slippage',
      RUS: 'Спред и проскальзывание (Spread & Slippage)',
      UKR: 'Спред і прослизання (Spread & Slippage)'
    },
    text: {
      ENG: '<strong>In simple terms:</strong> the <strong>spread</strong> is the difference between the best selling price (<code>Ask</code>) and the best buying price (<code>Bid</code>) in the order book; <strong>slippage</strong> is the difference between an order’s expected price and its actual average execution price.',
      RUS: '<strong>Что это простыми словами:</strong> <strong>спред</strong> — это разница между лучшей ценой продажи (<code>Ask</code>) и лучшей ценой покупки (<code>Bid</code>) в стакане; <strong>проскальзывание</strong> — разница между ожидаемой ценой ордера и реальной средней ценой его исполнения.',
      UKR: '<strong>Що це простими словами:</strong> <strong>спред</strong> — це різниця між найкращою ціною продажу (<code>Ask</code>) і найкращою ціною купівлі (<code>Bid</code>) у стакані; <strong>прослизання</strong> — різниця між очікуваною ціною ордера та його фактичною середньою ціною виконання.'
    },
    details: {
      ENG: [
        { label: 'How it works in the terminal', text: '• In liquid pairs, the spread is narrow; in illiquid altcoins or at night/on news, it widens noticeably.<br>• When a large market order “eats through” several order-book levels, its average execution price becomes worse than the price shown on the chart when you click.' },
        { label: 'What to watch before entering', text: '• The spread width and order-book depth before placing a market order, especially on illiquid pairs.<br>• Volatility during news releases or sharp candles, when the order book can thin out.' },
        { label: 'Why it is useful in a trade', text: 'It helps you account for the real cost of entering and exiting, and understand why a trade opened or closed at a worse price than the level estimated from the chart.' },
        { label: 'Common beginner mistake', text: 'Entering with a large market order into a thin order book during an impulse and thinking the platform “added an extra loss,” when the order simply filled against orders at progressively worse prices deeper in the book.' }
      ],
      RUS: [
        { label: 'Как устроено в терминале', text: '• В ликвидных парах спред узкий, а в малоликвидных альткоинах или ночью/на новостях он заметно расширяется.<br>• Когда крупный рыночный ордер «съедает» несколько уровней стакана подряд, средняя цена исполнения смещается хуже той, что видна на графике в момент клика.' },
        { label: 'На что смотреть перед входом', text: '• На ширину спреда и плотность стакана перед входом по рынку — особенно на низколиквидных парах.<br>• На волатильность в момент выхода новостей или резких свечей, когда стакан пустеет.' },
        { label: 'Зачем нужно в сделке', text: 'Помогает закладывать реальную стоимость входа/выхода и не удивляться, почему сделка открылась или закрылась хуже расчётной точки на графике.' },
        { label: 'Частая ошибка новичка', text: 'Входить крупным рыночным ордером в тонкий стакан на импульсе и считать, что платформа «нарисовала лишний минус», хотя ордер просто собрал заявки по более дорогим/дешёвым ценам в глубине стакана.' }
      ],
      UKR: [
        { label: 'Як це влаштовано в терміналі', text: '• У ліквідних парах спред вузький, а в малоліквідних альткоїнах або вночі/під час новин він помітно розширюється.<br>• Коли великий ринковий ордер «з’їдає» кілька рівнів стакана поспіль, середня ціна виконання стає гіршою за ту, що була на графіку в момент натискання.' },
        { label: 'На що звертати увагу перед входом', text: '• На ширину спреду та щільність стакана перед входом ринковим ордером — особливо на низьколіквідних парах.<br>• На волатильність під час виходу новин або різких свічок, коли стакан стає порожнішим.' },
        { label: 'Навіщо це потрібно в угоді', text: 'Допомагає враховувати реальну вартість входу й виходу та розуміти, чому угода відкрилася або закрилася за гіршою ціною, ніж розрахункова точка на графіку.' },
        { label: 'Поширена помилка новачка', text: 'Входити великим ринковим ордером у тонкий стакан під час імпульсу й вважати, що платформа «намалювала зайвий мінус», хоча ордер просто зібрав заявки за дедалі гіршими цінами в глибині стакана.' }
      ]
    }
  },
  {
    title: {
      ENG: 'Liquidity & Stop Hunts',
      RUS: 'Ликвидность и пулы стопов (Liquidity & Stop Hunts)',
      UKR: 'Ліквідність і пули стопів (Liquidity & Stop Hunts)'
    },
    text: {
      ENG: '<strong>In simple terms:</strong> <strong>liquidity</strong> is the market’s ability to absorb order volume without a sharp price move, while <strong>stop pools</strong> are clusters of stop-losses and liquidations beyond obvious highs, lows, or round-number levels.',
      RUS: '<strong>Что это простыми словами:</strong> <strong>ликвидность</strong> — это готовность рынка исполнить объём без сильного сдвига цены, а <strong>пулы стопов</strong> — скопления стоп-лоссов и ликвидаций за очевидными максимумами, минимумами или круглыми уровнями.',
      UKR: '<strong>Що це простими словами:</strong> <strong>ліквідність</strong> — це здатність ринку виконати обсяг без різкого зсуву ціни, а <strong>пули стопів</strong> — скупчення стоп-лосів і ліквідацій за очевидними максимумами, мінімумами або круглими рівнями.'
    },
    details: {
      ENG: [
        { label: 'How it works in the terminal', text: '• Traders often place stops on long positions below an obvious local low, and stops on short positions above an obvious local high.<br>• As price reaches these zones, triggered stops turn into market orders (sells when longs are stopped out, buys when shorts are stopped out), adding momentum and liquidity for large orders.' },
        { label: 'What to watch before entering', text: '• Obvious extremes (<code>equal highs / equal lows</code>) where “everyone can see” the stops, and the reaction after they are swept (a return to the range vs. a continued breakout).<br>• Whether your own stop is sitting at the most obvious level alongside the crowd.' },
        { label: 'Why it is useful in a trade', text: 'It helps explain false breakouts and sharp wicks on the chart, and helps you choose more considered entry and stop levels.' },
        { label: 'Common beginner mistake', text: 'Treating every move beyond an extreme as “manipulation by a malicious exchange” or, conversely, placing a stop right at an obvious low where the first sweep can take it out.' }
      ],
      RUS: [
        { label: 'Как устроено в терминале', text: '• Большинство трейдеров ставит стопы по лонгам под очевидным локальным минимумом, а стопы по шортам — над очевидным локальным максимумом.<br>• Когда цена подходит к этим зонам, срабатывание стопов превращается в рыночные ордера (продажи при выносе лонгов, покупки при выносе шортов), что добавляет импульс и ликвидность для крупных заявок.' },
        { label: 'На что смотреть перед входом', text: '• На очевидные экстремумы (<code>equal highs / equal lows</code>), куда «все видят» стоп, и на реакцию после их снятия (возврат в диапазон vs продолжение пробоя).<br>• На то, не стоит ли ваш собственный стоп ровно в самом очевидном месте вместе со всей толпой.' },
        { label: 'Зачем нужно в сделке', text: 'Помогает понимать логику ложных пробоев, резких «шпилей» на графике и выбирать более осмысленные точки входа и стопа.' },
        { label: 'Частая ошибка новичка', text: 'Воспринимать любой прокол экстремума как «манипуляцию злобной биржи» или, наоборот, ставить стоп прямо в очевидный минимум, где его сносит первым же проколом.' }
      ],
      UKR: [
        { label: 'Як це влаштовано в терміналі', text: '• Більшість трейдерів розміщує стопи за лонгами під очевидним локальним мінімумом, а стопи за шортами — над очевидним локальним максимумом.<br>• Коли ціна наближається до таких зон, спрацьовані стопи перетворюються на ринкові ордери (продажі під час вибивання лонгів, купівлі під час вибивання шортів), додаючи імпульс і ліквідність для великих заявок.' },
        { label: 'На що звертати увагу перед входом', text: '• На очевидні екстремуми (<code>equal highs / equal lows</code>), де «всі бачать» стопи, і на реакцію після їх зняття (повернення в діапазон чи продовження пробою).<br>• На те, чи не стоїть ваш власний стоп саме в найочевиднішому місці разом із натовпом.' },
        { label: 'Навіщо це потрібно в угоді', text: 'Допомагає розуміти логіку хибних пробоїв і різких «шпильок» на графіку та обирати більш обґрунтовані точки входу й стопа.' },
        { label: 'Поширена помилка новачка', text: 'Вважати будь-який прокол екстремуму «маніпуляцією злісної біржі» або, навпаки, ставити стоп прямо на очевидному мінімумі, де його виб’є перший же прокол.' }
      ]
    }
  },
  {
    title: {
      ENG: 'Margin, Leverage & Liquidation',
      RUS: 'Маржа, плечо и ликвидация (Margin, Leverage & Liquidation)',
      UKR: 'Маржа, плече та ліквідація (Margin, Leverage & Liquidation)'
    },
    text: {
      ENG: '<strong>In simple terms:</strong> <strong>margin</strong> is the collateral you put up to open a derivatives position, <strong>leverage</strong> is a multiplier that lets you open a position larger than your collateral, and <strong>liquidation</strong> is the exchange forcibly closing the position when losses consume the maintenance margin.',
      RUS: '<strong>Что это простыми словами:</strong> <strong>маржа</strong> — это ваш залог для открытия деривативной позиции, <strong>плечо</strong> — множитель, позволяющий открыть позицию больше залога, а <strong>ликвидация</strong> — принудительное закрытие позиции биржей, когда убыток съедает поддерживающую маржу.',
      UKR: '<strong>Що це простими словами:</strong> <strong>маржа</strong> — це ваша застава для відкриття деривативної позиції, <strong>плече</strong> — множник, що дає змогу відкрити позицію більшу за заставу, а <strong>ліквідація</strong> — примусове закриття позиції біржею, коли збиток вичерпує підтримувальну маржу.'
    },
    details: {
      ENG: [
        { label: 'How it works in the terminal', text: '• <strong>Isolated margin:</strong> risk is limited to the collateral allocated specifically to that position; the rest of the wallet balance is not automatically used.<br>• <strong>Cross margin:</strong> the full available balance in the margin account can be used to support the position. It may keep the position open longer, but a sharp move against it puts the entire account at risk.<br>• Liquidation happens well before the balance reaches zero because of fees and the maintenance margin requirement.' },
        { label: 'What to watch before entering', text: '• Which margin mode is selected (<code>Isolated</code> or <code>Cross</code>) and how much collateral is actually allocated to the position.<br>• The distance to the liquidation price — a normal stop-loss should trigger <strong>before</strong> liquidation, not “instead of” it.' },
        { label: 'Why it is useful in a trade', text: 'It helps protect against accidentally wiping out the account through cross margin and separates a planned stop-loss from emergency liquidation.' },
        { label: 'Common beginner mistake', text: 'Using cross margin with high leverage and no stop-loss, assuming that “crypto will bounce eventually” — a single strong move can consume the entire remaining account balance.' }
      ],
      RUS: [
        { label: 'Как устроено в терминале', text: '• <strong>Изолированная маржа:</strong> риск ограничен залогом, выделенным конкретно под эту позицию (остальной баланс кошелька не подтягивается автоматически).<br>• <strong>Кросс-маржа:</strong> под обеспечение позиции подтягивается весь доступный баланс маржинального счёта — позиция держится дольше, но при сильном движении против неё под ударом оказывается весь счёт.<br>• Ликвидация наступает задолго до полного нуля из-за комиссий и поддерживающей маржи.' },
        { label: 'На что смотреть перед входом', text: '• На то, какой режим маржи выбран (<code>Isolated</code> или <code>Cross</code>) и сколько средств реально выделено на позицию.<br>• На дистанцию до цены ликвидации — нормальный стоп-лосс должен срабатывать <strong>раньше</strong> ликвидации, а не «вместо» неё.' },
        { label: 'Зачем нужно в сделке', text: 'Защищает от случайного обнуления счёта через кросс-маржу и помогает отделять рабочий стоп от аварийной ликвидации.' },
        { label: 'Частая ошибка новичка', text: 'Держать кросс-маржу с большим плечом без стоп-лосса и думать, что «на крипте всё равно отскочит» — один сильный импульс способен затянуть весь остаток депозита.' }
      ],
      UKR: [
        { label: 'Як це влаштовано в терміналі', text: '• <strong>Ізольована маржа:</strong> ризик обмежений заставою, виділеною саме для цієї позиції (решта балансу гаманця автоматично не залучається).<br>• <strong>Крос-маржа:</strong> для забезпечення позиції може використовуватися весь доступний баланс маржинального рахунку — позиція може триматися довше, але за сильного руху проти неї під загрозою опиняється весь рахунок.<br>• Ліквідація настає задовго до повного нуля через комісії та вимогу підтримувальної маржі.' },
        { label: 'На що звертати увагу перед входом', text: '• На вибраний режим маржі (<code>Isolated</code> або <code>Cross</code>) і суму коштів, фактично виділену на позицію.<br>• На відстань до ціни ліквідації — звичайний стоп-лос має спрацьовувати <strong>раніше</strong> за ліквідацію, а не «замість» неї.' },
        { label: 'Навіщо це потрібно в угоді', text: 'Допомагає захиститися від випадкового обнулення рахунку через крос-маржу та відрізняти робочий стоп від аварійної ліквідації.' },
        { label: 'Поширена помилка новачка', text: 'Тримати крос-маржу з великим плечем без стоп-лосу й думати, що «крипта все одно відскочить» — одного сильного імпульсу може вистачити, щоб втратити весь залишок депозиту.' }
      ]
    }
  }
];

const cheatSheetUi = {
  ENG: {
    heading: 'Terminology, indicators, and market mechanics',
    ruleLabel: 'Rule',
    rule: 'Never trade without a plan.',
    entryLabel: 'Entry',
    entry: 'Only enter when structure is confirmed.',
    executionLabel: 'Execution',
    execution: 'Execute the plan, not the impulse.'
  },
  RUS: {
    heading: 'Терминология, индикаторы и механика рынка',
    ruleLabel: 'Правило',
    rule: 'Не торгуйте без плана.',
    entryLabel: 'Вход',
    entry: 'Входите только при подтверждённой структуре.',
    executionLabel: 'Исполнение',
    execution: 'Следуйте плану, а не импульсу.'
  },
  UKR: {
    heading: 'Термінологія, індикатори та механіка ринку',
    ruleLabel: 'Правило',
    rule: 'Не торгуйте без плану.',
    entryLabel: 'Вхід',
    entry: 'Входьте лише за підтвердженої структури.',
    executionLabel: 'Виконання',
    execution: 'Дотримуйтеся плану, а не дійте імпульсивно.'
  }
};

const scalpingNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Удержание сделки:</span> от нескольких секунд (пипсовка) до 15–30 минут (классический скальпинг).',
      '<span class="trading-detail-subheading">Основной график:</span> <code>1s–1m</code> (для пипсовки) или <code>1m–3m</code> (для скальпинга) — поиск точки входа, постановка короткого стопа и фиксация.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> <code>15m</code> / <code>1h</code> — ближайшие сильные уровни и направление локального импульса.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> стакан заявок (DOM) и лента принтов, кластерный/вертикальный объём (дельта), <code>VWAP</code> и быстрые <code>EMA</code> (9 и 21) — запаздывающие индикаторы не используются.',
      '<span class="trading-detail-subheading">Формат и занятость:</span> фьючерсы (рабочее плечо обычно <code>3x–10x</code> при жёстком контроле риска на сделку, новичку — не выше <code>2x–3x</code>); требует <strong>2–4 часа непрерывной концентрации у монитора</strong> во время активной сессии.',
      '<span class="trading-detail-subheading">Суть:</span> извлечение небольшой прибыли (0.1–0.8%) с частых коротких сделок на локальных импульсах, отскоках от плотностей в стакане и снятии ближней ликвидности без ожидания крупного тренда.',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> много точек входа каждый день, нет переноса позиций через ночь, быстрая обратная связь по ошибкам.',
      '<span class="trading-detail-subheading">Минусы:</span> высокая утомляемость и стресс, комиссии и спред сильно режут профит, малейшее проскальзывание ломает математику сделки.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> людям с быстрой реакцией, высокой стрессоустойчивостью и умением мгновенно «обнулять» эмоции после закрытой сделки. Тем, кому проще действовать по чётким триггерам здесь и сейчас, чем ждать развязки днями.',
      '<span class="trading-detail-subheading">Критично:</span> жёсткий дневной лимит убытков (стоп на день), мейкер-ордера / низкие комиссии биржи, стабильный интернет и заранее выставленный стоп-лосс.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">«Отыгрыш» после стопа</span> — попытка вернуть убыток удвоенным объёмом в следующей минуте.',
      '<span class="trading-detail-subheading">Комиссионная ловушка</span> — при серии мелких сделок биржа забирает больше, чем приносит движение цены.',
      '<span class="trading-detail-subheading">Овертрейдинг</span> — входы от скуки в «мёртвом» рынке, где нет объёма и волатильности.',
      '<span class="trading-detail-subheading">Проскальзывание на импульсе</span> — реальная цена закрытия по стопу оказывается хуже расчётной.',
      '<span class="trading-detail-subheading">Типовые стратегии:</span> <em>Пробой импульса</em>, <em>От уровней и снятия ликвидности</em>.'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Trade holding period:</span> from a few seconds (pip trading) to 15–30 minutes (classic scalping).',
      '<span class="trading-detail-subheading">Primary chart:</span> <code>1s–1m</code> (for pip trading) or <code>1m–3m</code> (for scalping) — used to identify entry points, place a tight stop and take profit.',
      '<span class="trading-detail-subheading">Supporting charts:</span> <code>15m</code> / <code>1h</code> — nearby strong levels and the direction of local momentum.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> the order book (DOM) and print tape, cluster/vertical volume (delta), <code>VWAP</code> and fast <code>EMA</code> (9 and 21) — lagging indicators are not used.',
      '<span class="trading-detail-subheading">Format and workload:</span> futures (working leverage is usually <code>3x–10x</code> with strict trade-by-trade risk control; beginners should use no more than <code>2x–3x</code>); requires <strong>2–4 hours of continuous concentration at the monitor</strong> during an active session.',
      '<span class="trading-detail-subheading">Core idea:</span> extracting a small profit (0.1–0.8%) from frequent short trades based on local impulses, rebounds from order-book density and nearby liquidity sweeps, without waiting for a major trend.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> many entry opportunities every day, no overnight position carry and fast feedback on mistakes.',
      '<span class="trading-detail-subheading">Cons:</span> high fatigue and stress, fees and spreads significantly reduce profit, and even minor slippage can break the trade mathematics.',
      '<span class="trading-detail-subheading">Who this suits psychologically:</span> people with fast reactions, high stress tolerance and the ability to instantly “reset” their emotions after a closed trade. It also suits those who find it easier to act on clear triggers in the present moment than wait for the outcome over several days.',
      '<span class="trading-detail-subheading">Critical:</span> a strict daily loss limit (daily stop), maker orders / low exchange fees, stable internet and a stop-loss placed in advance.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">“Revenge trading” after a stop</span> — trying to recover a loss with doubled position size during the next minute.',
      '<span class="trading-detail-subheading">Commission trap</span> — during a series of small trades, the exchange takes more than the price movement produces.',
      '<span class="trading-detail-subheading">Overtrading</span> — entering out of boredom in a “dead” market where there is no volume or volatility.',
      '<span class="trading-detail-subheading">Impulse slippage</span> — the real stop-close price turns out worse than calculated.',
      '<span class="trading-detail-subheading">Typical strategies:</span> <em>Momentum breakout</em>, <em>Trading from levels and liquidity sweeps</em>.'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Утримання угоди:</span> від кількох секунд (піпсування) до 15–30 хвилин (класичний скальпінг).',
      '<span class="trading-detail-subheading">Основний графік:</span> <code>1s–1m</code> (для піпсування) або <code>1m–3m</code> (для скальпінгу) — пошук точки входу, постановка короткого стопа та фіксація.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> <code>15m</code> / <code>1h</code> — найближчі сильні рівні та напрямок локального імпульсу.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> стакан заявок (DOM) і стрічка угод, кластерний/вертикальний обʼєм (дельта), <code>VWAP</code> і швидкі <code>EMA</code> (9 і 21) — запізнілі індикатори не використовуються.',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> фʼючерси (робоче плече зазвичай <code>3x–10x</code> за жорсткого контролю ризику на угоду, новачкові — не вище <code>2x–3x</code>); вимагає <strong>2–4 години безперервної концентрації біля монітора</strong> під час активної сесії.',
      '<span class="trading-detail-subheading">Суть:</span> вилучення невеликого прибутку (0.1–0.8%) із частих коротких угод на локальних імпульсах, відскоках від щільностей у стакані та знятті ближньої ліквідності без очікування великого тренду.',
      '<span class="trading-detail-subheading">Плюси і мінуси:</span>',
      '<span class="trading-detail-subheading">Плюси:</span> багато точок входу щодня, немає перенесення позицій через ніч, швидкий зворотний звʼязок щодо помилок.',
      '<span class="trading-detail-subheading">Мінуси:</span> висока стомлюваність і стрес, комісії та спред сильно зменшують профіт, найменше ковзання руйнує математику угоди.',
      '<span class="trading-detail-subheading">Кому більше підходить за психологією:</span> людям із швидкою реакцією, високою стресостійкістю та вмінням миттєво «обнулювати» емоції після закритої угоди. Тим, кому простіше діяти за чіткими тригерами тут і зараз, ніж чекати розвʼязки днями.',
      '<span class="trading-detail-subheading">Критично:</span> жорсткий денний ліміт збитків (стоп на день), мейкер-ордера / низькі комісії біржі, стабільний інтернет і заздалегідь виставлений стоп-лосс.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">«Відпрацювання» після стопа</span> — спроба повернути збиток подвоєним обсягом у наступну хвилину.',
      '<span class="trading-detail-subheading">Комісійна пастка</span> — при серії дрібних угод біржа забирає більше, ніж приносить рух ціни.',
      '<span class="trading-detail-subheading">Овертрейдинг</span> — входи від нудьги на «мертвому» ринку, де немає обсягу та волатильності.',
      '<span class="trading-detail-subheading">Ковзання на імпульсі</span> — реальна ціна закриття за стопом виявляється гіршою за розрахункову.',
      '<span class="trading-detail-subheading">Типові стратегії:</span> <em>Пробій імпульсу</em>, <em>Від рівнів і зняття ліквідності</em>.'
    ]
  }
};

const intradayNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Удержание сделки:</span> от 30 минут до конца текущего торгового дня (без переноса через ночь).',
      '<span class="trading-detail-subheading">Основной график:</span> <code>5m</code> или <code>15m</code> — поиск точки входа, расчёт стоп-лосса и сопровождение позиции.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> <code>1h</code> / <code>4h</code> — дневная и внутринедельная структура, ключевые зоны поддержки/сопротивления.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> горизонтальные уровни, объёмы, <code>VWAP</code>, скользящие средние (<code>EMA 20 / 50 / 200</code>), <code>RSI</code> и сессионные максимумы/минимумы (Азия, Европа, США).',
      '<span class="trading-detail-subheading">Формат и занятость:</span> фьючерсы (обычно плечо <code>2x–5x</code>, для новичков <code>1x–3x</code>) или спот; требует <strong>1.5–3 часа активного внимания</strong> в ключевые сессии (например, на открытии Европы или США) и регулярной проверки открытых сделок.',
      '<span class="trading-detail-subheading">Суть:</span> отработка внутридневных волн и импульсов с опорой на смену волатильности торговых сессий и закрытием всех позиций до завершения дня.',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<em>Плюсы:</em> нет риска ночных гэпов и резких движений на тонком ночном рынке, понятный ритм дня, меньше спешки, чем в скальпинге.',
      '<em>Минусы:</em> ограничен потенциал движения по сравнению со свингом, можно пропустить крупный тренд, если принудительно крыть позицию в конце дня.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> тем, кто ценит предсказуемый распорядок, не любит оставлять открытые позиции на ночь «без присмотра» и умеет спокойно ждать свой сетап вместо постоянных кликов.',
      '<span class="trading-detail-subheading">Критично:</span> заранее заданный тейк-профит и стоп-лосс, учёт времени важных публикаций/сессий и правило закрытия или перевода в безубыток до конца дня.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">Невольный перенос через ночь</span> — сделка ушла в минус, и вместо фиксации убытка трейдер оставляет её «до завтра».',
      '<span class="trading-detail-subheading">Вход в середине боковика</span> — сделка без чёткого уровня или импульса, где цена просто пилит стоп.',
      '<span class="trading-detail-subheading">Игнорирование смены сессий</span> — вход в момент затухания объёмов или прямо перед резким открытием США.',
      '<span class="trading-detail-subheading">Типовые стратегии:</span> <em>От уровней и ликвидности</em>, <em>Пробой импульса / По тренду</em>, <em>Торговля в диапазоне</em>.'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Trade holding period:</span> from 30 minutes until the end of the current trading day (without carrying positions overnight).',
      '<span class="trading-detail-subheading">Primary chart:</span> <code>5m</code> or <code>15m</code> — used to identify entry points, calculate the stop-loss and manage the position.',
      '<span class="trading-detail-subheading">Supporting charts:</span> <code>1h</code> / <code>4h</code> — the daily and intraday structure, as well as key support and resistance zones.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> horizontal levels, volume, <code>VWAP</code>, moving averages (<code>EMA 20 / 50 / 200</code>), <code>RSI</code>, and session highs/lows (Asia, Europe, the US).',
      '<span class="trading-detail-subheading">Format and workload:</span> futures (usually <code>2x–5x</code> leverage, and <code>1x–3x</code> for beginners) or spot; requires <strong>1.5–3 hours of active attention</strong> during key sessions (for example, at the opening of Europe or the US) and regular checks of open positions.',
      '<span class="trading-detail-subheading">Core idea:</span> trading intraday waves and impulses based on changes in the volatility of trading sessions, with every position closed before the end of the day.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<em>Pros:</em> no overnight gap risk or sharp moves in a thin nighttime market, a clear daily rhythm and less urgency than in scalping.',
      '<em>Cons:</em> the potential move is limited compared with swing trading, and a major trend may be missed if positions are forced to close at the end of the day.',
      '<span class="trading-detail-subheading">Who this suits psychologically:</span> traders who value a predictable routine, do not like leaving open positions overnight “without supervision” and can patiently wait for their setup instead of constantly clicking.',
      '<span class="trading-detail-subheading">Critical:</span> a predefined take-profit and stop-loss, awareness of important news/session times, and a rule to close or move to break-even before the end of the day.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">Involuntary overnight carry</span> — the trade moves into loss, and instead of fixing the loss, the trader leaves it “until tomorrow”.',
      '<span class="trading-detail-subheading">Entering the middle of a range</span> — a trade without a clear level or impulse, where the price simply stops out the position.',
      '<span class="trading-detail-subheading">Ignoring session changes</span> — entering as volume fades or immediately before the sharp US open.',
      '<span class="trading-detail-subheading">Typical strategies:</span> <em>Trading from levels and liquidity</em>, <em>Momentum breakout / Trend trading</em>, <em>Range trading</em>.'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Утримання угоди:</span> від 30 хвилин до кінця поточного торгового дня (без перенесення через ніч).',
      '<span class="trading-detail-subheading">Основний графік:</span> <code>5m</code> або <code>15m</code> — пошук точки входу, розрахунок стоп-лосу та супровід позиції.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> <code>1h</code> / <code>4h</code> — денна та внутрішньотижнева структура, ключові зони підтримки/опору.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> горизонтальні рівні, обсяги, <code>VWAP</code>, ковзні середні (<code>EMA 20 / 50 / 200</code>), <code>RSI</code> та сесійні максимуми/мінимуми (Азія, Європа, США).',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> фʼючерси (зазвичай плече <code>2x–5x</code>, для новачків <code>1x–3x</code>) або спот; вимагає <strong>1.5–3 години активної уваги</strong> у ключові сесії (наприклад, на відкритті Європи чи США) та регулярної перевірки відкритих угод.',
      '<span class="trading-detail-subheading">Суть:</span> відпрацювання внутрішньоденних хвиль та імпульсів з опорою на зміну волатильності торгових сесій і закриття всіх позицій до завершення дня.',
      '<span class="trading-detail-subheading">Плюси і мінуси:</span>',
      '<em>Плюси:</em> немає ризику нічних гэпів і різких рухів на тонкому нічному ринку, зрозумілий ритм дня, менше поспіху, ніж у скальпінгу.',
      '<em>Мінуси:</em> потенціал руху обмежений порівняно зі свінгом, можна пропустити великий тренд, якщо примусово закривати позицію наприкінці дня.',
      '<span class="trading-detail-subheading">Кому більше підходить за психологією:</span> тим, хто цінує передбачуваний розклад, не любить залишати відкриті позиції на ніч «без нагляду» і вміє спокійно чекати свого сетапу замість постійних кліків.',
      '<span class="trading-detail-subheading">Критично:</span> заздалегідь заданий тейк-профіт і стоп-лосс, врахування часу важливих публікацій/сесій і правило закриття або переведення в беззбитковість до кінця дня.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">Мимовільне перенесення через ніч</span> — угода перейшла в мінус, і замість фіксації збитку трейдер залишає її «до завтра».',
      '<span class="trading-detail-subheading">Вхід посередині флэта</span> — угода без чіткого рівня або імпульсу, де ціна просто вибиває стоп.',
      '<span class="trading-detail-subheading">Ігнорування зміни сесій</span> — вхід у момент згасання обсягів або прямо перед різким відкриттям США.',
      '<span class="trading-detail-subheading">Типові стратегії:</span> <em>Від рівнів і ліквідності</em>, <em>Пробій імпульсу / За трендом</em>, <em>Торгівля в діапазоні</em>.'
    ]
  }
};

const swingNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Удержание сделки:</span> от 2–3 дней до 2–3 недель.',
      '<span class="trading-detail-subheading">Основной график:</span> <code>4h</code> (реже <code>1h</code> или <code>1D</code>) — поиск сетапа, уровня входа и постановка структурного стопа.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> <code>1D</code> / <code>1W</code> — старший тренд, глобальные зоны интереса и ключевые экстремумы.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> рыночная структура (<code>HH/HL</code>, <code>LH/LL</code>), зоны спроса и предложения, уровни поддержки/сопротивления, <code>RSI</code> (дивергенции/перегрев), <code>EMA</code> и открытый интерес / фандинг как фон.',
      '<span class="trading-detail-subheading">Формат и занятость:</span> спот или фьючерсы с умеренным плечом (<code>1x–3x</code>); достаточно <strong>20–40 минут 1–2 раза в день</strong> для проверки графиков, расстановки алертов и корректировки стопов.',
      '<span class="trading-detail-subheading">Суть:</span> взятие полноценного ценового импульса (свинга) внутри тренда или диапазона с расчётом на более крупное движение, чем в интрадее.',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> не нужно сидеть у экрана часами, выше потенциал прибыли на одну сделку (лучшее соотношение риск/прибыль), меньше влияния мелкого рыночного шума.',
      '<span class="trading-detail-subheading">Минусы:</span> стопы шире, чем в интрадее (требуется точный расчёт размера позиции), деньги заморожены на несколько дней, при удержании фьючерсов капает фандинг.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> терпеливым людям, которые умеют ждать формирования сетапа, спокойно переносят плавающие колебания цены в течение дня и не дёргают сделку из-за каждой красной свечи.',
      '<span class="trading-detail-subheading">Критично:</span> расчёт объёма позиции от ширины структурного стопа (а не «на глаз»), учёт ставки финансирования при длительном удержании и терпение при наборе/ведении сделки.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">Завышенный объём на широком стопе</span> — если стоп на <code>4h</code> составляет 5%, а плечо большое, даже стандартная волатильность приведёт к крупному убытку.',
      '<span class="trading-detail-subheading">Ранний выход из-за мелкого отката</span> — фиксация крошечного плюса при первом откате на <code>1h</code> перед основным движением.',
      '<span class="trading-detail-subheading">Игнорирование старшего тренда</span> — попытка поймать свинг-разворот против сильного импульса на <code>1D</code>.',
      '<span class="trading-detail-subheading">Типовые стратегии:</span> <em>От уровней и ликвидности</em>, <em>Пробой импульса / По тренду</em>, <em>Контртренд / От экстремумов</em>.'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Trade holding period:</span> from 2–3 days to 2–3 weeks.',
      '<span class="trading-detail-subheading">Primary chart:</span> <code>4h</code> (less often <code>1h</code> or <code>1D</code>) — used to find the setup, identify the entry level and place a structural stop.',
      '<span class="trading-detail-subheading">Supporting charts:</span> <code>1D</code> / <code>1W</code> — higher-timeframe trend, global areas of interest and key extremes.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> market structure (<code>HH/HL</code>, <code>LH/LL</code>), supply and demand zones, support/resistance levels, <code>RSI</code> (divergences/overbought or oversold conditions), <code>EMA</code>, and open interest / funding as background factors.',
      '<span class="trading-detail-subheading">Format and workload:</span> spot or futures with moderate leverage (<code>1x–3x</code>); <strong>20–40 minutes once or twice a day</strong> is enough to review charts, set alerts and adjust stops.',
      '<span class="trading-detail-subheading">Core idea:</span> capturing a full price swing within a trend or range, aiming for a larger move than in intraday trading.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> no need to watch the screen for hours, greater profit potential per trade (a better risk/reward ratio), and less influence from minor market noise.',
      '<span class="trading-detail-subheading">Cons:</span> stops are wider than in intraday trading (position sizing must be precise), capital is locked for several days, and futures funding is charged while a position is held.',
      '<span class="trading-detail-subheading">Who this suits psychologically:</span> patient people who can wait for a setup to form, calmly tolerate floating price fluctuations during the day and do not exit because of every red candle.',
      '<span class="trading-detail-subheading">Critical:</span> calculate position size from the width of the structural stop rather than by estimation, account for the funding rate during longer holds, and remain patient when entering and managing the trade.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">Excessive size with a wide stop</span> — if the stop on <code>4h</code> is 5% and leverage is high, even normal volatility can lead to a major loss.',
      '<span class="trading-detail-subheading">Exiting early after a small pullback</span> — taking a tiny profit on the first <code>1h</code> pullback before the main move.',
      '<span class="trading-detail-subheading">Ignoring the higher-timeframe trend</span> — trying to catch a swing reversal against a strong <code>1D</code> impulse.',
      '<span class="trading-detail-subheading">Typical strategies:</span> <em>Trading from levels and liquidity</em>, <em>Momentum breakout / Trend trading</em>, <em>Countertrend / Trading from extremes</em>.'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Утримання угоди:</span> від 2–3 днів до 2–3 тижнів.',
      '<span class="trading-detail-subheading">Основний графік:</span> <code>4h</code> (рідше <code>1h</code> або <code>1D</code>) — пошук сетапу, рівня входу та постановка структурного стопа.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> <code>1D</code> / <code>1W</code> — старший тренд, глобальні зони інтересу та ключові екстремуми.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> ринкова структура (<code>HH/HL</code>, <code>LH/LL</code>), зони попиту та пропозиції, рівні підтримки/опору, <code>RSI</code> (дивергенції/перегрів), <code>EMA</code> та відкритий інтерес / фандинг як фон.',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> спот або фʼючерси з помірним плечем (<code>1x–3x</code>); достатньо <strong>20–40 хвилин 1–2 рази на день</strong> для перевірки графіків, розстановки алертів і коригування стопів.',
      '<span class="trading-detail-subheading">Суть:</span> взяття повноцінного цінового імпульсу (свінгу) всередині тренду або діапазону з розрахунком на більший рух, ніж в інтрадей.',
      '<span class="trading-detail-subheading">Плюси і мінуси:</span>',
      '<span class="trading-detail-subheading">Плюси:</span> не потрібно сидіти біля екрана годинами, вищий потенціал прибутку на одну угоду (краще співвідношення ризик/прибуток), менший вплив дрібного ринкового шуму.',
      '<span class="trading-detail-subheading">Мінуси:</span> стопи ширші, ніж в інтрадей (потрібен точний розрахунок розміру позиції), гроші заморожені на кілька днів, при утриманні фʼючерсів нараховується фандинг.',
      '<span class="trading-detail-subheading">Кому більше підходить за психологією:</span> терплячим людям, які вміють чекати формування сетапу, спокійно переносять плаваючі коливання ціни протягом дня і не дергають угоду через кожну червону свічку.',
      '<span class="trading-detail-subheading">Критично:</span> розрахунок обсягу позиції від ширини структурного стопа (а не «на око»), врахування ставки фінансування при тривалому утриманні та терпіння під час набору/ведення угоди.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">Завищений обʼєм на широкому стопі</span> — якщо стоп на <code>4h</code> становить 5%, а плече велике, навіть стандартна волатильність призведе до великого збитку.',
      '<span class="trading-detail-subheading">Ранній вихід через дрібне відкат</span> — фіксація крихітного плюсу при першому відкаті на <code>1h</code> перед основним рухом.',
      '<span class="trading-detail-subheading">Ігнорування старшого тренду</span> — спроба зловити свінг-розворот проти сильного імпульсу на <code>1D</code>.',
      '<span class="trading-detail-subheading">Типові стратегії:</span> <em>Від рівнів і ліквідності</em>, <em>Пробій імпульсу / За трендом</em>, <em>Контртренд / Від екстремумів</em>.'
    ]
  }
};

const positionNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Удержание сделки:</span> от нескольких недель до нескольких месяцев.',
      '<span class="trading-detail-subheading">Основной график:</span> <code>1D</code> — оценка структуры, точек входа на коррекциях и управления позицией.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> <code>1W</code> / <code>3D</code> — долгосрочный тренд, фазы накопления и распределения.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> глобальная рыночная структура, ключевые недельные уровни, <code>EMA 50 / 200</code>, макроэкономический календарь, доминация BTC, открытый интерес и рыночные циклы.',
      '<span class="trading-detail-subheading">Формат и занятость:</span> преимущественно спот или фьючерсы с минимальным плечом (<code>1x–2x</code>); требует <strong>несколько часов в неделю</strong> (разбор графиков по выходным и короткие проверки в будни).',
      '<span class="trading-detail-subheading">Суть:</span> сопровождение крупных трендовых волн внутри рыночного цикла с опорой на старшие таймфреймы и макроконтекст, без попыток поймать каждый локальный откат.',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> минимальная эмоциональная нагрузка в повседневной жизни, можно совмещать с основной работой или бизнесом, потенциал крупных движений в трендовые фазы.',
      '<span class="trading-detail-subheading">Минусы:</span> редкие точки входа, глубокие просадки во время коррекций и боковиков, капитал надолго связан в одной или нескольких идеях.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> спокойным, стратегически мыслящим людям с высокой эмоциональной выдержкой, способным сохранять хладнокровие во время глубоких просадок и долго ждать реализации сценария.',
      '<span class="trading-detail-subheading">Критично:</span> низкое плечо (или спот), чтобы не получить ликвидацию на резкой коррекции, дисциплина в соблюдении глобального плана и трезвая оценка макрофона.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">Паника на недельной коррекции</span> — закрытие позиции в убыток на плановом откате перед продолжением тренда.',
      '<span class="trading-detail-subheading">Слишком высокое плечо для долгого горизонта</span> — за несколько недель почти всегда случается хотя бы один жёсткий пролив.',
      '<span class="trading-detail-subheading">Затягивание выхода</span> — когда тренд уже выдохся, а позиция удерживается по привычке «вдруг ещё вырастет».',
      '<span class="trading-detail-subheading">Типовые стратегии:</span> <em>Пробой импульса / По тренду</em>, <em>От уровней и ликвидности</em>, <em>Торговля в диапазоне</em>.'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Trade holding period:</span> from several weeks to several months.',
      '<span class="trading-detail-subheading">Primary chart:</span> <code>1D</code> — used to assess market structure, correction-based entry points and position management.',
      '<span class="trading-detail-subheading">Supporting charts:</span> <code>1W</code> / <code>3D</code> — long-term trend, accumulation and distribution phases.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> global market structure, key weekly levels, <code>EMA 50 / 200</code>, the macroeconomic calendar, BTC dominance, open interest and market cycles.',
      '<span class="trading-detail-subheading">Format and workload:</span> primarily spot or futures with minimal leverage (<code>1x–2x</code>); requires <strong>several hours per week</strong> (weekend chart reviews and short weekday checks).',
      '<span class="trading-detail-subheading">Core idea:</span> following major trend waves within a market cycle, using higher timeframes and macro context without trying to catch every local pullback.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> minimal emotional load in everyday life, can be combined with a primary job or business, and strong profit potential during trending phases.',
      '<span class="trading-detail-subheading">Cons:</span> rare entry points, deep drawdowns during corrections and ranges, and capital locked for a long time in one or several ideas.',
      '<span class="trading-detail-subheading">Who this suits psychologically:</span> calm, strategic thinkers with high emotional resilience who can stay composed during deep drawdowns and wait patiently for the scenario to play out.',
      '<span class="trading-detail-subheading">Critical:</span> low leverage or spot to avoid liquidation during a sharp correction, discipline in following the global plan and a realistic assessment of the macro background.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">Panic during a weekly correction</span> — closing the position at a loss during a planned pullback before the trend resumes.',
      '<span class="trading-detail-subheading">Excessively high leverage over a long horizon</span> — over several weeks, at least one sharp selloff will almost always occur.',
      '<span class="trading-detail-subheading">Delaying the exit</span> — holding a position because of habit when the trend has already faded, “just in case it rises again”.',
      '<span class="trading-detail-subheading">Typical strategies:</span> <em>Momentum breakout / Trend trading</em>, <em>Trading from levels and liquidity</em>, <em>Range trading</em>.'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Утримання угоди:</span> від кількох тижнів до кількох місяців.',
      '<span class="trading-detail-subheading">Основний графік:</span> <code>1D</code> — оцінка структури, точок входу на корекціях та управління позицією.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> <code>1W</code> / <code>3D</code> — довгостроковий тренд, фази накопичення та розподілу.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> глобальна ринкова структура, ключові тижневі рівні, <code>EMA 50 / 200</code>, макроекономічний календар, домінація BTC, відкритий інтерес і ринкові цикли.',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> переважно спот або фʼючерси з мінімальним плечем (<code>1x–2x</code>); потребує <strong>кількох годин на тиждень</strong> (розбір графіків у вихідні та короткі перевірки у будні).',
      '<span class="trading-detail-subheading">Суть:</span> супровід великих трендових хвиль всередині ринкового циклу з опорою на старші таймфрейми та макроконтекст, без спроб зловити кожне локальне відкатування.',
      '<span class="trading-detail-subheading">Плюси і мінуси:</span>',
      '<span class="trading-detail-subheading">Плюси:</span> мінімальне емоційне навантаження в повсякденному житті, можна поєднувати з основною роботою або бізнесом, потенціал великих рухів у трендові фази.',
      '<span class="trading-detail-subheading">Мінуси:</span> рідкісні точки входу, глибокі просадки під час корекцій і боковиків, капітал надовго повʼязаний в одній або кількох ідеях.',
      '<span class="trading-detail-subheading">Кому більше підходить за психологією:</span> спокійним, стратегічно мислячим людям із високою емоційною витримкою, здатним зберігати холоднокровність під час глибоких просадок і довго чекати реалізації сценарію.',
      '<span class="trading-detail-subheading">Критично:</span> низьке плече (або спот), щоб не отримати ліквідацію на різкій корекції, дисципліна у дотриманні глобального плану та тверезе оцінювання макрофону.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">Паніка на тижневій корекції</span> — закриття позиції зі збитком на плановому відкаті перед продовженням тренду.',
      '<span class="trading-detail-subheading">Надто високе плече для довгого горизонту</span> — за кілька тижнів майже завжди трапляється хоча б один жорсткий пролив.',
      '<span class="trading-detail-subheading">Затягування виходу</span> — коли тренд уже виснажився, а позиція утримується звичкою «раптом ще виросте».',
      '<span class="trading-detail-subheading">Типові стратегії:</span> <em>Пробій імпульсу / За трендом</em>, <em>Від рівнів і ліквідності</em>, <em>Торгівля в діапазоні</em>.'
    ]
  }
};

const investmentNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Удержание сделки:</span> от 6 месяцев до нескольких лет.',
      '<span class="trading-detail-subheading">Основной график:</span> <code>1W</code> (и <code>1M</code>) — оценка рыночных циклов, зон недооценки и перегрева.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> <code>1D</code> — только для ориентира при поэтапных покупках или фиксации части позиции.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> стратегия усреднения (<code>DCA</code>), индекс страха и жадности, метрики циклов/ончейн-данные, токеномика и фундаментальные показатели проекта.',
      '<span class="trading-detail-subheading">Формат и занятость:</span> <strong>только спот без кредитного плеча</strong>; минимальная занятость — <strong>от 15–30 минут раз в неделю или раз в месяц</strong> по заранее заданному графику покупок/ребалансировки.',
      '<span class="trading-detail-subheading">Суть:</span> планомерное накопление отобранных активов на дистанции (например, равными суммами через заданные интервалы — DCA) и частичная фиксация прибыли на фазах рыночной эйфории.',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> не требует ежедневного мониторинга графиков, защищает от необходимости угадать идеальное дно, опирается на долгосрочный рост сильных активов и циклы рынка.',
      '<span class="trading-detail-subheading">Минусы:</span> медленный результат, в затяжной медвежьей фазе портфель может долго быть в минусе, слабые монеты могут не восстановиться даже после нового цикла.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> людям с горизонтом мышления в годы, которым проще придерживаться регулярного плана накоплений, чем следить за внутридневными колебаниями.',
      '<span class="trading-detail-subheading">Критично:</span> отказ от плеча и маржинальных займов, строгий отбор активов (не тащить в «долгий ящик» откровенный мусор без ликвидности и фундаментала) и наличие подушки безопасности вне рынка.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">Слепой HODL любых монет</span> — вера в то, что любой альткоин обязательно обновит максимум в следующем цикле.',
      '<span class="trading-detail-subheading">Отсутствие плана фиксации</span> — рост портфеля на бумаге в бычий рынок и возврат прибыли обратно при развороте цикла.',
      '<span class="trading-detail-subheading">Усреднение падающего актива без лимита</span> — доливка в слабую монету, теряющую долю рынка.',
      '<span class="trading-detail-subheading">Типовые стратегии:</span> <em>DCA-накопление</em>, <em>Торговля в диапазоне</em> (на макроуровнях), <em>От уровней и ликвидности</em> (на недельных зонах).'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Trade holding period:</span> from 6 months to several years.',
      '<span class="trading-detail-subheading">Primary chart:</span> <code>1W</code> (and <code>1M</code>) — used to assess market cycles, undervaluation zones and overheating.',
      '<span class="trading-detail-subheading">Supporting charts:</span> <code>1D</code> — only as a reference during staged purchases or partial position exits.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> dollar-cost averaging (<code>DCA</code>), the Fear and Greed Index, cycle metrics/on-chain data, tokenomics and fundamental project indicators.',
      '<span class="trading-detail-subheading">Format and workload:</span> <strong>spot only, with no margin leverage</strong>; minimum workload is <strong>15–30 minutes once a week or once a month</strong>, following a predefined purchase/rebalancing schedule.',
      '<span class="trading-detail-subheading">Core idea:</span> accumulating selected assets gradually over time (for example, in equal amounts at fixed intervals — DCA) and partially realizing profit during phases of market euphoria.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> no need for daily chart monitoring, eliminates the need to guess the perfect bottom, and relies on the long-term growth of strong assets and market cycles.',
      '<span class="trading-detail-subheading">Cons:</span> slow results, a portfolio can remain underwater for a long time during a prolonged bear phase, and weak coins may never recover even after a new cycle.',
      '<span class="trading-detail-subheading">Who this suits psychologically:</span> people who think in years and prefer to follow a regular accumulation plan rather than monitor intraday fluctuations.',
      '<span class="trading-detail-subheading">Critical:</span> avoid leverage and margin loans, apply strict asset selection rather than holding obviously low-liquidity or fundamentally weak assets indefinitely, and maintain a safety reserve outside the market.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">Blindly HODLing every coin</span> — believing that every altcoin will inevitably set a new high in the next cycle.',
      '<span class="trading-detail-subheading">No profit-taking plan</span> — watching portfolio gains on paper during a bull market and giving the profits back when the cycle reverses.',
      '<span class="trading-detail-subheading">Averaging down without limits</span> — repeatedly adding to a weak coin that is losing market share.',
      '<span class="trading-detail-subheading">Typical strategies:</span> <em>DCA accumulation</em>, <em>Range trading</em> (at macro levels), <em>Trading from levels and liquidity</em> (at weekly zones).'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Утримання угоди:</span> від 6 місяців до кількох років.',
      '<span class="trading-detail-subheading">Основний графік:</span> <code>1W</code> (і <code>1M</code>) — оцінка ринкових циклів, зон недооцінки та перегріву.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> <code>1D</code> — лише для орієнтування при поетапних покупках або фіксації частини позиції.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> стратегія усереднення (<code>DCA</code>), індекс страху і жадібності, метрики циклів/ончейн-дані, токеноміка та фундаментальні показники проєкту.',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> <strong>лише спот без кредитного плеча</strong>; мінімальна зайнятість — <strong>від 15–30 хвилин раз на тиждень або раз на місяць</strong> за заздалегідь заданим графіком покупок/ребалансування.',
      '<span class="trading-detail-subheading">Суть:</span> планомірне накопичення відібраних активів на дистанції (наприклад, рівними сумами через задані інтервали — DCA) і часткова фіксація прибутку на фазах ринкового ейфорії.',
      '<span class="trading-detail-subheading">Плюси і мінуси:</span>',
      '<span class="trading-detail-subheading">Плюси:</span> не потребує щоденного моніторингу графіків, захищає від необхідності вгадати ідеальне дно, спирається на довгострокове зростання сильних активів і цикли ринку.',
      '<span class="trading-detail-subheading">Мінуси:</span> повільний результат, у затяжній ведмежій фазі портфель може довго залишатися в мінусі, слабкі монети можуть не відновитися навіть після нового циклу.',
      '<span class="trading-detail-subheading">Кому більше підходить за психологією:</span> людям із горизонтом мислення в роки, для яких простіше дотримуватися регулярного плану накопичень, ніж стежити за внутрішньоденними коливаннями.',
      '<span class="trading-detail-subheading">Критично:</span> відмова від плеча й маржинальних позик, строгий відбір активів (не тягти в «довгий ящик» безглуздий мусор без ліквідності та фундаменту) і наявність подушки безпеки поза ринком.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">Сліпий HODL будь-яких монет</span> — віра в те, що будь-який альткоїн обовʼязково оновить максимум у наступному циклі.',
      '<span class="trading-detail-subheading">Відсутність плану фіксації</span> — ріст портфеля на папері в бичачий ринок і повернення прибутку назад під час розвороту циклу.',
      '<span class="trading-detail-subheading">Усереднення активу без ліміту</span> — доливання в слабку монету, яка втрачає частку ринку.',
      '<span class="trading-detail-subheading">Типові стратегії:</span> <em>DCA-накопичення</em>, <em>Торгівля в діапазоні</em> (на макрорівнях), <em>Від рівнів і ліквідності</em> (на тижневих зонах).'
    ]
  }
};

const newsNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Удержание сделки:</span> от нескольких минут до пары дней вокруг конкретного события (решения по ставке, отчёт по инфляции CPI, листинг, крупный разлок токенов, обновление сети или судебное решение).',
      '<span class="trading-detail-subheading">Основной график:</span> <code>1m–15m</code> — для быстрой реакции после выхода факта и оценки поведения цены.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> <code>1h</code> / <code>4h</code> — ближайшие уровни, куда может прилететь импульс, и направление до события.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> экономический календарь, лента новостей, объёмы, открытый интерес и фандинг (показывают, насколько рынок уже перегрет до выхода новости).',
      '<span class="trading-detail-subheading">Формат и занятость:</span> спот или фьючерсы (плечо лучше держать консервативным — <code>1x–3x</code>, так как волатильность зашкаливает); занятость <strong>точечная, но интенсивная</strong> — подготовка сценариев заранее и концентрация в момент выхода события.',
      '<span class="trading-detail-subheading">Суть:</span> торговля вокруг конкретных катализаторов — по факту выхода данных или реакции рынка на ожидаемое/неожиданное событие, а не по плавному техническому сетапу.',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> быстрая волатильность и чёткие триггеры по времени, можно поймать сильное движение за короткий срок.',
      '<span class="trading-detail-subheading">Минусы:</span> резкие шпили в обе стороны («сбор стопов» за секунды), сильное проскальзывание, частые ложные первые реакции («купи на слухах, продай на фактах»).',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> собранным людям с крепкими нервами, которые не теряются при резких свечах и готовы либо чётко отработать заранее прописанный сценарий, либо вовсе пропустить событие, если условия неидеальны.',
      '<span class="trading-detail-subheading">Критично:</span> не ставить слишком узкие стопы прямо в момент выхода новости (их легко сносит рыночным шумом), заранее определить сценарии для разных исходов и не входить «вслепую» на первой секунде.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">Реакция против заголовка</span> — новость формально «позитивная», но цена падает, потому что ожидания уже были заложены в цену заранее.',
      '<span class="trading-detail-subheading">Проскальзывание и лаги терминала</span> — ордер исполняется хуже расчётного на резком скачке ликвидности.',
      '<span class="trading-detail-subheading">Торговля «ради адреналина»</span> — входы в каждое событие без понимания, что именно ждёт рынок.',
      '<span class="trading-detail-subheading">Типовые стратегии:</span> <em>Пробой импульса</em>, <em>От уровней и ликвидности</em> (после снятия ликвидности на импульсе новости).'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Trade holding period:</span> from several minutes to a couple of days around a specific event (interest-rate decisions, CPI inflation reports, listings, major token unlocks, network upgrades or court rulings).',
      '<span class="trading-detail-subheading">Primary chart:</span> <code>1m–15m</code> — used for a fast reaction after the data is released and for assessing price behavior.',
      '<span class="trading-detail-subheading">Supporting charts:</span> <code>1h</code> / <code>4h</code> — nearby levels where the impulse may run and the market direction leading into the event.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> economic calendar, news feed, volume, open interest and funding (which show how overheated the market already is before the news).',
      '<span class="trading-detail-subheading">Format and workload:</span> spot or futures (it is better to keep leverage conservative at <code>1x–3x</code> because volatility is extreme); workload is <strong>occasional but intense</strong> — prepare scenarios in advance and concentrate during the event release.',
      '<span class="trading-detail-subheading">Core idea:</span> trading around specific catalysts — based on released data or the market’s reaction to an expected or unexpected event, rather than on a smooth technical setup.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> rapid volatility and clear time-based triggers, with the possibility of catching a strong move in a short period.',
      '<span class="trading-detail-subheading">Cons:</span> sharp spikes in both directions (“stop hunts” within seconds), high slippage and frequent false first reactions (“buy the rumor, sell the news”).',
      '<span class="trading-detail-subheading">Who this suits psychologically:</span> composed people with strong nerves who do not lose control during sharp candles and are ready either to execute a predefined scenario precisely or to skip the event if conditions are not ideal.',
      '<span class="trading-detail-subheading">Critical:</span> do not place overly tight stops directly at the news release, where market noise can easily trigger them; define scenarios for different outcomes in advance and never enter blindly during the first second.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">Reaction against the headline</span> — the news is formally positive, but price falls because expectations were already priced in.',
      '<span class="trading-detail-subheading">Slippage and terminal lag</span> — an order fills worse than calculated during a sudden liquidity spike.',
      '<span class="trading-detail-subheading">Trading for adrenaline</span> — entering every event without understanding what the market actually expects.',
      '<span class="trading-detail-subheading">Typical strategies:</span> <em>Momentum breakout</em>, <em>Trading from levels and liquidity</em> (after a news impulse removes liquidity).'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Утримання угоди:</span> від кількох хвилин до пару днів навколо конкретної події (рішення щодо ставки, звіт з інфляції CPI, листинг, великий розлок токенів, оновлення мережі або судове рішення).',
      '<span class="trading-detail-subheading">Основний графік:</span> <code>1m–15m</code> — для швидкої реакції після виходу факту та оцінки поведінки ціни.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> <code>1h</code> / <code>4h</code> — найближчі рівні, до яких може прилетіти імпульс, і напрямок до події.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> економічний календар, стрічка новин, обсяги, відкритий інтерес і фандинг (показують, наскільки ринок уже перегрітий до виходу новини).',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> спот або фʼючерси (краще тримати плече консервативним — <code>1x–3x</code>, оскільки волатильність зашкалює); зайнятість <strong>точкова, але інтенсивна</strong> — підготовка сценаріїв заздалегідь і концентрація в момент виходу події.',
      '<span class="trading-detail-subheading">Суть:</span> торгівля навколо конкретних каталізаторів — за фактом виходу даних або реакцією ринку на очікувану/неочікувану подію, а не за плавним технічним сетапом.',
      '<span class="trading-detail-subheading">Плюси і мінуси:</span>',
      '<span class="trading-detail-subheading">Плюси:</span> швидка волатильність і чіткі тригери за часом, можна зловити сильний рух за короткий строк.',
      '<span class="trading-detail-subheading">Мінуси:</span> різкі шипи в обидва боки («збір стопів» за секунди), сильне ковзання, часті хибні перші реакції («купи на чутках, продавай на фактах»).',
      '<span class="trading-detail-subheading">Кому більше підходить за психологією:</span> зібраним людям із міцними нервами, які не губляться при різких свічках і готові або чітко відпрацювати заздалегідь прописаний сценарій, або взагалі пропустити подію, якщо умови неідеальні.',
      '<span class="trading-detail-subheading">Критично:</span> не ставити занадто вузькі стопи прямо в момент виходу новини (їх легко знесе ринковим шумом), заздалегідь визначити сценарії для різних результатів і не входити «наосліп» на першу секунду.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">Реакція проти заголовка</span> — новина формально «позитивна», але ціна падає, бо очікування вже були закладені в ціну заздалегідь.',
      '<span class="trading-detail-subheading">Ковзання та лаги термінала</span> — ордер виконується гірше за розрахунковий на різкому стрибку ліквідності.',
      '<span class="trading-detail-subheading">Торгівля «заради адреналіну»</span> — входи в кожну подію без розуміння того, чого саме чекає ринок.',
      '<span class="trading-detail-subheading">Типові стратегії:</span> <em>Пробій імпульсу</em>, <em>Від рівнів і ліквідності</em> (після зняття ліквідності на імпульсі новини).'
    ]
  }
};

const arbitrageNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Удержание сделки:</span> от секунд/минут (межбиржевой или стаканный арбитраж) до недель/месяцев (фандинг-арбитраж и дельта-нейтральные связки).',
      '<span class="trading-detail-subheading">Основной график:</span> графики цены часто вторичны — важнее <strong>спреды котировок, ставки финансирования (Funding), базис (разница спот/фьючерс) и калькулятор комиссий</strong>.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> <code>5m–4h</code> — для контроля резких ценовых скачков, которые влияют на маржу и перебалансировку позиций.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> мониторинг ставок фандинга, сравнение цен/стаканов между биржами и инструментами, расчёт доходности с учётом комиссий и ввода/вывода средств.',
      '<span class="trading-detail-subheading">Формат и занятость:</span> связка спот + фьючерсы или работа на нескольких биржах/инструментах (при хеджировании маржа на фьючерсном плече требует контроля, чтобы не получить ликвидацию шорта/лонга на резком движении); занятость зависит от типа — от автоматизации/быстрых проверок при арбитраже спредов до <strong>15–30 минут в день</strong> при контроле позиций по фандингу.',
      '<span class="trading-detail-subheading">Суть:</span> извлечение прибыли из ценовых расхождений или ставки финансирования при минимизации или нейтрализации направленного ценового риска (например, покупка актива на споте и одновременный шорт эквивалентного объёма на бессрочных фьючерсах для получения положительного фандинга).',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> доходность меньше зависит от угадывания направления тренда, в фандинг-арбитраже можно получать регулярные выплаты при спокойном или растущем рынке.',
      '<span class="trading-detail-subheading">Минусы:</span> ставка фандинга может упасть или стать отрицательной, комиссии и перебалансировка съедают часть прибыли, при сильном росте цены маржа на шорт-плече требует внимания.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> методичным, аккуратным людям, которым ближе математика, расчёты и контроль цифр, чем азарт и поиск «иксов» на графике.',
      '<span class="trading-detail-subheading">Критично:</span> точный расчёт всех комиссий (вход, выход, переводы, возможный вывод), контроль маржинального запаса и мониторинг изменения ставки финансирования.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">Игнорирование комиссий и спреда</span> — на бумаге спред выглядит привлекательно, но после комиссий остаётся ноль или минус.',
      '<span class="trading-detail-subheading">Резкая смена фандинга или «отвязка» цены</span> — связка перестаёт приносить доход или требует ручного закрытия/пересборки.',
      '<span class="trading-detail-subheading">Ликвидация плечевой ноги</span> — при сильном пампе монеты шорт-позиция с высоким плечом может быть ликвидирована, если не следить за маржой.',
      '<span class="trading-detail-subheading">Типовые стратегии:</span> <em>Фандинг-арбитраж / Дельта-нейтрал</em>, <em>Межбиржевой / спот-фьючерсный арбитраж</em>.'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Trade holding period:</span> from seconds/minutes (cross-exchange or order-book arbitrage) to weeks/months (funding arbitrage and delta-neutral structures).',
      '<span class="trading-detail-subheading">Primary chart:</span> price charts are often secondary — more important are <strong>quote spreads, funding rates, basis (the spot/futures difference) and a fee calculator</strong>.',
      '<span class="trading-detail-subheading">Supporting charts:</span> <code>5m–4h</code> — used to monitor sharp price jumps that affect margin and position rebalancing.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> funding-rate monitoring, price/order-book comparisons across exchanges and instruments, and profitability calculations that include commissions and deposit/withdrawal costs.',
      '<span class="trading-detail-subheading">Format and workload:</span> spot + futures structures or operations across multiple exchanges/instruments (with hedging, futures margin requires close control to avoid liquidation of the short or long leg during a sharp move); workload depends on the type — from automation and quick checks for spread arbitrage to <strong>15–30 minutes per day</strong> for funding-position management.',
      '<span class="trading-detail-subheading">Core idea:</span> extracting profit from price discrepancies or funding rates while minimizing or neutralizing directional price risk (for example, buying an asset on spot and simultaneously shorting an equivalent amount on perpetual futures to collect positive funding).',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> profitability is less dependent on guessing the trend direction, and funding arbitrage can generate regular payments in calm or rising markets.',
      '<span class="trading-detail-subheading">Cons:</span> funding can fall or turn negative, fees and rebalancing reduce profit, and a strong price rally requires close attention to the margin on the short leg.',
      '<span class="trading-detail-subheading">Who this suits psychologically:</span> methodical, careful people who prefer mathematics, calculations and numerical controls to excitement and searching for “10x moves” on a chart.',
      '<span class="trading-detail-subheading">Critical:</span> calculate every fee precisely (entry, exit, transfers and possible withdrawals), maintain sufficient margin and monitor changes in the funding rate.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">Ignoring fees and the spread</span> — a spread may look attractive on paper, but commissions leave it at zero or negative.',
      '<span class="trading-detail-subheading">A sudden funding change or price depeg</span> — the structure stops generating income or requires manual closure/reconstruction.',
      '<span class="trading-detail-subheading">Liquidation of the leveraged leg</span> — during a strong coin pump, a highly leveraged short position may be liquidated if margin is not monitored.',
      '<span class="trading-detail-subheading">Typical strategies:</span> <em>Funding arbitrage / Delta-neutral</em>, <em>Cross-exchange / Spot-futures arbitrage</em>.'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Утримання угоди:</span> від секунд/хвилин (міжбіржовий або стаканний арбітраж) до тижнів/місяців (фандинг-арбітраж і дельта-нейтральні звʼязки).',
      '<span class="trading-detail-subheading">Основний графік:</span> графіки ціни часто другорядні — важливіші <strong>спреди котирувань, ставки фінансування (Funding), базис (різниця спот/фʼючерс) і калькулятор комісій</strong>.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> <code>5m–4h</code> — для контролю різких цінових стрибків, які впливають на маржу та перебалансування позицій.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> моніторинг ставок фандинга, порівняння цін/стаканів між біржами та інструментами, розрахунок прибутковості з урахуванням комісій і введення/виведення коштів.',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> звʼязка спот + фʼючерси або робота на кількох біржах/інструментах (при хеджуванні маржа на фʼючерсному плечі потребує контролю, щоб не отримати ліквідацію шорта/лонга на різкому руху); зайнятість залежить від типу — від автоматизації/швидких перевірок при арбітражі спредів до <strong>15–30 хвилин на день</strong> при контролі позицій за фандингом.',
      '<span class="trading-detail-subheading">Суть:</span> вилучення прибутку з цінових розбіжностей або ставки фінансування за мінімізації або нейтралізації спрямованого цінового ризику (наприклад, купівля активу на споті та одночасний шорт еквівалентного обсягу на безстрокових фʼючерсах для отримання позитивного фандинга).',
      '<span class="trading-detail-subheading">Плюси і мінуси:</span>',
      '<span class="trading-detail-subheading">Плюси:</span> прибутковість меншою мірою залежить від вгадування напряму тренду, у фандинг-арбітражі можна отримувати регулярні виплати на спокійному або зростаючому ринку.',
      '<span class="trading-detail-subheading">Мінуси:</span> ставка фандинга може впасти або стати відʼємною, комісії та перебалансування зʼїдають частину прибутку, при сильному росту ціни маржа на шорт-плечі потребує уваги.',
      '<span class="trading-detail-subheading">Кому більше підходить за психологією:</span> методичним, акуратним людям, для яких ближча математика, розрахунки й контроль цифр, ніж азарт і пошук «іксів» на графіку.',
      '<span class="trading-detail-subheading">Критично:</span> точний розрахунок усіх комісій (вхід, вихід, перекази, можливий висновок), контроль маржинального запасу та моніторинг зміни ставки фінансування.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">Ігнорування комісій і спреду</span> — на папері спред виглядає привабливо, але після комісій залишаються нуль або мінус.',
      '<span class="trading-detail-subheading">Різка зміна фандинга або «відвʼязка» ціни</span> — звʼязка перестає приносити дохід або потребує ручного закриття/перезбирання.',
      '<span class="trading-detail-subheading">Ліквідація плечової ноги</span> — при сильному пампі монети шорт-позиція з високим плечем може бути ліквідована, якщо не стежити за маржею.',
      '<span class="trading-detail-subheading">Типові стратегії:</span> <em>Фандинг-арбітраж / Дельта-нейтрал</em>, <em>Міжбіржовий / спот-фʼючерсний арбітраж</em>.'
    ]
  }
};

const algoNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Удержание сделки:</span> от нескольких часов до месяцев (зависит от настроек алгоритма и ширины сетки/цикла DCA).',
      '<span class="trading-detail-subheading">Основной график:</span> <code>15m–1D</code> (в зависимости от шага сетки и горизонта работы бота) — для разметки диапазона или зоны работы алгоритма.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> <code>4h</code> / <code>1W</code> — понимание общего тренда и границ, где диапазон может быть пробит.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> сетка лимитных ордеров (<code>Grid</code>), боты усреднения (<code>DCA</code>), волатильность (<code>ATR</code>), уровни поддержки/сопротивления и расчёт риска на случай выхода цены за пределы диапазона.',
      '<span class="trading-detail-subheading">Формат и занятость:</span> спот или фьючерсы (новичкам безопаснее начинать на споте без плеча или с минимальным плечом); сам бот работает автоматически, но трейдеру нужна <strong>регулярная проверка (1–2 раза в день или раз в несколько дней)</strong>, чтобы вовремя остановить или перенастроить его при смене рыночной фазы.',
      '<span class="trading-detail-subheading">Суть:</span> автоматизация рутинных действий по заданным правилам — например, сетка ордеров покупает на локальных снижениях и продаёт на отскоках внутри выбранного диапазона.',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> убирает эмоции из исполнения каждого мелкого ордера, бот работает круглосуточно без усталости и пропуска уровней в боковике.',
      '<span class="trading-detail-subheading">Минусы:</span> «не умеет думать» за пределами заданной логики — при сильном безоткатном падении сетка наберёт монету в просадку, а при выходе цены вверх за верхнюю границу бот может продать актив слишком рано и остаться вне дальнейшего роста.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> системным людям, которые любят настраивать правила и тестировать сценарии заранее, но при этом не считают, что «поставил бота и забыл навсегда».',
      '<span class="trading-detail-subheading">Критично:</span> задавать границы сетки по реальным уровням и волатильности, просчитывать сценарий выхода цены за верхнюю и нижнюю границы и иметь правило отключения/стопа бота.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">Запуск сетки в сильном тренде</span> — при безоткатном падении бот скупает всё ниже, а цена продолжает падать.',
      '<span class="trading-detail-subheading">Иллюзия пассивного дохода</span> — восприятие бота как «печатного станка», который сам разберётся с любым обвалом рынка.',
      '<span class="trading-detail-subheading">Слишком частый шаг сетки на низколиквидной паре</span> — комиссии и мелкие колебания дают слабый результат при высоком риске просадки.',
      '<span class="trading-detail-subheading">Типовые стратегии:</span> <em>Торговля в диапазоне (Grid)</em>, <em>DCA-накопление / усреднение</em>, <em>Автоматизация от уровней</em>.'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Trade holding period:</span> from several hours to several months (depending on algorithm settings and the grid/DCA cycle width).',
      '<span class="trading-detail-subheading">Primary chart:</span> <code>15m–1D</code> (depending on grid spacing and the bot’s operating horizon) — used to mark the range or the algorithm’s working zone.',
      '<span class="trading-detail-subheading">Supporting charts:</span> <code>4h</code> / <code>1W</code> — used to understand the overall trend and boundaries where the range may be broken.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> limit-order grids (<code>Grid</code>), averaging bots (<code>DCA</code>), volatility (<code>ATR</code>), support/resistance levels and risk calculations for a price exit beyond the range.',
      '<span class="trading-detail-subheading">Format and workload:</span> spot or futures (beginners should start with unleveraged spot or minimal leverage); the bot operates automatically, but the trader still needs <strong>regular checks once or twice a day or every few days</strong> to stop or reconfigure it when the market phase changes.',
      '<span class="trading-detail-subheading">Core idea:</span> automating routine actions according to predefined rules — for example, a grid buys during local declines and sells on rebounds inside the selected range.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> removes emotion from execution of every small order, operates around the clock without fatigue and continuously works levels in a sideways market.',
      '<span class="trading-detail-subheading">Cons:</span> it cannot reason beyond its predefined logic — during a strong, uninterrupted decline the grid accumulates the coin in a drawdown, while a price move above the upper boundary may cause the bot to sell too early and miss further upside.',
      '<span class="trading-detail-subheading">Who this suits psychologically:</span> systematic people who enjoy configuring rules and testing scenarios in advance, but do not believe that “set the bot and forget it forever” is a valid strategy.',
      '<span class="trading-detail-subheading">Critical:</span> set grid boundaries using real levels and volatility, calculate scenarios for price exits beyond both boundaries and define a bot shutdown/stop rule.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">Running a grid in a strong trend</span> — during an uninterrupted decline, the bot keeps buying lower and lower as the price continues to fall.',
      '<span class="trading-detail-subheading">The illusion of passive income</span> — treating the bot like a “money printer” that will automatically handle any market crash.',
      '<span class="trading-detail-subheading">A grid step that is too tight on a low-liquidity pair</span> — fees and small fluctuations create weak results while drawdown risk remains high.',
      '<span class="trading-detail-subheading">Typical strategies:</span> <em>Range trading (Grid)</em>, <em>DCA accumulation / Averaging</em>, <em>Automation from levels</em>.'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Утримання угоди:</span> від кількох годин до місяців (залежить від налаштувань алгоритму та ширини сітки/циклу DCA).',
      '<span class="trading-detail-subheading">Основний графік:</span> <code>15m–1D</code> (залежно від кроку сітки та горизонту роботи бота) — для розмітки діапазону або зони роботи алгоритму.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> <code>4h</code> / <code>1W</code> — розуміння загального тренду та меж, де діапазон може бути пробитий.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> сітка лімітних ордерів (<code>Grid</code>), боти усереднення (<code>DCA</code>), волатильність (<code>ATR</code>), рівні підтримки/опору та розрахунок ризику на випадок виходу ціни за межі діапазону.',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> спот або фʼючерси (новачкам безпечніше починати зі споту без плеча або з мінімальним плечем); сам бот працює автоматично, але трейдеру потрібна <strong>регулярна перевірка (1–2 рази на день або раз на кілька днів)</strong>, щоб вчасно зупинити або переналаштувати його після зміни ринкової фази.',
      '<span class="trading-detail-subheading">Суть:</span> автоматизація рутинних дій за заданими правилами — наприклад, сітка ордерів купує на локальних зниженнях і продає на відскоках всередині вибраного діапазону.',
      '<span class="trading-detail-subheading">Плюси і мінуси:</span>',
      '<span class="trading-detail-subheading">Плюси:</span> прибирає емоції з виконання кожного дрібного ордера, бот працює цілодобово без втоми та пропуску рівнів у боковику.',
      '<span class="trading-detail-subheading">Мінуси:</span> «не вміє мислити» поза заданою логікою — при сильному безвідкатному падінні сітка набере монету у просадку, а при виході ціни вгору за верхню межу бот може продати актив занадто рано й залишитися поза подальшим ростом.',
      '<span class="trading-detail-subheading">Кому більше підходить за психологією:</span> системним людям, які люблять налаштовувати правила й тестувати сценарії заздалегідь, але при цьому не вважають, що «поставив бота й забув назавжди».',
      '<span class="trading-detail-subheading">Критично:</span> задавати межі сітки за реальними рівнями та волатильністю, прораховувати сценарій виходу ціни за верхню й нижню межі й мати правило вимкнення/стопа бота.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">Запуск сітки у сильному тренді</span> — при безвідкатному падінні бот скуповує все нижче, а ціна продовжує падати.',
      '<span class="trading-detail-subheading">Ілюзія пасивного доходу</span> — сприйняття бота як «друкарського верстата», який сам розбереться з будь-яким обвалом ринку.',
      '<span class="trading-detail-subheading">Надто частий крок сітки на низьколіквідній парі</span> — комісії та дрібні коливання дають слабкий результат при високому ризику просадки.',
      '<span class="trading-detail-subheading">Типові стратегії:</span> <em>Торгівля в діапазоні (Grid)</em>, <em>DCA-накопичення / усереднення</em>, <em>Автоматизація від рівнів</em>.'
    ]
  }
};

function buildCheatSheetDetail(topic, lang, showGeneralRules = true) {
  const language = cheatSheetUi[lang] || cheatSheetUi.ENG;
  const title = topic.title[lang] || topic.title.ENG;
  const text = topic.text[lang] || topic.text.ENG;
  const details = topic.details?.[lang] || topic.details?.ENG;
  const detailSections = details
    ? details.map(section => `
        <div class="cheat-detail-section">
          <strong>${section.label}:</strong>
          <span>${section.text}</span>
        </div>
      `).join('')
    : '';

  return `
    <div class="cheat-detail-panel">
      <div class="cheat-detail-heading">${language.heading}</div>
      <h3 class="cheat-detail-title">${title}</h3>
      <p class="cheat-detail-text">${text}</p>
      ${detailSections ? `<div class="cheat-detail-sections">${detailSections}</div>` : ''}
      ${showGeneralRules ? `
        <div class="cheat-detail-rules">
          <div><strong>${language.ruleLabel}:</strong> ${language.rule}</div>
          <div><strong>${language.entryLabel}:</strong> ${language.entry}</div>
          <div><strong>${language.executionLabel}:</strong> ${language.execution}</div>
        </div>
      ` : ''}
    </div>
  `;
}

const detailConfig = {
  analytics: {
    label: 'АНАЛИТИКА',
    labelEng: 'ANALYTICS',
    labelUkr: 'АНАЛІТИКА',
    items: [
      { title: 'Fear & Greed Terminal', desc: 'Crypto market sentiment and BTC dominance.' },
      { title: 'Global Exchange Radar', desc: 'Market trends and macro signals.' },
      { title: 'Dominance', desc: 'BTC market share analysis.' },
      { title: 'dominance(history)', desc: 'Historical BTC dominance tracking.' },
      { title: 'Heatmap', desc: 'Market cap heatmap of top 25 assets.' },
      { title: 'RSI PRO Signals', desc: 'Automatic RSI oversold/overbought detection.' },
      { title: 'Whale Terminal', desc: 'Real-time large transaction tracking.' },
      { title: 'OI Terminal', desc: 'Open Interest and Funding Rates.' },
      { title: 'Smart Suite Intelligence', desc: 'Exchange flows and liquidation heatmaps.' },
      { title: 'Market Intelligence', titleRus: 'Календарь событий', titleEng: 'Economic Calendar', titleUkr: 'Календар подій', desc: 'Economic events and volatility analysis.' },
      { title: 'Binance Futures PRO', desc: 'Pro terminal for Binance Futures.' },
      { title: 'Market Overview', titleRus: 'Обзор рынка', titleEng: 'Market Overview', titleUkr: 'Огляд ринку', desc: 'Live crypto market data and TradingView charts.' }
    ]
  },
screeners: {
    label: 'СКРИНЕРЫ',
    labelEng: 'SCREENERS',
    labelUkr: 'СКРІНЕРИ',
    items: [
      { title: 'Grid Screener PRO', titleRus: 'Сеточный Скринер PRO', titleUkr: 'Сітковий Скринер PRO', desc: 'Real-time 3x3 multi-chart terminal' },
      { title: 'Скринер Топ-15', titleEng: 'Top-15 Screener', titleRus: 'Скринер Топ-15', titleUkr: 'Скрінер Топ-15', desc: 'Top-15 Binance Futures USDT screener.' },
      { title: 'Скринер тренда', titleEng: 'Trend Screener', titleRus: 'Скринер тренда', titleUkr: 'Скрінер тренда', desc: 'Market cap heatmap of top 25 assets.' },
      { title: 'Скринер RSI', titleEng: 'RSI Screener', titleRus: 'Скринер RSI', titleUkr: 'Скрінер RSI', desc: 'RSI screener for Binance Futures (USDT pairs).' },
      {
        title: 'New Tokens Screener',
        titleEng: 'New Tokens Screener',
        titleRus: 'Скринер новых токенов',
        titleUkr: 'Скринер нових токенів',
        desc: 'Multi-chain new DEX pools screener with filters and DEXTools charts.'
      },
      {
        title: 'Derivatives Screener',
        titleEng: 'Derivatives Screener',
        titleRus: 'Скринер деривативов',
        titleUkr: 'Скрінер деривативів',
        desc: 'Funding, open interest, volume, and long/short data for futures markets.'
      }
    ]
  }
};

/** * 4. ЛОГИКА СТРАНИЦ (NAVIGATION)
 */
function renderDetailTitle(element, label, title, section, index, lang) {
  element.textContent = `${label} — ${title}`;
  if (section !== 'analytics' || index !== 12) return;

  const subtitle = document.createElement('span');
  subtitle.className = 'detail-title-subtitle';
  subtitle.textContent = lang === 'ENG'
    ? '(Top 100)'
    : lang === 'UKR'
      ? '(топ 100)'
      : '(топ 100)';
  element.append(' ', subtitle);
}

window.showPage = function (pageId) {
  const home = document.getElementById('home');
  const pages = document.querySelectorAll('.subpage');

if (pageId === 'home') {
    pages.forEach(p => {
      p.classList.remove('active');
      p.style.display = 'none';
    });
    home.classList.remove('hidden-home');
  } else {
    const targetPage = document.getElementById(pageId);
    if (!targetPage) return;
    home.classList.add('hidden-home');
    targetPage.style.display = 'flex';
    requestAnimationFrame(() => targetPage.classList.add('active'));
    if (pageId === 'calculator') {
      requestAnimationFrame(() => window.calculateCalculator());
    }
  
  }
};

let calculatorDirection = 'long';
let calculatorSummary = '';

const calculatorTranslations = {
  ENG: {
    title: 'Calculator', params: 'Trade Parameters', auto: 'Auto direction',
    long: 'LONG (Buy)', short: 'SHORT (Sell)', deposit: 'Deposit (Balance)',
    entry: 'Entry Price', stop: 'Stop-Loss Price', leverage: 'Leverage',
    risk: 'Risk per Trade (% of Deposit)', rr: 'Loss / Profit Ratio (R:R)',
    fees: 'Binance Futures Fees', openFee: 'Entry', closeFee: 'Exit',
    position: 'Position Size (Order Value)', coins: 'Position size:',
    margin: 'Own Funds (Margin)', order: 'Share of Maximum Order',
    tp: 'Take-Profit', sl: 'Stop-Loss', tpPrice: 'Take-Profit Price',
    slPrice: 'Stop-Loss Price', tpNet: 'Net Profit', slNet: 'Total Loss',
    visual: 'Level Visualization and R:R', entryPoint: 'ENTRY POINT',
    copy: 'Copy Trade Parameters', home: 'TO HOME',
    longError: 'For a LONG position, the stop-loss must be below the entry price.',
    shortError: 'For a SHORT position, the stop-loss must be above the entry price.',
    equalError: 'Entry and stop-loss prices cannot be equal.',
    marginWarning: 'Required margin exceeds the deposit. Increase leverage or reduce trade risk.',
    copied: 'Trade parameters copied',
    helpTitle: 'How the calculator works',
    helpIntro: 'The calculator estimates position size, stop-loss and take-profit values while accounting for leverage and Binance Futures fees.',
    helpItems: [
      'Set the deposit, entry price, stop-loss price, leverage and risk percentage.',
      'The direction is selected manually or detected automatically from the entry and stop-loss prices.',
      'The position size is calculated from the accepted risk: deposit x risk / distance from entry to stop-loss.',
      'R:R determines the take-profit distance. For example, 1:3 means the target is three times farther than the stop-loss.',
      'Open and close fee percentages are included in the net profit and loss calculations.',
      'The result is an estimate. Check the exchange limits, maintenance margin and actual fee rates before placing an order.'
    ],
    helpClose: 'Got it',
    helpAria: 'Calculator explanation'
  },
  RUS: {
    title: 'Калькулятор', params: 'Параметры сделки', auto: 'Авто-направление',
    long: 'LONG (Покупка)', short: 'SHORT (Продажа)', deposit: 'Депозит (Баланс)',
    entry: 'Цена входа', stop: 'Цена стоп-лосса', leverage: 'Кредитное плечо',
    risk: 'Риск на сделку (% от депозита)', rr: 'Соотношение убыток / прибыль (R:R)',
    fees: 'Комиссии Binance Futures', openFee: 'Вход', closeFee: 'Выход',
    position: 'Объем позиции (Сумма сделки)', coins: 'Объем в монетах:',
    margin: 'Собственные средства (Маржа)', order: 'Доля от максимального ордера',
    tp: 'Тейк-Профит', sl: 'Стоп-Лосс', tpPrice: 'Цена тейк-профита',
    slPrice: 'Цена стоп-лосса', tpNet: 'Чистая прибыль', slNet: 'Итоговый убыток',
    visual: 'Визуализация уровней и R:R', entryPoint: 'ТОЧКА ВХОДА',
    copy: 'Скопировать параметры сделки', home: 'НА ГЛАВНУЮ',
    longError: 'Для позиции LONG цена стоп-лосса должна быть ниже цены входа.',
    shortError: 'Для позиции SHORT цена стоп-лосса должна быть выше цены входа.',
    equalError: 'Цена входа и цена стоп-лосса не могут быть одинаковыми.',
    marginWarning: 'Требуемая маржа превышает депозит. Увеличьте плечо или уменьшите риск.',
    copied: 'Параметры сделки скопированы',
    helpTitle: 'Как работает калькулятор',
    helpIntro: 'Калькулятор рассчитывает объем позиции, значения стоп-лосса и тейк-профита с учетом плеча и комиссий Binance Futures.',
    helpItems: [
      'Укажите депозит, цену входа, цену стоп-лосса, плечо и процент риска.',
      'Направление выбирается вручную или определяется автоматически по ценам входа и стоп-лосса.',
      'Объем позиции рассчитывается по принятому риску: депозит x риск / расстояние от входа до стоп-лосса.',
      'R:R задает дистанцию до тейк-профита. Например, 1:3 означает, что цель в три раза дальше, чем стоп-лосс.',
      'Проценты комиссий входа и выхода учитываются в расчете чистой прибыли и убытка.',
      'Результат является расчетным. Перед ордером проверьте лимиты биржи, поддерживающую маржу и фактические комиссии.'
    ],
    helpClose: 'Понятно',
    helpAria: 'Объяснение работы калькулятора'
  },
  UKR: {
    title: 'Калькулятор', params: 'Параметри угоди', auto: 'Авто-напрямок',
    long: 'LONG (Купівля)', short: 'SHORT (Продаж)', deposit: 'Депозит (Баланс)',
    entry: 'Ціна входу', stop: 'Ціна стоп-лосу', leverage: 'Кредитне плече',
    risk: 'Ризик на угоду (% від депозиту)', rr: 'Співвідношення збиток / прибуток (R:R)',
    fees: 'Комісії Binance Futures', openFee: 'Вхід', closeFee: 'Вихід',
    position: 'Обсяг позиції (Сума угоди)', coins: 'Обсяг у монетах:',
    margin: 'Власні кошти (Маржа)', order: 'Частка від максимального ордеру',
    tp: 'Тейк-Профіт', sl: 'Стоп-Лос', tpPrice: 'Ціна тейк-профіту',
    slPrice: 'Ціна стоп-лосу', tpNet: 'Чистий прибуток', slNet: 'Підсумковий збиток',
    visual: 'Візуалізація рівнів і R:R', entryPoint: 'ТОЧКА ВХОДУ',
    copy: 'Скопіювати параметри угоди', home: 'НА ГОЛОВНУ',
    longError: 'Для позиції LONG ціна стоп-лосу має бути нижчою за ціну входу.',
    shortError: 'Для позиції SHORT ціна стоп-лосу має бути вищою за ціну входу.',
    equalError: 'Ціна входу та ціна стоп-лосу не можуть бути однаковими.',
    marginWarning: 'Потрібна маржа перевищує депозит. Збільште плече або зменшіть ризик.',
    copied: 'Параметри угоди скопійовано',
    helpTitle: 'Як працює калькулятор',
    helpIntro: 'Калькулятор розраховує обсяг позиції, значення стоп-лосу та тейк-профіту з урахуванням плеча й комісій Binance Futures.',
    helpItems: [
      'Укажіть депозит, ціну входу, ціну стоп-лосу, плече та відсоток ризику.',
      'Напрямок вибирається вручну або визначається автоматично за цінами входу і стоп-лосу.',
      'Обсяг позиції розраховується за прийнятним ризиком: депозит x ризик / відстань від входу до стоп-лосу.',
      'R:R задає відстань до тейк-профіту. Наприклад, 1:3 означає, що ціль у три рази дальше, ніж стоп-лос.',
      'Відсотки комісій входу та виходу враховуються в розрахунку чистого прибутку та збитку.',
      'Результат є розрахунковим. Перед ордером перевірте ліміти біржі, підтримувальну маржу та фактичні комісії.'
    ],
    helpClose: 'Зрозуміло',
    helpAria: 'Пояснення роботи калькулятора'
  }
};

window.updateCalculatorLanguage = function (langCode) {
  const t = calculatorTranslations[langCode] || calculatorTranslations.RUS;
  const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  setText('calculator-title', t.title);
  setText('calculator-params-title', t.params);
  setText('calculator-auto-label', t.auto);
  setText('calculator-long-label', t.long);
  setText('calculator-short-label', t.short);
  setText('calculator-deposit-label', t.deposit);
  setText('calculator-entry-label', t.entry);
  setText('calculator-stop-label', t.stop);
  setText('calculator-leverage-label', t.leverage);
  setText('calculator-risk-label', t.risk);
  setText('calculator-rr-label', t.rr);
  setText('calculator-fees-label', t.fees);
  setText('calculator-openfee-label', t.openFee);
  setText('calculator-closefee-label', t.closeFee);
  setText('calculator-position-label', t.position);
  setText('calculator-coins-label', t.coins);
  setText('calculator-margin-label', t.margin);
  setText('calculator-order-label', t.order);
  setText('calculator-tp-title', t.tp);
  setText('calculator-sl-title', t.sl);
  setText('calculator-tp-price-label', t.tpPrice);
  setText('calculator-sl-price-label', t.slPrice);
  setText('calculator-tp-net-label', t.tpNet);
  setText('calculator-sl-net-label', t.slNet);
  setText('calculator-visual-label', t.visual);
  setText('calculator-entry-point-label', t.entryPoint);
  setText('calculatorCopy', t.copy);
  setText('calculator-back', t.home);
  setText('calculator-info-title', t.helpTitle);
  setText('calculator-info-close', t.helpClose);
  setText('calculator-info-close-top', '✕');
  const infoButton = document.getElementById('calculatorInfo');
  if (infoButton) infoButton.setAttribute('aria-label', t.helpAria);
  const closeTop = document.getElementById('calculator-info-close-top');
  if (closeTop) closeTop.setAttribute('aria-label', t.helpClose);
  const infoContent = document.getElementById('calculator-info-content');
  if (infoContent) {
    infoContent.innerHTML = `<p>${t.helpIntro}</p><ul>${t.helpItems.map(item => `<li>${item}</li>`).join('')}</ul>`;
  }
};

window.toggleCalculatorInfo = function (show) {
  const modal = document.getElementById('calculator-info-modal');
  if (!modal) return;
  modal.style.display = show ? 'flex' : 'none';
  modal.classList.toggle('active', show);
  modal.setAttribute('aria-hidden', show ? 'false' : 'true');
  if (show) {
    document.getElementById('calculator-info-close')?.focus();
  } else {
    document.getElementById('calculatorInfo')?.focus();
  }
};

window.setCalculatorDirection = function (direction) {
  calculatorDirection = direction;
  const longBtn = document.getElementById('calculatorLong');
  const shortBtn = document.getElementById('calculatorShort');
  longBtn.className = 'calculator-direction-btn' + (direction === 'long' ? ' active-long' : '');
  shortBtn.className = 'calculator-direction-btn' + (direction === 'short' ? ' active-short' : '');
  window.calculateCalculator();
};

window.onCalculatorPriceInput = function () {
  const entry = parseFloat(document.getElementById('calculatorEntry').value);
  const stop = parseFloat(document.getElementById('calculatorStop').value);
  const auto = document.getElementById('calculatorAutoDirection').checked;
  if (auto && entry > 0 && stop > 0 && stop !== entry) {
    window.setCalculatorDirection(stop < entry ? 'long' : 'short');
  } else {
    window.calculateCalculator();
  }
};

window.setCalculatorLeverage = function (value) {
  document.getElementById('calculatorLeverage').value = value;
  document.getElementById('calculatorLeverageSlider').value = Math.min(value, 100);
  window.calculateCalculator();
};

window.syncCalculatorLeverageSlider = function () {
  const value = document.getElementById('calculatorLeverageSlider').value;
  document.getElementById('calculatorLeverage').value = value;
  window.calculateCalculator();
};

window.syncCalculatorLeverageInput = function () {
  let value = parseInt(document.getElementById('calculatorLeverage').value, 10) || 1;
  value = Math.max(1, value);
  document.getElementById('calculatorLeverage').value = value;
  document.getElementById('calculatorLeverageSlider').value = Math.min(value, 100);
  window.calculateCalculator();
};

window.setCalculatorRisk = function (value) {
  document.getElementById('calculatorRisk').value = value;
  window.calculateCalculator();
};

window.setCalculatorRR = function (value) {
  document.getElementById('calculatorRR').value = value;
  window.calculateCalculator();
};

window.setCalculatorFees = function () {
  document.getElementById('calculatorFeeOpen').value = '0.02';
  document.getElementById('calculatorFeeClose').value = '0.05';
  window.calculateCalculator();
};

function formatCalculatorPrice(value) {
  if (!Number.isFinite(value)) return '0.00';
  if (value >= 1000) return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (value >= 1) return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  if (value >= 0.01) return value.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 });
  return value.toLocaleString('en-US', { minimumFractionDigits: 6, maximumFractionDigits: 8 });
}

function formatCalculatorUsdt(value) {
  if (!Number.isFinite(value)) return '0.00';
  return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatCalculatorCoins(value) {
  if (!Number.isFinite(value)) return '0';
  if (value >= 100) return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (value >= 1) return value.toLocaleString('en-US', { maximumFractionDigits: 4 });
  return value.toLocaleString('en-US', { maximumFractionDigits: 6 });
}

window.calculateCalculator = function () {
  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const t = calculatorTranslations[lang] || calculatorTranslations.RUS;
  const deposit = parseFloat(document.getElementById('calculatorDeposit').value) || 0;
  const entry = parseFloat(document.getElementById('calculatorEntry').value) || 0;
  const stop = parseFloat(document.getElementById('calculatorStop').value) || 0;
  const leverage = Math.max(1, parseFloat(document.getElementById('calculatorLeverage').value) || 1);
  const riskPercent = Math.max(0, parseFloat(document.getElementById('calculatorRisk').value) || 0);
  const rr = Math.max(0.1, parseFloat(document.getElementById('calculatorRR').value) || 1);
  const feeOpen = Math.max(0, parseFloat(document.getElementById('calculatorFeeOpen').value) || 0) / 100;
  const feeClose = Math.max(0, parseFloat(document.getElementById('calculatorFeeClose').value) || 0) / 100;

  const riskUsdt = deposit * riskPercent / 100;
  document.getElementById('calculatorRiskPreview').textContent = `= ${formatCalculatorUsdt(riskUsdt)} USDT`;
  document.getElementById('calculatorRRBadge').textContent = `1 : ${rr}`;

  const stopBadge = document.getElementById('calculatorStopBadge');
  const stopMove = entry > 0 ? ((stop - entry) / entry) * 100 : 0;
  stopBadge.textContent = `${stopMove >= 0 ? '+' : ''}${stopMove.toFixed(2)}%`;

  const badge = document.getElementById('calculatorDirectionBadge');
  badge.textContent = `${calculatorDirection.toUpperCase()} • ${leverage}x`;
  badge.style.color = calculatorDirection === 'long' ? 'var(--accent)' : '#ff6868';
  badge.style.borderColor = calculatorDirection === 'long' ? 'rgba(0,255,136,.25)' : 'rgba(255,77,77,.25)';
  badge.style.background = calculatorDirection === 'long' ? 'rgba(0,255,136,.10)' : 'rgba(255,77,77,.10)';

  const error = document.getElementById('calculatorPriceError');
  let valid = entry > 0 && stop > 0 && deposit > 0 && riskPercent > 0;
  if (entry > 0 && stop > 0) {
    if (entry === stop) {
      error.textContent = t.equalError;
      error.hidden = false;
      valid = false;
    } else if (calculatorDirection === 'long' && stop > entry) {
      error.textContent = t.longError;
      error.hidden = false;
      valid = false;
    } else if (calculatorDirection === 'short' && stop < entry) {
      error.textContent = t.shortError;
      error.hidden = false;
      valid = false;
    } else {
      error.hidden = true;
    }
  } else {
    error.hidden = true;
  }

  if (!valid) {
    document.getElementById('calculatorPositionUsdt').textContent = '0.00';
    document.getElementById('calculatorPositionCoins').textContent = '0';
    document.getElementById('calculatorMarginUsdt').textContent = '0.00 USDT';
    document.getElementById('calculatorOrderPercent').textContent = '0.0%';
    document.getElementById('calculatorOrderFill').style.width = '0%';
    document.getElementById('calculatorTpPrice').textContent = '0.00';
    document.getElementById('calculatorTpNet').textContent = '0.00 USDT';
    document.getElementById('calculatorSlPrice').textContent = '0.00';
    document.getElementById('calculatorSlNet').textContent = '0.00 USDT';
    calculatorSummary = '';
    return;
  }

  const priceDiff = Math.abs(entry - stop);
  const lossPerCoin = priceDiff + entry * feeOpen + stop * feeClose;
  const coins = riskUsdt / lossPerCoin;
  const positionUsdt = coins * entry;
  const margin = positionUsdt / leverage;
  const maxOrder = deposit * leverage;
  const orderPercent = maxOrder > 0 ? positionUsdt / maxOrder * 100 : 0;
  const tpDistance = priceDiff * rr;
  const tp = calculatorDirection === 'long' ? entry + tpDistance : Math.max(0, entry - tpDistance);
  const tpMove = tpDistance / entry * 100;
  const slMove = priceDiff / entry * 100;
  const tpGross = coins * tpDistance;
  const tpFee = coins * (entry * feeOpen + tp * feeClose);
  const tpNet = tpGross - tpFee;
  const slGross = coins * priceDiff;
  const slFee = coins * (entry * feeOpen + stop * feeClose);
  const slNet = slGross + slFee;
  const realRR = slNet > 0 ? tpNet / slNet : 0;

  document.getElementById('calculatorPositionUsdt').textContent = formatCalculatorUsdt(positionUsdt);
  document.getElementById('calculatorPositionCoins').textContent = formatCalculatorCoins(coins);
  document.getElementById('calculatorMarginUsdt').textContent = `${formatCalculatorUsdt(margin)} USDT`;
  document.getElementById('calculatorOrderPercent').textContent = `${orderPercent.toFixed(1)}%`;
  document.getElementById('calculatorOrderFill').style.width = `${Math.min(orderPercent, 100)}%`;

  document.getElementById('calculatorTpPrice').innerHTML = `${formatCalculatorPrice(tp)} <em>USDT</em>`;
  document.getElementById('calculatorTpMove').textContent = `${calculatorDirection === 'long' ? '+' : '-'}${tpMove.toFixed(2)}%`;
  document.getElementById('calculatorTpNet').textContent = `+${formatCalculatorUsdt(tpNet)} USDT`;
  document.getElementById('calculatorSlPrice').innerHTML = `${formatCalculatorPrice(stop)} <em>USDT</em>`;
  document.getElementById('calculatorSlMove').textContent = `${calculatorDirection === 'long' ? '-' : '+'}${slMove.toFixed(2)}%`;
  document.getElementById('calculatorSlNet').textContent = `-${formatCalculatorUsdt(slNet)} USDT`;
  document.getElementById('calculatorRealRR').textContent = `1 : ${realRR.toFixed(2)}`;

  const warning = document.getElementById('calculatorMarginWarning');
  if (margin > deposit) {
    warning.textContent = t.marginWarning;
    warning.hidden = false;
  } else {
    warning.hidden = true;
  }

  const riskShare = 100 / (1 + rr);
  const rewardShare = 100 - riskShare;
  const visual = document.getElementById('calculatorVisualBar');
  if (calculatorDirection === 'long') {
    visual.innerHTML = `<span class="calculator-visual-risk" style="width:${Math.max(15, riskShare)}%">1R</span><span class="calculator-visual-reward" style="width:${Math.max(15, rewardShare)}%">${rr}R</span>`;
    document.getElementById('calculatorScaleLeft').innerHTML = `<small>STOP-LOSS</small><b>${formatCalculatorPrice(stop)}</b>`;
    document.getElementById('calculatorScaleRight').innerHTML = `<small>TAKE-PROFIT</small><b>${formatCalculatorPrice(tp)}</b>`;
  } else {
    visual.innerHTML = `<span class="calculator-visual-reward" style="width:${Math.max(15, rewardShare)}%">${rr}R</span><span class="calculator-visual-risk" style="width:${Math.max(15, riskShare)}%">1R</span>`;
    document.getElementById('calculatorScaleLeft').innerHTML = `<small>TAKE-PROFIT</small><b>${formatCalculatorPrice(tp)}</b>`;
    document.getElementById('calculatorScaleRight').innerHTML = `<small>STOP-LOSS</small><b>${formatCalculatorPrice(stop)}</b>`;
  }
  document.getElementById('calculatorScaleEntry').textContent = formatCalculatorPrice(entry);

  calculatorSummary = [
    `Cryptostatix — ${t.title}`,
    `${calculatorDirection.toUpperCase()} • ${leverage}x`,
    `${t.entry}: ${formatCalculatorPrice(entry)} USDT`,
    `${t.stop}: ${formatCalculatorPrice(stop)} USDT (-${formatCalculatorUsdt(slNet)} USDT)`,
    `${t.tp}: ${formatCalculatorPrice(tp)} USDT (+${formatCalculatorUsdt(tpNet)} USDT)`,
    `${t.position}: ${formatCalculatorUsdt(positionUsdt)} USDT (${formatCalculatorCoins(coins)} coins)`,
    `${t.margin}: ${formatCalculatorUsdt(margin)} USDT`,
    `R:R 1:${rr} • ${t.risk}: ${riskPercent}%`
  ].join('\n');
};

window.copyCalculatorSummary = function () {
  if (!calculatorSummary) return;
  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const t = calculatorTranslations[lang] || calculatorTranslations.RUS;
  navigator.clipboard?.writeText(calculatorSummary).catch(() => {});
  const button = document.getElementById('calculatorCopy');
  const original = button.textContent;
  button.textContent = t.copied;
  setTimeout(() => { button.textContent = original; }, 1800);
};

document.addEventListener('DOMContentLoaded', () => {
  window.updateCalculatorLanguage(localStorage.getItem('selectedLanguage') || 'ENG');
  window.calculateCalculator();
});

window.renderRulesSectionsGrid = function () {
  const container = document.getElementById('cheatsheet-cards-container');
  if (!container) return;

  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const sections = {
    ENG: ['Terminology', 'Indicators', 'Market mechanics'],
    RUS: ['Терминология', 'Индикаторы', 'Механика рынка'],
    UKR: ['Термінологія', 'Індикатори', 'Механіка ринку']
  };
  const labels = sections[lang] || sections.ENG;
  const colors = ['magenta', 'yellow', 'green'];

  container.className = 'cheatsheet-scroll rules-sections-grid';
  container.innerHTML = labels.map((label, index) => `
    <button class="rules-section-tile rules-section-tile--${colors[index]}" type="button" data-section="${index}" aria-label="${label}">
      <span>${label}</span>
    </button>
  `).join('');

  container.querySelectorAll('.rules-section-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      window.openRulesSectionDetail(Number(tile.dataset.section));
    });
  });
};

window.openTerminologyNumberDetail = function (number) {
  const detailTitle = document.getElementById('detail-title');
  const detailBody = document.getElementById('detail-body');
  const detailPage = document.getElementById('detail-page');
  const cheatsheet = document.getElementById('cheatsheet');
  const topic = terminologyTopics[number - 1];
  if (!topic) return;
  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const title = topic.title[lang] || topic.title.ENG;

  if (detailTitle) detailTitle.textContent = title;
  if (detailBody) detailBody.innerHTML = buildCheatSheetDetail(topic, lang);
  detailPage.classList.remove('detail-subpage--analytics', 'detail-subpage--screeners');
  detailPage.classList.add('detail-subpage--trading-magenta');
  cheatsheet?.classList.remove('active');
  detailPage.style.display = 'flex';
  requestAnimationFrame(() => detailPage.classList.add('active'));

  window.currentDetailSection = 'cheatsheet';
  window.currentDetailIndex = 0;
  window.detailOrigin = null;
  window.cheatDetailOpenedFrom = null;
  window.cheatDetailReturnIndex = null;
  window.rulesTerminologyDetailOpen = true;
  window.rulesIndicatorsDetailOpen = false;
  window.rulesMechanicsDetailOpen = false;
  window.rulesSectionDetailOpen = false;
  window.rulesSectionDetailIndex = null;
};

window.openRulesSectionDetail = function (sectionIndex) {
  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const sections = {
    ENG: ['Terminology', 'Indicators', 'Market mechanics'],
    RUS: ['Терминология', 'Индикаторы', 'Механика рынка'],
    UKR: ['Термінологія', 'Індикатори', 'Механіка ринку']
  };
  const labels = sections[lang] || sections.ENG;
  if (!labels[sectionIndex]) return;

  const detailTitle = document.getElementById('detail-title');
  const detailBody = document.getElementById('detail-body');
  const detailBack = document.getElementById('detail-back-btn');
  const detailPage = document.getElementById('detail-page');
  const cheatsheet = document.getElementById('cheatsheet');
  const placeholders = {
    ENG: 'Section content coming soon.',
    RUS: 'Содержимое раздела появится позже.',
    UKR: 'Матеріали розділу з’являться незабаром.'
  };

  if (detailTitle) detailTitle.textContent = labels[sectionIndex];
  if (detailBack) detailBack.textContent = lang === 'ENG' ? '← BACK' : '← НАЗАД';
  if (detailBody) {
    if (sectionIndex === 0) {
      const topics = terminologyTopics.map((topic, index) => {
        const number = String(index + 1).padStart(2, '0');
        const title = topic.title[lang] || topic.title.ENG;
        return `
          <button class="cheat-sheet-tile" type="button" data-topic-index="${index}" aria-label="${title}">
            <span class="cheat-sheet-number">${number}</span>
            <span class="cheat-sheet-name">${title}</span>
          </button>
        `;
      }).join('');
      detailBody.innerHTML = `
        <div class="trading-style-detail-card rules-terminology-detail-card" aria-label="${labels[sectionIndex]}">
          <div class="cheatsheet-scroll rules-terminology-grid">${topics}</div>
        </div>`;
      detailBody.querySelectorAll('[data-topic-index]').forEach((tile) => {
        tile.addEventListener('click', () => {
          window.rulesTerminologyDetailOpen = true;
          window.rulesSectionDetailOpen = false;
          const topicIndex = Number(tile.dataset.topicIndex);
          window.openTerminologyNumberDetail(topicIndex + 1);
        });
      });
    } else if (sectionIndex === 1) {
      const indicatorColumnTitles = {
        ENG: [
          'Trend and dynamic guides',
          'Oscillators and volatility',
          'Volume and derivatives metrics'
        ],
        RUS: [
          'Трендовые и динамические ориентиры',
          'Осцилляторы и волатильность',
          'Объёмы и метрики деривативов'
        ],
        UKR: [
          'Трендові та динамічні орієнтири',
          'Осцилятори та волатильність',
          'Обсяги та метрики деривативів'
        ]
      };
      const columnTitles = indicatorColumnTitles[lang] || indicatorColumnTitles.ENG;
      const columns = [0, 1, 2].map((columnIndex) => {
        const columnTopics = cheatSheetTopics.slice(columnIndex * 5, columnIndex * 5 + 5);
        const topics = columnTopics.map((topic, localIndex) => {
          const topicIndex = columnIndex * 5 + localIndex;
          const title = topic.title[lang] || topic.title.ENG;
          return `
            <button class="rules-indicator-tile" type="button" data-topic-index="${topicIndex}" aria-label="${title}">
              <span class="rules-indicator-number">${String(topicIndex + 1).padStart(2, '0')}</span>
              <span class="rules-indicator-name">${title}</span>
            </button>
          `;
        }).join('');
        return `
          <div class="rules-indicator-group">
            <h3 class="rules-indicator-column-title">${columnTitles[columnIndex]}</h3>
            <div class="rules-indicator-column">${topics}</div>
          </div>
        `;
      }).join('');
      detailBody.innerHTML = `
        <div class="trading-style-detail-card rules-indicators-detail-card" aria-label="${labels[sectionIndex]}">
          <div class="rules-indicators-grid">${columns}</div>
        </div>`;
      detailBody.querySelectorAll('[data-topic-index]').forEach((tile) => {
        tile.addEventListener('click', () => {
          window.rulesIndicatorsDetailOpen = true;
          window.rulesTerminologyDetailOpen = false;
          window.rulesSectionDetailOpen = true;
          window.rulesSectionDetailIndex = 1;
          window.openCheatDetail(Number(tile.dataset.topicIndex));
        });
      });
    } else {
      const topics = marketMechanicsTopics.map((topic, index) => {
        const title = topic.title[lang] || topic.title.ENG;
        return `
          <button class="rules-mechanics-tile" type="button" data-mechanics-index="${index}" aria-label="${title}">
            <span class="rules-indicator-number">${String(index + 1).padStart(2, '0')}</span>
            <span class="rules-indicator-name">${title}</span>
          </button>
        `;
      }).join('');
      detailBody.innerHTML = `
        <div class="trading-style-detail-card rules-mechanics-detail-card" aria-label="${labels[sectionIndex]}">
          <div class="rules-mechanics-grid">${topics}</div>
        </div>`;
      detailBody.querySelectorAll('[data-mechanics-index]').forEach((tile) => {
        tile.addEventListener('click', () => {
          window.rulesMechanicsDetailOpen = true;
          window.rulesMechanicsDetailIndex = Number(tile.dataset.mechanicsIndex);
          window.rulesTerminologyDetailOpen = false;
          window.rulesIndicatorsDetailOpen = false;
          window.openMarketMechanicDetail(window.rulesMechanicsDetailIndex);
        });
      });
    }
  }

  detailPage?.classList.remove(
    'detail-subpage--analytics',
    'detail-subpage--screeners',
    'detail-subpage--trading-magenta',
    'detail-subpage--trading-yellow',
    'detail-subpage--trading-blue',
    'detail-subpage--trading-green'
  );
  detailPage?.classList.add(sectionIndex === 0
    ? 'detail-subpage--trading-magenta'
    : sectionIndex === 1
      ? 'detail-subpage--trading-yellow'
      : 'detail-subpage--trading-green');
  cheatsheet?.classList.remove('active');
  if (detailPage) {
    detailPage.style.display = 'flex';
    requestAnimationFrame(() => detailPage.classList.add('active'));
  }

  window.currentDetailSection = 'cheatsheet';
  window.detailOrigin = 'rules';
  window.rulesSectionDetailOpen = true;
  window.rulesSectionDetailIndex = sectionIndex;
  window.rulesTerminologyDetailOpen = false;
  window.cheatDetailOpenedFrom = null;
};

window.openMarketMechanicDetail = function (index) {
  const topic = marketMechanicsTopics[index];
  if (!topic) return;

  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const detailTitle = document.getElementById('detail-title');
  const detailBody = document.getElementById('detail-body');
  const detailPage = document.getElementById('detail-page');
  const title = topic.title[lang] || topic.title.ENG;

  if (detailTitle) detailTitle.textContent = title;
  if (detailBody) detailBody.innerHTML = buildCheatSheetDetail(topic, lang, index > 4);
  detailPage?.classList.remove('detail-subpage--analytics', 'detail-subpage--screeners');
  detailPage?.classList.add('detail-subpage--trading-green');
  document.getElementById('cheatsheet')?.classList.remove('active');
  if (detailPage) {
    detailPage.style.display = 'flex';
    requestAnimationFrame(() => detailPage.classList.add('active'));
  }

  window.currentDetailSection = 'market-mechanics';
  window.currentDetailIndex = index + 1;
  window.detailOrigin = 'market-mechanics';
  window.cheatDetailOpenedFrom = 'market-mechanics';
  window.rulesMechanicsDetailOpen = true;
  window.rulesMechanicsDetailIndex = index;
};

window.renderCheatSheetGrid = function () {
  const container = document.getElementById('cheatsheet-cards-container');
  if (!container) return;

  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  container.innerHTML = terminologyTopics.map((topic, index) => {
    const title = topic.title[lang] || topic.title.ENG;
    return `
      <button class="cheat-sheet-tile" type="button" data-index="${index}" aria-label="${title}">
        <span class="cheat-sheet-number">${String(index + 1).padStart(2, '0')}</span>
        <span class="cheat-sheet-name">${title}</span>
      </button>
    `;
  }).join('');

  container.querySelectorAll('.cheat-sheet-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      const index = Number(tile.dataset.index);
      window.openCheatDetail(index);
    });
  });
};

window.renderTradingStylesGrid = function () {
  const container = document.getElementById('cheatsheet-cards-container');
  if (!container) return;

  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const styles = {
    ENG: ['Scalping / Pip Trading', 'Intraday Trading', 'Swing Trading', 'Position Trading', 'Long-Term / Investing', 'News / Event Trading', 'Arbitrage / Delta-Neutral', 'Algorithmic Trading / Grid Bots'],
    RUS: ['Скальпинг и пипсовка', 'Интрадей', 'Свинг-трейдинг', 'Позиционный трейдинг', 'Долгосрок / Инвестирование', 'Новостной / Событийный трейдинг', 'Арбитраж и дельта-нейтральный стиль', 'Алготрейдинг и сеточные боты'],
    UKR: ['Скальпінг і піпсування', 'Інтрадей', 'Свінг-трейдинг', 'Позиційна торгівля', 'Довгострок / Інвестування', 'Новинна / подієва торгівля', 'Арбітраж і дельта-нейтральний стиль', 'Алготрейдинг і сіткові боти']
  };
  const labels = styles[lang] || styles.ENG;
  const modifiers = [
    'cheatsheet-category--magenta',
    'cheatsheet-category--yellow',
    'cheatsheet-category--blue',
    'cheatsheet-category--green',
    'cheatsheet-category--green',
    'cheatsheet-category--blue',
    'cheatsheet-category--magenta',
    'cheatsheet-category--yellow'
  ];

  container.classList.add('trading-styles-grid');
  container.innerHTML = labels.map((label, index) => `
    <button class="trading-style-tile ${modifiers[index]}" type="button" data-style="${index}" aria-label="${label}">
      <span>${label}</span>
    </button>
  `).join('');
  container.querySelectorAll('.trading-style-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      window.openTradingStyleDetail(Number(tile.dataset.style));
    });
  });
};

window.openTradingStyleDetail = function (styleIndex) {
  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const styles = {
    ENG: ['Scalping / Pip Trading', 'Intraday Trading', 'Swing Trading', 'Position Trading', 'Long-Term / Investing', 'News / Event Trading', 'Arbitrage / Delta-Neutral', 'Algorithmic Trading / Grid Bots'],
    RUS: ['Скальпинг и пипсовка', 'Интрадей', 'Свинг-трейдинг', 'Позиционный трейдинг', 'Долгосрок / Инвестирование', 'Новостной / Событийный трейдинг', 'Арбитраж и дельта-нейтральный стиль', 'Алготрейдинг и сеточные боты'],
    UKR: ['Скальпінг і піпсування', 'Інтрадей', 'Свінг-трейдинг', 'Позиційна торгівля', 'Довгострок / Інвестування', 'Новинна / подієва торгівля', 'Арбітраж і дельта-нейтральний стиль', 'Алготрейдинг і сіткові боти']
  };
  const colors = ['magenta', 'yellow', 'blue', 'green', 'green', 'blue', 'magenta', 'yellow'];
  const labels = styles[lang] || styles.ENG;
  if (!labels[styleIndex]) return;

  const detailPage = document.getElementById('detail-page');
  const detailTitle = document.getElementById('detail-title');
  const detailBody = document.getElementById('detail-body');
  const cheatsheet = document.getElementById('cheatsheet');

  if (detailTitle) detailTitle.textContent = labels[styleIndex];
  if (detailBody) {
    const scalpingContent = {
      RUS: {
        horizon: 'Удержание сделки',
        horizonText: 'От нескольких секунд в пипсовке до 15–30 минут в классическом скальпинге.',
        chart: 'Основной и вспомогательные графики',
        chartText: '1s–1m для пипсовки или 1m–3m для скальпинга. Для контекста: 15m / 1h — сильные уровни и локальный импульс.',
        tools: 'Инструменты',
        toolsText: 'Стакан заявок и лента принтов, кластерный объём / дельта, VWAP и быстрые EMA 9/21. Долгие запаздывающие индикаторы не подходят.',
        format: 'Формат',
        formatText: 'Фьючерсы с рабочим плечом 3x–10x при жёстком риске. Новичкам — не выше 2x–3x. Требуется 2–4 часа непрерывной концентрации.',
        essence: 'Суть',
        essenceText: '0.1–0.8% прибыли на частых коротких сделках на импульсах, отскоках от плотностей в стакане и снятии ближней ликвидности.',
        pros: 'Плюсы',
        prosText: 'Много точек входа каждый день • нет переноса позиций через ночь • быстрая обратная связь по ошибкам',
        cons: 'Минусы',
        consText: 'Высокая утомляемость и стресс • комиссии и спред режут профит • малейшее проскальзывание ломает математику сделки',
        psychology: 'Кому подходит',
        psychologyText: 'Быстрая реакция, стрессоустойчивость и умение сразу «обнулять» эмоции после закрытой сделки.',
        critical: 'Критично',
        criticalText: 'Дневной лимит убытков • низкие комиссии и мейкер-ордера • стабильный интернет • заранее выставленный стоп-лосс',
        pitfalls: 'Подводные камни',
        pitfallsText: 'Отыгрыш после стопа • комиссионная ловушка • овертрейдинг в безоблачном рынке • проскальзывание на импульсе',
        strategies: 'Типовые стратегии',
        strategiesText: 'Пробой импульса • От уровней и снятия ликвидности'
      },
      ENG: {
        horizon: 'Trade duration',
        horizonText: 'From a few seconds in pip trading to 15–30 minutes in classic scalping.',
        chart: 'Primary and supporting charts',
        chartText: '1s–1m for pip trading or 1m–3m for scalping. Use 15m / 1h for strong levels and local momentum context.',
        tools: 'Tools',
        toolsText: 'Order book and trade tape, cluster / vertical volume, delta, VWAP and fast EMA 9/21. Avoid slow lagging indicators.',
        format: 'Format',
        formatText: 'Futures with 3x–10x working leverage under strict risk control. Beginners should stay at 2x–3x. Requires 2–4 hours of continuous focus.',
        essence: 'Core idea',
        essenceText: 'Extract 0.1–0.8% from frequent short trades based on local impulses, order-book density rebounds and nearby liquidity sweeps.',
        pros: 'Pros',
        prosText: 'Many entries each day • no overnight positions • fast feedback on mistakes',
        cons: 'Cons',
        consText: 'High fatigue and stress • fees and spreads reduce profit • even small slippage can break trade math',
        psychology: 'Best fit',
        psychologyText: 'Fast reactions, stress tolerance and the ability to reset emotions immediately after a trade.',
        critical: 'Critical',
        criticalText: 'Daily loss limit • low fees and maker orders • stable internet • stop-loss placed before entry',
        pitfalls: 'Pitfalls',
        pitfallsText: 'Revenge trading after a stop • fee traps • overtrading in a dead market • impulse slippage',
        strategies: 'Typical strategies',
        strategiesText: 'Momentum breakout • Trading from levels and liquidity sweeps'
      },
      UKR: {
        horizon: 'Утримання угоди',
        horizonText: 'Від кількох секунд у піпсуванні до 15–30 хвилин у класичному скальпінгу.',
        chart: 'Основний та допоміжні графіки',
        chartText: '1s–1m для піпсування або 1m–3m для скальпінгу. Контекст: 15m / 1h — сильні рівні та локальний імпульс.',
        tools: 'Інструменти',
        toolsText: 'Стакан заявок і стрічка угод, кластерний обʼєм / дельта, VWAP і швидкі EMA 9/21. Повільні індикатори не потрібні.',
        format: 'Формат',
        formatText: 'Фʼючерси з робочим плечем 3x–10x за жорсткого контролю ризику. Новачкам — не вище 2x–3x. Потрібні 2–4 години концентрації.',
        essence: 'Суть',
        essenceText: 'Отримання 0.1–0.8% із частих коротких угод на імпульсах, відскоках від щільностей у стакані та знятті ближньої ліквідності.',
        pros: 'Плюси',
        prosText: 'Багато точок входу щодня • без перенесення позицій через ніч • швидкий зворотний звʼязок щодо помилок',
        cons: 'Мінуси',
        consText: 'Висока стомлюваність і стрес • комісії та спред зменшують прибуток • найменше ковзання руйнує математику угоди',
        psychology: 'Кому підходить',
        psychologyText: 'Швидка реакція, стресостійкість і вміння одразу «обнулювати» емоції після закритої угоди.',
        critical: 'Критично',
        criticalText: 'Денний ліміт збитків • низькі комісії й мейкер-ордера • стабільний інтернет • заздалегідь виставлений стоп-лосс',
        pitfalls: 'Підводні камені',
        pitfallsText: 'Відпрацювання після стопа • комісійна пастка • овертрейдинг на мертвому ринку • ковзання на імпульсі',
        strategies: 'Типові стратегії',
        strategiesText: 'Пробій імпульсу • Торгівля від рівнів і зняття ліквідності'
      }
    };

    if (styleIndex >= 0 && styleIndex <= 7) {
      const notes = styleIndex === 0
        ? scalpingNotes
        : styleIndex === 1
          ? intradayNotes
          : styleIndex === 2
            ? swingNotes
            : styleIndex === 3
              ? positionNotes
              : styleIndex === 4
                ? investmentNotes
                : styleIndex === 5
                  ? newsNotes
                  : styleIndex === 6
                    ? arbitrageNotes
                    : algoNotes;
      const t = notes[lang] || notes.ENG;
      detailBody.innerHTML = `
        <div class="trading-style-detail-card trading-style-detail-card--scalping" aria-label="${labels[styleIndex]}">
          <div class="trading-detail-scroll">
            <article class="trading-detail-notes">
              <h3>${t.heading}</h3>
              ${t.items.map((item) => `<p>${item}</p>`).join('')}
            </article>
          </div>
        </div>`;
    } else {
      detailBody.innerHTML = '<div class="trading-style-detail-card" aria-label="' + labels[styleIndex] + '"></div>';
    }
  }

  detailPage?.classList.remove(
    'detail-subpage--analytics',
    'detail-subpage--screeners',
    'detail-subpage--trading-magenta',
    'detail-subpage--trading-yellow',
    'detail-subpage--trading-blue',
    'detail-subpage--trading-green'
  );
  detailPage?.classList.add(`detail-subpage--trading-${colors[styleIndex]}`);

  cheatsheet?.classList.remove('active');
  if (detailPage) {
    detailPage.style.display = 'flex';
    requestAnimationFrame(() => detailPage.classList.add('active'));
  }

  window.currentDetailSection = 'cheatsheet';
  window.detailOrigin = 'tradingStyles';
  window.tradingStyleDetailOpen = true;
  window.tradingStyleDetailIndex = styleIndex;
  window.cheatDetailOpenedFrom = null;
};

const levelsLiquidityStrategyNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Подходящие стили:</span> универсальная модель — работает от скальпинга (<code>1m–5m</code>) и интрадея (<code>15m–1h</code>) до свинга (<code>4h–1D</code>).',
      '<span class="trading-detail-subheading">Основной график:</span> рабочий таймфрейм вашего стиля (<code>5m–15m</code> для интрадея, <code>1h–4h</code> для свинга) — поиск точки входа после реакции на уровень и постановка короткого стоп-лосса.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> старший таймфрейм (<code>4h</code> / <code>1D</code> / <code>1W</code>) — разметка ключевых зон поддержки/сопротивления, неснятых максимумов/минимумов (пулов ликвидности) и направление старшего тренда.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> горизонтальные уровни и зоны спроса/предложения, пулы стоп-ликвидности (<code>Equal Highs / Equal Lows</code>), профиль объёма (<code>Volume Profile</code>), свечные паттерны реакции (поглощение, пин-бар, слом структуры на младшем ТФ) и <code>RSI</code> для поиска дивергенций на уровне.',
      '<span class="trading-detail-subheading">Формат и занятость:</span> спот или фьючерсы (плечо подбирается под ширину стопа и стиль — обычно <code>1x–5x</code>); не требует непрерывного сидения у экрана — уровни размечаются заранее, на них ставятся <strong>ценовые алерты</strong>, а вход выполняется при подходе цены к зоне и появлении подтверждения.',
      '<span class="trading-detail-subheading">Суть:</span> цена движется от одного скопления ордеров к другому. На сильных уровнях стоят крупные лимитные заявки на покупку/продажу, а сразу за уровнями — стоп-лоссы других трейдеров. Стратегия строится на двух сценариях:',
      '<span class="trading-detail-subheading">1. Отбой:</span> цена упирается в сильную зону спроса/предложения и разворачивается в обратную сторону.',
      '<span class="trading-detail-subheading">2. Снятие ликвидности (ложный прокол):</span> цена резко прокалывает уровень, забирает чужие стопы («топливо» для движения), быстро возвращается обратно и идёт в нужную нам сторону.',
      '<span class="trading-detail-subheading">Порядок действий:</span>',
      '1. Отметить на старшем и рабочем графиках ключевые уровни/зоны, где цена уже делала сильные развороты, и пулы ликвидности за экстремумами.',
      '2. Поставить алерт на подход к зоне и не входить «посреди воздуха» между уровнями.',
      '3. Дождаться реакции цены (отбой или ложный прокол с возвратом и подтверждением на младшем ТФ).',
      '4. Открыть сделку с расчётным объёмом, поставить стоп за уровень/экстремум и определить цель у следующей противоположной зоны.',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> понятная логика («где стоят чужие стопы и лимитные заявки»), короткий и технически обоснованный стоп-лосс за уровнем, высокое соотношение риск/прибыль (<code>1:3</code> и выше).',
      '<span class="trading-detail-subheading">Минусы:</span> сильный уровень на импульсном рынке может быть пробит без отката; без подтверждения легко попасть на «сбор стопов», если войти лимиткой вслепую.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> терпеливым и наблюдательным трейдерам, которые умеют ждать, пока цена сама придёт в заранее отмеченную зону, и не бросаются в рынок в середине пустого пространства между уровнями.',
      '<span class="trading-detail-subheading">Критично:</span>',
      'Дожидаться <strong>реакции цены</strong> (подтверждения на младшем ТФ), а не входить вслепую только потому, что цена коснулась линии.',
      'Оценивать контекст старшего таймфрейма: на сильном бычьем тренде уровни сопротивления чаще пробиваются, чем дают глубокий разворот.',
      'Ставить стоп за реальный экстремум/границу зоны с небольшим запасом на рыночный шум.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">«Замыленный» график из десятков линий</span> — когда нарисовано по уровню каждые 0.5%, и любая свеча якобы «от чего-то отбилась».',
      '<span class="trading-detail-subheading">Вход на 4-м или 5-м ретесте уровня</span> — чем чаще цена бьёт в уровень без сильного отскока, тем выше вероятность его скорого пробоя, а не очередного отбоя.',
      '<span class="trading-detail-subheading">Игнорирование пула ликвидности прямо за уровнем</span> — если за уровнем ровные полки (<code>Equal Highs/Lows</code>), цена с высокой вероятностью сначала «сбреет» стопы за ними и только потом развернётся.',
      '<span class="trading-detail-subheading">Попытка ловить разворот против параболического импульса</span> — на сильной новости или шорт-сквизе цена прошивает уровни один за другим без остановки.',
      '<span class="trading-detail-subheading">Связанные стили:</span> <em>Скальпинг и пипсовка</em>, <em>Интрадей</em>, <em>Свинг-трейдинг</em>, <em>Позиционный трейдинг</em>.'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Suitable styles:</span> a versatile approach that works from scalping (<code>1m–5m</code>) and intraday trading (<code>15m–1h</code>) to swing trading (<code>4h–1D</code>).',
      '<span class="trading-detail-subheading">Primary chart:</span> the working timeframe for your style (<code>5m–15m</code> for intraday, <code>1h–4h</code> for swing trading) — find an entry after the price reacts to a level and place a tight stop-loss.',
      '<span class="trading-detail-subheading">Supporting charts:</span> a higher timeframe (<code>4h</code> / <code>1D</code> / <code>1W</code>) — mark key support/resistance zones, unswept highs/lows (liquidity pools), and the direction of the higher-timeframe trend.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> horizontal levels and supply/demand zones, stop-liquidity pools (<code>Equal Highs / Equal Lows</code>), Volume Profile, reaction candlestick patterns (engulfing, pin bar, lower-timeframe structure break), and <code>RSI</code> to look for divergences at a level.',
      '<span class="trading-detail-subheading">Format and workload:</span> spot or futures (leverage is chosen according to stop width and style — usually <code>1x–5x</code>); no need to sit in front of the screen continuously — mark levels in advance, set <strong>price alerts</strong> for them, and enter when price reaches the zone and confirmation appears.',
      '<span class="trading-detail-subheading">Core idea:</span> price moves from one cluster of orders to another. Large limit buy/sell orders sit at strong levels, while other traders’ stop-losses sit just beyond them. The strategy is built around two scenarios:',
      '<span class="trading-detail-subheading">1. Rebound:</span> price reaches a strong supply/demand zone and reverses in the opposite direction.',
      '<span class="trading-detail-subheading">2. Liquidity sweep (false breakout):</span> price sharply pierces a level, takes out other traders’ stops (the “fuel” for the move), quickly returns, and then moves in the direction we want.',
      '<span class="trading-detail-subheading">Steps:</span>',
      '1. Mark key levels/zones where price has already made strong reversals on the higher and working timeframes, and mark liquidity pools beyond extremes.',
      '2. Set an alert as price approaches a zone; do not enter “in the middle of nowhere” between levels.',
      '3. Wait for a price reaction (a rebound or a false breakout followed by a return and lower-timeframe confirmation).',
      '4. Open a position with a calculated size, place the stop beyond the level/extreme, and set a target at the next opposing zone.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> clear logic (“where other traders’ stops and limit orders sit”), a tight, technically justified stop-loss beyond the level, and a high risk/reward ratio (<code>1:3</code> or better).',
      '<span class="trading-detail-subheading">Cons:</span> a strong level can break without a pullback in an impulsive market; without confirmation, it is easy to get caught in a “stop hunt” when entering blindly with a limit order.',
      '<span class="trading-detail-subheading">Best suited psychologically to:</span> patient and observant traders who can wait for price to reach a pre-marked zone instead of rushing into the market in the empty space between levels.',
      '<span class="trading-detail-subheading">Critical:</span>',
      'Wait for a <strong>price reaction</strong> (lower-timeframe confirmation) instead of entering blindly just because price touched a line.',
      'Assess the higher-timeframe context: in a strong bull trend, resistance levels are more likely to break than to trigger a deep reversal.',
      'Place the stop beyond a real extreme/zone boundary, with a small buffer for market noise.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">A “cluttered” chart covered in dozens of lines</span> — drawing a level every 0.5% and claiming every candle “bounced off something”.',
      '<span class="trading-detail-subheading">Entering on the 4th or 5th retest of a level</span> — the more often price hits a level without a strong bounce, the more likely it is to break soon rather than bounce again.',
      '<span class="trading-detail-subheading">Ignoring a liquidity pool just beyond the level</span> — if there are clear shelves (<code>Equal Highs/Lows</code>) beyond a level, price is highly likely to “shave off” the stops there before reversing.',
      '<span class="trading-detail-subheading">Trying to catch a reversal against a parabolic impulse</span> — on major news or a short squeeze, price can cut through levels one after another without stopping.',
      '<span class="trading-detail-subheading">Related styles:</span> <em>Scalping / Pip Trading</em>, <em>Intraday Trading</em>, <em>Swing Trading</em>, <em>Position Trading</em>.'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Відповідні стилі:</span> універсальна модель — працює від скальпінгу (<code>1m–5m</code>) та інтрадею (<code>15m–1h</code>) до свінгу (<code>4h–1D</code>).',
      '<span class="trading-detail-subheading">Основний графік:</span> робочий таймфрейм вашого стилю (<code>5m–15m</code> для інтрадею, <code>1h–4h</code> для свінгу) — пошук точки входу після реакції на рівень і встановлення короткого стоп-лосу.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> старший таймфрейм (<code>4h</code> / <code>1D</code> / <code>1W</code>) — розмітка ключових зон підтримки/опору, незнятих максимумів/мінімумів (пулів ліквідності) та напрямку старшого тренду.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> горизонтальні рівні й зони попиту/пропозиції, пули стоп-ліквідності (<code>Equal Highs / Equal Lows</code>), профіль обсягу (<code>Volume Profile</code>), свічкові патерни реакції (поглинання, пін-бар, злам структури на молодшому ТФ) і <code>RSI</code> для пошуку дивергенцій на рівні.',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> спот або ф’ючерси (плече підбирається під ширину стопа та стиль — зазвичай <code>1x–5x</code>); не потрібно безперервно сидіти перед екраном — рівні розмічаються заздалегідь, на них ставляться <strong>цінові сповіщення</strong>, а вхід виконується, коли ціна доходить до зони й з’являється підтвердження.',
      '<span class="trading-detail-subheading">Суть:</span> ціна рухається від одного скупчення ордерів до іншого. На сильних рівнях стоять великі лімітні заявки на купівлю/продаж, а одразу за рівнями — стоп-лоси інших трейдерів. Стратегія будується на двох сценаріях:',
      '<span class="trading-detail-subheading">1. Відбій:</span> ціна впирається в сильну зону попиту/пропозиції та розвертається в протилежний бік.',
      '<span class="trading-detail-subheading">2. Зняття ліквідності (хибний прокол):</span> ціна різко проколює рівень, забирає чужі стопи («паливо» для руху), швидко повертається назад і рухається в потрібний нам бік.',
      '<span class="trading-detail-subheading">Порядок дій:</span>',
      '1. Позначити на старшому та робочому графіках ключові рівні/зони, де ціна вже робила сильні розвороти, і пули ліквідності за екстремумами.',
      '2. Встановити сповіщення про наближення до зони й не входити «посеред порожнечі» між рівнями.',
      '3. Дочекатися реакції ціни (відбою або хибного проколу з поверненням і підтвердженням на молодшому ТФ).',
      '4. Відкрити угоду з розрахованим обсягом, поставити стоп за рівнем/екстремумом і визначити ціль біля наступної протилежної зони.',
      '<span class="trading-detail-subheading">Переваги та недоліки:</span>',
      '<span class="trading-detail-subheading">Переваги:</span> зрозуміла логіка («де стоять чужі стопи та лімітні заявки»), короткий і технічно обґрунтований стоп-лос за рівнем, високе співвідношення ризику до прибутку (<code>1:3</code> і вище).',
      '<span class="trading-detail-subheading">Недоліки:</span> сильний рівень на імпульсному ринку може бути пробитий без відкату; без підтвердження легко потрапити на «збір стопів», якщо наосліп увійти лімітним ордером.',
      '<span class="trading-detail-subheading">Кому найбільше підходить психологічно:</span> терплячим і спостережливим трейдерам, які вміють чекати, поки ціна сама прийде в заздалегідь позначену зону, і не кидаються на ринок посеред порожнього простору між рівнями.',
      '<span class="trading-detail-subheading">Критично:</span>',
      'Дочекатися <strong>реакції ціни</strong> (підтвердження на молодшому ТФ), а не входити наосліп лише тому, що ціна торкнулася лінії.',
      'Оцінювати контекст старшого таймфрейму: за сильного бичачого тренду рівні опору частіше пробиваються, ніж спричиняють глибокий розворот.',
      'Ставити стоп за реальним екстремумом/межею зони з невеликим запасом на ринковий шум.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">«Замилений» графік із десятками ліній</span> — коли рівень намальовано кожні 0.5%, і нібито кожна свічка «від чогось відбилася».',
      '<span class="trading-detail-subheading">Вхід на 4-му або 5-му ретесті рівня</span> — що частіше ціна торкається рівня без сильного відскоку, то вища ймовірність його швидкого пробиття, а не чергового відбою.',
      '<span class="trading-detail-subheading">Ігнорування пулу ліквідності безпосередньо за рівнем</span> — якщо за рівнем є рівні полиці (<code>Equal Highs/Lows</code>), ціна з високою ймовірністю спочатку «збере» стопи за ними й лише потім розвернеться.',
      '<span class="trading-detail-subheading">Спроба спіймати розворот проти параболічного імпульсу</span> — на сильній новині або під час шорт-сквізу ціна проходить рівні один за одним без зупинки.',
      '<span class="trading-detail-subheading">Пов’язані стилі:</span> <em>Скальпінг і піпсування</em>, <em>Інтрадей</em>, <em>Свінг-трейдинг</em>, <em>Позиційна торгівля</em>.'
    ]
  }
};

const momentumBreakoutStrategyNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Подходящие стили:</span> подходит для скальпинга (<code>1m–5m</code>), интрадея (<code>5m–1h</code>), свинга (<code>4h–1D</code>) и среднесрока (<code>1D–1W</code>).',
      '<span class="trading-detail-subheading">Основной график:</span> рабочий таймфрейм стиля (<code>5m–15m</code> для интрадея, <code>1h–4h</code> для свинга) — точка входа на импульсном выходе из накопления либо на первом откате (ретесте/коррекции) после пробоя.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> старший таймфрейм (<code>4h</code> / <code>1D</code> / <code>1W</code>) — подтверждение основного направления тренда и ближайших целей, где может затормозить движение.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> горизонтальные границы консолидации/диапазона, объёмы и дельта (подтверждают реальный приток сил при пробое), скользящие средние (<code>EMA 20 / 50</code>) как динамическая поддержка/сопротивление тренда, <code>VWAP</code> внутри дня и открытый интерес (прирост OI на движении часто говорит о подключении новых позиций).',
      '<span class="trading-detail-subheading">Формат и занятость:</span> фьючерсы (плечо подбирается под размер стопа и волатильность — чаще <code>2x–5x</code> в интрадее и <code>1x–3x</code> в свинге) или спот; требует внимания в моменты выхода из накопления или проверки алертов на ключевых границах и откатах.',
      '<span class="trading-detail-subheading">Суть:</span> когда цена долго сжимается в узком диапазоне или откатывается внутри тренда, на рынке накапливается дисбаланс ордеров и ликвидность за границами. Стратегия строится на том, чтобы подключиться к сильному направленному движению, когда рынок начинает двигаться «в одну сторону» с поддержкой объёма, вместо того чтобы пытаться остановить поезд руками.',
      '<span class="trading-detail-subheading">Порядок действий:</span>',
      '1. Определить доминирующий тренд на старшем графике и отметить границы накопления/консолидации или зону коррекционного отката.',
      '2. Поставить алерт на выход цены за границу или на возврат к пробитому уровню/зоне отката.',
      '3. Дождаться подтверждения (закрепление/импульс на объёме или разворот отката по тренду), а не входить на слабой свече без продолжения.',
      '4. Войти с расчётным стопом за ближайшую структуру/зону невалидности и вести цель до следующего уровня или по трендовому ориентиру.',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> позволяет брать крупные движения, когда рынок «пошёл», логика совпадает с текущим потоком ордеров, а не идёт против него.',
      '<span class="trading-detail-subheading">Минусы:</span> частые ложные пробои в боковике («сбор стопов» перед истинным движением), при входе на пике свечи получается широкий стоп или плохая точка входа.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> трейдерам, которым комфортнее следовать за силой рынка и не бояться заходить, когда цена уже показала намерение идти в нужную сторону — при условии, что они не поддаются слепому FOMO на самом хвосте импульса.',
      '<span class="trading-detail-subheading">Критично:</span>',
      'Отличать истинный выход/продолжение тренда от «шумного» прокола (смотреть объём, структуру и реакцию после пробоя).',
      'Не входить в уходящую свечу без стопа только потому, что «ракета улетела».',
      'Учитывать, не упёрлась ли цена сразу в сильное сопротивление/поддержку старшего таймфрейма.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">Покупка на вершине «зелёной свечи»</span> — вход на пике эмоций, после чего следует откат и выбивает стоп.',
      '<span class="trading-detail-subheading">Торговля пробоев в откровенном флэте</span> — каждый выход за границу оказывается ложным, и серия мелких стопов съедает депозит.',
      '<span class="trading-detail-subheading">Слишком короткий стоп внутри волатильного импульса</span> — стандартное колебание цены выносит позицию до того, как импульс разовьётся.',
      '<span class="trading-detail-subheading">Связанные стили:</span> <em>Скальпинг и пипсовка</em>, <em>Интрадей</em>, <em>Свинг-трейдинг</em>, <em>Позиционный трейдинг</em>, <em>Новостной / Событийный трейдинг</em>.'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Suitable styles:</span> works for scalping (<code>1m–5m</code>), intraday trading (<code>5m–1h</code>), swing trading (<code>4h–1D</code>), and medium-term trading (<code>1D–1W</code>).',
      '<span class="trading-detail-subheading">Primary chart:</span> the working timeframe for the style (<code>5m–15m</code> for intraday, <code>1h–4h</code> for swing trading) — enter on an impulsive breakout from a consolidation or on the first pullback (retest/correction) after the breakout.',
      '<span class="trading-detail-subheading">Supporting charts:</span> a higher timeframe (<code>4h</code> / <code>1D</code> / <code>1W</code>) — confirm the main trend direction and identify nearby targets where the move may slow down.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> horizontal consolidation/range boundaries, volume and delta (to confirm genuine buying or selling pressure behind a breakout), moving averages (<code>EMA 20 / 50</code>) as dynamic trend support/resistance, intraday <code>VWAP</code>, and open interest (rising OI during a move often indicates new positions entering the market).',
      '<span class="trading-detail-subheading">Format and workload:</span> futures (leverage is chosen according to stop size and volatility — usually <code>2x–5x</code> for intraday and <code>1x–3x</code> for swing trading) or spot; requires attention when price breaks out of a consolidation or when checking alerts at key boundaries and pullbacks.',
      '<span class="trading-detail-subheading">Core idea:</span> when price compresses in a narrow range for a long time or pulls back within a trend, an order-flow imbalance and liquidity build up beyond the boundaries. The strategy is to join a strong directional move when the market starts moving “one way” with volume behind it, rather than trying to stop the train by hand.',
      '<span class="trading-detail-subheading">Steps:</span>',
      '1. Identify the dominant trend on the higher-timeframe chart and mark the consolidation boundaries or the pullback zone.',
      '2. Set an alert for a breakout beyond a boundary or a return to the broken level/pullback zone.',
      '3. Wait for confirmation (a close beyond the level/volume-backed impulse, or the pullback turning back with the trend); do not enter on a weak candle with no follow-through.',
      '4. Enter with a calculated stop beyond the nearest structure/invalidation zone and aim for the next level or use a trend-based target.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> can capture large moves once the market gets going; the approach aligns with the current order flow instead of trading against it.',
      '<span class="trading-detail-subheading">Cons:</span> frequent false breakouts in a range (“stop hunts” before the real move); entering at the candle’s peak results in a wide stop or a poor entry.',
      '<span class="trading-detail-subheading">Best suited psychologically to:</span> traders who are comfortable following market strength and entering after price has shown its intention to move in the desired direction — provided they do not give in to blind FOMO at the very end of an impulse.',
      '<span class="trading-detail-subheading">Critical:</span>',
      'Distinguish a genuine breakout/trend continuation from a “noisy” spike (check volume, structure, and the reaction after the breakout).',
      'Do not chase an extended candle without a stop just because “the rocket has taken off”.',
      'Check whether price is immediately running into strong higher-timeframe resistance/support.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">Buying at the top of a “green candle”</span> — entering at the emotional peak, followed by a pullback that hits the stop.',
      '<span class="trading-detail-subheading">Trading breakouts in an obvious range</span> — every move beyond the boundary turns out to be false, and a series of small stops eats into the account.',
      '<span class="trading-detail-subheading">A stop that is too tight inside a volatile impulse</span> — normal price fluctuation stops out the position before the impulse develops.',
      '<span class="trading-detail-subheading">Related styles:</span> <em>Scalping / Pip Trading</em>, <em>Intraday Trading</em>, <em>Swing Trading</em>, <em>Position Trading</em>, <em>News / Event Trading</em>.'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Відповідні стилі:</span> підходить для скальпінгу (<code>1m–5m</code>), інтрадею (<code>5m–1h</code>), свінгу (<code>4h–1D</code>) і середньострокової торгівлі (<code>1D–1W</code>).',
      '<span class="trading-detail-subheading">Основний графік:</span> робочий таймфрейм стилю (<code>5m–15m</code> для інтрадею, <code>1h–4h</code> для свінгу) — точка входу на імпульсному виході з накопичення або на першому відкаті (ретесті/корекції) після пробою.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> старший таймфрейм (<code>4h</code> / <code>1D</code> / <code>1W</code>) — підтвердження основного напрямку тренду та найближчих цілей, де рух може сповільнитися.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> горизонтальні межі консолідації/діапазону, обсяги й дельта (підтверджують реальний приплив сил під час пробою), ковзні середні (<code>EMA 20 / 50</code>) як динамічна підтримка/опір тренду, внутрішньоденний <code>VWAP</code> і відкритий інтерес (зростання OI під час руху часто свідчить про відкриття нових позицій).',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> ф’ючерси (плече підбирається відповідно до розміру стопа й волатильності — частіше <code>2x–5x</code> для інтрадею та <code>1x–3x</code> для свінгу) або спот; потребує уваги під час виходу з накопичення або перевірки сповіщень на ключових межах і відкатах.',
      '<span class="trading-detail-subheading">Суть:</span> коли ціна довго стискається у вузькому діапазоні або відкочується всередині тренду, на ринку накопичуються дисбаланс ордерів і ліквідність за межами діапазону. Стратегія полягає в тому, щоб долучитися до сильного спрямованого руху, коли ринок починає рухатися «в один бік» за підтримки обсягу, а не намагатися зупинити потяг руками.',
      '<span class="trading-detail-subheading">Порядок дій:</span>',
      '1. Визначити домінантний тренд на старшому графіку та позначити межі накопичення/консолідації або зону корекційного відкату.',
      '2. Встановити сповіщення про вихід ціни за межу або повернення до пробитого рівня/зони відкату.',
      '3. Дочекатися підтвердження (закріплення/імпульсу на обсязі або розвороту відкату за трендом), а не входити на слабкій свічці без продовження.',
      '4. Увійти з розрахованим стопом за найближчу структуру/зону інвалідації та вести ціль до наступного рівня або за трендовим орієнтиром.',
      '<span class="trading-detail-subheading">Переваги та недоліки:</span>',
      '<span class="trading-detail-subheading">Переваги:</span> дає змогу брати великі рухи, коли ринок «пішов»; логіка відповідає поточному потоку ордерів, а не йде проти нього.',
      '<span class="trading-detail-subheading">Недоліки:</span> часті хибні пробої у боковику («збір стопів» перед справжнім рухом); вхід на піку свічки означає широкий стоп або невдалу точку входу.',
      '<span class="trading-detail-subheading">Кому найбільше підходить психологічно:</span> трейдерам, яким комфортніше рухатися за силою ринку й не боятися входити, коли ціна вже показала намір рухатися в потрібний бік, — за умови, що вони не піддаються сліпому FOMO наприкінці імпульсу.',
      '<span class="trading-detail-subheading">Критично:</span>',
      'Відрізняти справжній вихід/продовження тренду від «шумного» проколу (стежити за обсягом, структурою та реакцією після пробою).',
      'Не входити у свічку, що вже віддаляється, без стопа лише тому, що «ракета злетіла».',
      'Зважати, чи не вперлася ціна одразу в сильний опір/підтримку старшого таймфрейму.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">Купівля на вершині «зеленої свічки»</span> — вхід на піку емоцій, після якого настає відкат і спрацьовує стоп.',
      '<span class="trading-detail-subheading">Торгівля пробоїв у явному флеті</span> — кожен вихід за межу виявляється хибним, а серія невеликих стопів зменшує депозит.',
      '<span class="trading-detail-subheading">Надто короткий стоп усередині волатильного імпульсу</span> — звичайне коливання ціни закриває позицію до того, як імпульс розвинеться.',
      '<span class="trading-detail-subheading">Пов’язані стилі:</span> <em>Скальпінг і піпсування</em>, <em>Інтрадей</em>, <em>Свінг-трейдинг</em>, <em>Позиційна торгівля</em>, <em>Новинна / подієва торгівля</em>.'
    ]
  }
};

const rangeTradingStrategyNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Подходящие стили:</span> интрадей (<code>5m–1h</code>), свинг-трейдинг (<code>1h–4h</code>), а также автоматизация через сеточные боты.',
      '<span class="trading-detail-subheading">Основной график:</span> <code>15m–4h</code> — чёткая разметка верхней и нижней границ коридора, середины диапазона и точек входа у краёв.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> <code>4h</code> / <code>1D</code> — проверка, действительно ли рынок находится в боковике и нет ли рядом сильного трендового давления старшего ТФ.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> верхняя и нижняя границы диапазона (<code>Range High / Range Low</code>), середина диапазона (<code>EQ / Mid-range</code>), <code>RSI</code> (полезен для оценки локального перегрева у границ), объёмы и профиль объёма.',
      '<span class="trading-detail-subheading">Формат и занятость:</span> спот или фьючерсы с умеренным плечом (<code>1x–4x</code>); удобно работать по алертам у границ диапазона — <strong>30–60 минут</strong> на разметку и периодические проверки в течение дня.',
      '<span class="trading-detail-subheading">Суть:</span> пока крупный игрок не накопил или не распределил позицию для выхода в тренд, цена часто ходит «от стенки к стенке» внутри коридора. Стратегия строится на покупке у нижней границы (и/или после выноса стопов ниже неё) с целью у верхней границы или середины диапазона — и на зеркальных шортах от верхней границы.',
      '<span class="trading-detail-subheading">Порядок действий:</span>',
      '1. Убедиться, что цена формирует чёткий диапазон (есть минимум по два касания/реакции у верхней и нижней границ) и отметить середину коридора.',
      '2. Отметить зоны ликвидности чуть за границами диапазона и поставить алерты на подход к ним.',
      '3. Дождаться реакции у границы (отбой или ложный прокол с возвратом внутрь диапазона) и войти с коротким стопом за границу.',
      '4. Зафиксировать прибыль у противоположной границы или частями у середины/границы, не ожидая бесконечного роста внутри флэта.',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> понятные ориентиры входа и выхода, предсказуемая структура внутри коридора, комфортно для спокойной работы без погони за трендом.',
      '<span class="trading-detail-subheading">Минусы:</span> любой диапазон рано или поздно пробивается — при пробое стоп срабатывает, а в середине коридора сделка часто «застревает» без движения.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> тем, кто не любит гнаться за резкими трендами, умеет фиксировать прибыль на границах (а не ждать «иксов» в боковике) и спокойно принимает стоп, когда диапазон наконец пробивают.',
      '<span class="trading-detail-subheading">Критично:</span>',
      'Не открывать сделки <strong>в середине диапазона</strong>, где нет ни защиты границы, ни понятного преимущества.',
      'Всегда ставить стоп за границу диапазона — в боковике выход из него часто бывает резким.',
      'Следить за количеством касаний границ и накоплением давления: чем дольше цена «давит» в одну стенку, тем выше риск пробоя.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">Принятие узкого шума за полноценный диапазон</span> — в слишком узком коридоре комиссии и стопы быстро перевешивают цель.',
      '<span class="trading-detail-subheading">Жадность у верхней/нижней границы</span> — нежелание зафиксировать тейк у границы, после чего цена разворачивается обратно внутрь диапазона.',
      '<span class="trading-detail-subheading">«Удержание до победного» при пробое</span> — диапазон пробит, тренд начался, а трейдер продолжает усреднять позицию против пробоя.',
      '<span class="trading-detail-subheading">Связанные стили:</span> <em>Интрадей</em>, <em>Свинг-трейдинг</em>, <em>Алготрейдинг и сеточные боты</em>.'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Suitable styles:</span> intraday trading (<code>5m–1h</code>), swing trading (<code>1h–4h</code>), and automation with grid bots.',
      '<span class="trading-detail-subheading">Primary chart:</span> <code>15m–4h</code> — clearly mark the range’s upper and lower boundaries, its midpoint, and entry areas near the edges.',
      '<span class="trading-detail-subheading">Supporting charts:</span> <code>4h</code> / <code>1D</code> — check whether the market is genuinely ranging and whether strong higher-timeframe trend pressure is nearby.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> the range’s upper and lower boundaries (<code>Range High / Range Low</code>), its midpoint (<code>EQ / Mid-range</code>), <code>RSI</code> (useful for assessing local overbought/oversold conditions near the boundaries), volume, and Volume Profile.',
      '<span class="trading-detail-subheading">Format and workload:</span> spot or futures with moderate leverage (<code>1x–4x</code>); alerts at range boundaries make this convenient to manage — allow <strong>30–60 minutes</strong> for marking up the chart and checking it periodically during the day.',
      '<span class="trading-detail-subheading">Core idea:</span> until a large player has accumulated or distributed a position for a trend move, price often travels “wall to wall” within a range. The strategy is to buy near the lower boundary (and/or after stops below it are swept), targeting the upper boundary or midpoint — and to take the opposite short setups from the upper boundary.',
      '<span class="trading-detail-subheading">Steps:</span>',
      '1. Confirm that price is forming a clear range (at least two touches/reactions at both the upper and lower boundaries) and mark its midpoint.',
      '2. Mark liquidity zones just beyond the range boundaries and set alerts as price approaches them.',
      '3. Wait for a reaction at a boundary (a bounce or a false breakout that returns inside the range) and enter with a tight stop beyond the boundary.',
      '4. Take profit at the opposite boundary or in portions at the midpoint/boundary; do not expect endless growth within a range.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> clear entry and exit references, predictable structure within the range, and a comfortable approach for calm trading without chasing trends.',
      '<span class="trading-detail-subheading">Cons:</span> every range eventually breaks — a breakout triggers the stop, while a trade in the middle of the range often gets “stuck” with no movement.',
      '<span class="trading-detail-subheading">Best suited psychologically to:</span> people who dislike chasing sharp trends, can take profit at boundaries (instead of waiting for “multiples” in a range), and calmly accept a stop when the range finally breaks.',
      '<span class="trading-detail-subheading">Critical:</span>',
      'Do not open trades <strong>in the middle of the range</strong>, where there is neither boundary support nor a clear edge.',
      'Always place the stop beyond the range boundary — a breakout from a range can be sharp.',
      'Watch how often the boundaries are tested and whether pressure is building: the longer price “presses” against one wall, the higher the breakout risk.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">Mistaking narrow noise for a genuine range</span> — in a range that is too narrow, fees and stops quickly outweigh the target.',
      '<span class="trading-detail-subheading">Greed at the upper/lower boundary</span> — refusing to take profit at the boundary, after which price reverses back into the range.',
      '<span class="trading-detail-subheading">“Holding until victory” through a breakout</span> — the range breaks and a trend begins, but the trader keeps averaging into a position against the breakout.',
      '<span class="trading-detail-subheading">Related styles:</span> <em>Intraday Trading</em>, <em>Swing Trading</em>, <em>Algorithmic Trading / Grid Bots</em>.'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Відповідні стилі:</span> інтрадей (<code>5m–1h</code>), свінг-трейдинг (<code>1h–4h</code>), а також автоматизація за допомогою сіткових ботів.',
      '<span class="trading-detail-subheading">Основний графік:</span> <code>15m–4h</code> — чітка розмітка верхньої та нижньої меж коридору, середини діапазону й точок входу біля країв.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> <code>4h</code> / <code>1D</code> — перевірка, чи справді ринок перебуває у боковику та чи немає поблизу сильного трендового тиску старшого ТФ.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> верхня й нижня межі діапазону (<code>Range High / Range Low</code>), середина діапазону (<code>EQ / Mid-range</code>), <code>RSI</code> (корисний для оцінювання локального перегріву біля меж), обсяги та профіль обсягу.',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> спот або ф’ючерси з помірним плечем (<code>1x–4x</code>); зручно працювати за сповіщеннями біля меж діапазону — <strong>30–60 хвилин</strong> на розмітку та періодичні перевірки протягом дня.',
      '<span class="trading-detail-subheading">Суть:</span> поки великий гравець не накопичив або не розподілив позицію для виходу в тренд, ціна часто ходить «від стінки до стінки» всередині коридору. Стратегія полягає в купівлі біля нижньої межі (та/або після винесення стопів під нею) з ціллю біля верхньої межі або середини діапазону — і в дзеркальних шортах від верхньої межі.',
      '<span class="trading-detail-subheading">Порядок дій:</span>',
      '1. Переконатися, що ціна формує чіткий діапазон (є щонайменше два дотики/реакції біля верхньої та нижньої меж) і позначити середину коридору.',
      '2. Позначити зони ліквідності трохи за межами діапазону та встановити сповіщення про наближення до них.',
      '3. Дочекатися реакції біля межі (відбою або хибного проколу з поверненням усередину діапазону) і увійти з коротким стопом за межею.',
      '4. Зафіксувати прибуток біля протилежної межі або частинами біля середини/межі, не очікуючи нескінченного зростання всередині флету.',
      '<span class="trading-detail-subheading">Переваги та недоліки:</span>',
      '<span class="trading-detail-subheading">Переваги:</span> зрозумілі орієнтири для входу й виходу, передбачувана структура всередині коридору, комфортна спокійна робота без гонитви за трендом.',
      '<span class="trading-detail-subheading">Недоліки:</span> будь-який діапазон рано чи пізно пробивається — під час пробою спрацьовує стоп, а в середині коридору угода часто «застрягає» без руху.',
      '<span class="trading-detail-subheading">Кому найбільше підходить психологічно:</span> тим, хто не любить гнатися за різкими трендами, вміє фіксувати прибуток на межах (а не чекати на «ікси» у боковику) і спокійно приймає стоп, коли діапазон зрештою пробивають.',
      '<span class="trading-detail-subheading">Критично:</span>',
      'Не відкривати угоди <strong>посередині діапазону</strong>, де немає ані захисту межі, ані зрозумілої переваги.',
      'Завжди ставити стоп за межею діапазону — вихід із боковика часто буває різким.',
      'Стежити за кількістю дотиків до меж і накопиченням тиску: що довше ціна «тисне» на одну стінку, то вищий ризик пробою.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">Сприйняття вузького шуму як повноцінного діапазону</span> — у надто вузькому коридорі комісії та стопи швидко переважають ціль.',
      '<span class="trading-detail-subheading">Жадібність біля верхньої/нижньої межі</span> — небажання зафіксувати тейк біля межі, після чого ціна розвертається назад усередину діапазону.',
      '<span class="trading-detail-subheading">«Тримати до перемоги» під час пробою</span> — діапазон пробито, тренд почався, а трейдер продовжує усереднювати позицію проти пробою.',
      '<span class="trading-detail-subheading">Пов’язані стилі:</span> <em>Інтрадей</em>, <em>Свінг-трейдинг</em>, <em>Алготрейдинг і сіткові боти</em>.'
    ]
  }
};

const countertrendStrategyNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Подходящие стили:</span> опытный интрадей (<code>5m–15m</code>) и свинг-трейдинг (<code>1h–4h</code>) — новичкам подходит с осторожностью, так как требует точного тайминга и жёсткой дисциплины.',
      '<span class="trading-detail-subheading">Основной график:</span> <code>5m–1h</code> (в зависимости от горизонта) — поиск признаков замедления импульса, слома локальной структуры и точки входа.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> <code>4h</code> / <code>1D</code> — оценка, насколько далеко цена ушла от средних/уровней и есть ли сильная зона сопротивления/поддержки для разворота.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> <code>RSI</code> (экстремальные зоны и дивергенции), уровни/зоны ликвидности, свечные паттерны истощения импульса, всплески объёма на кульминации движения, а также фандинг и открытый интерес (сильный перекос в лонги/шорты часто усиливает импульсные откаты).',
      '<span class="trading-detail-subheading">Формат и занятость:</span> спот или фьючерсы с <strong>консервативным плечом (<code>1x–3x</code>)</strong> и строгим контролем риска; требует внимательного наблюдения за моментом торможения цены и обязательного стоп-лосса.',
      '<span class="trading-detail-subheading">Суть:</span> когда движение становится слишком резким и эмоциональным («кульминация», перегрев, массовый заход опоздавших или ликвидации), импульс часто выдыхается и даёт ощутимый откат или разворот. Стратегия строится на поиске таких точек истощения движения с коротким стопом за экстремум — при условии, что цена уже показывает признаки торможения, а не просто летит против нас.',
      '<span class="trading-detail-subheading">Порядок действий:</span>',
      '1. Найти зону сильного отклонения/экстремума (ключевой уровень, снятие ликвидности, перегрев/дивергенция) после затяжного движения.',
      '2. Поставить алерт и <strong>не входить просто «потому что высоко/низко»</strong> — дождаться признаков замедления импульса или слома младшей структуры.',
      '3. Открыть сделку с чётким коротким стопом сразу за экстремумом: если движение продолжится без остановки, убыток будет ограничен.',
      '4. Зафиксировать цель на ближайшей зоне/уровне отката (часто это середина импульса или ближайшая поддержка/сопротивление), не превращая откат в «новый вечный тренд».',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> можно поймать резкий откат с хорошим соотношением риск/прибыль, если войти в момент истощения импульса.',
      '<span class="trading-detail-subheading">Минусы:</span> самая частая ошибка новичков — «ловить падающие ножи» и вставать против сильного тренда, который может идти дольше, чем кажется логичным.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> хладнокровным трейдерам, которые не поддаются общей эйфории или панике, умеют ждать подтверждения разворота и без колебаний режут убыток, если рынок не развернулся.',
      '<span class="trading-detail-subheading">Критично:</span>',
      '<strong>Жёсткий стоп за экстремумом</strong> — без стопа контртренд на крипторынке опасен быстрым ростом убытка.',
      'Дожидаться <strong>подтверждения торможения/разворота</strong>, а не ставить лимитку наугад посреди вертикальной свечи.',
      'Не тянуть цель слишком далеко, если старший тренд остаётся сильным — чаще это коррекция, а не смена эпохи.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">«Слишком рано»</span> — вход до того, как импульс иссяк, из-за чего цену ещё пару раз протаскивают за стоп.',
      '<span class="trading-detail-subheading">Усреднение против сильного тренда</span> — доливка в убыточную контртрендовую сделку с надеждой на отскок.',
      '<span class="trading-detail-subheading">Игнорирование новостного/ликвидационного импульса</span> — на сильном драйвере цена игнорирует обычные «перегревы» на графике.',
      '<span class="trading-detail-subheading">Связанные стили:</span> <em>Интрадей</em>, <em>Свинг-трейдинг</em>.'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Suitable styles:</span> experienced intraday trading (<code>5m–15m</code>) and swing trading (<code>1h–4h</code>) — beginners should approach with caution, as this requires precise timing and strict discipline.',
      '<span class="trading-detail-subheading">Primary chart:</span> <code>5m–1h</code> (depending on the trading horizon) — look for signs of fading momentum, a break in local structure, and an entry point.',
      '<span class="trading-detail-subheading">Supporting charts:</span> <code>4h</code> / <code>1D</code> — assess how far price has moved from moving averages/levels and whether a strong resistance/support zone could trigger a reversal.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> <code>RSI</code> (extreme zones and divergences), liquidity levels/zones, candlestick patterns showing momentum exhaustion, volume spikes at the move’s climax, and funding and open interest (a strong long/short imbalance often intensifies impulsive pullbacks).',
      '<span class="trading-detail-subheading">Format and workload:</span> spot or futures with <strong>conservative leverage (<code>1x–3x</code>)</strong> and strict risk control; requires close attention to the moment price stalls and a mandatory stop-loss.',
      '<span class="trading-detail-subheading">Core idea:</span> when a move becomes too sharp and emotional (“climax,” overheating, latecomers rushing in, or liquidations), momentum often fades and produces a notable pullback or reversal. The strategy looks for such points of exhaustion with a tight stop beyond the extreme — but only once price is showing signs of stalling, not while it is simply moving against us.',
      '<span class="trading-detail-subheading">Steps:</span>',
      '1. After an extended move, find an area of strong deviation/an extreme (a key level, liquidity sweep, overbought/oversold conditions, or divergence).',
      '2. Set an alert and <strong>do not enter just “because price is high/low”</strong> — wait for signs of fading momentum or a lower-timeframe structure break.',
      '3. Open a position with a clearly defined tight stop just beyond the extreme: if the move continues without stalling, the loss will be limited.',
      '4. Set a target at the nearest pullback zone/level (often the midpoint of the impulse or the nearest support/resistance), without turning a pullback into a “new eternal trend”.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> can capture a sharp pullback with a good risk/reward ratio when entering as momentum exhausts.',
      '<span class="trading-detail-subheading">Cons:</span> the most common beginner mistake is “catching falling knives” and trading against a strong trend that can last longer than seems logical.',
      '<span class="trading-detail-subheading">Best suited psychologically to:</span> level-headed traders who do not give in to crowd euphoria or panic, can wait for reversal confirmation, and cut losses without hesitation if the market does not turn.',
      '<span class="trading-detail-subheading">Critical:</span>',
      '<strong>A hard stop beyond the extreme</strong> — without a stop, countertrend trading in crypto can lead to rapidly growing losses.',
      'Wait for <strong>confirmation that momentum is stalling/reversing</strong> instead of placing a limit order blindly in the middle of a vertical candle.',
      'Do not set the target too far away if the higher-timeframe trend remains strong — this is more often a correction than a change of era.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">“Too early”</span> — entering before momentum has run out, so price pushes through the stop a couple more times.',
      '<span class="trading-detail-subheading">Averaging against a strong trend</span> — adding to a losing countertrend trade in the hope of a bounce.',
      '<span class="trading-detail-subheading">Ignoring a news/liquidation-driven impulse</span> — with a strong catalyst, price can ignore ordinary chart “overheating” signals.',
      '<span class="trading-detail-subheading">Related styles:</span> <em>Intraday Trading</em>, <em>Swing Trading</em>.'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Відповідні стилі:</span> досвідчений інтрадей (<code>5m–15m</code>) і свінг-трейдинг (<code>1h–4h</code>) — новачкам варто діяти обережно, адже потрібні точний таймінг і сувора дисципліна.',
      '<span class="trading-detail-subheading">Основний графік:</span> <code>5m–1h</code> (залежно від горизонту) — пошук ознак уповільнення імпульсу, зламу локальної структури та точки входу.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> <code>4h</code> / <code>1D</code> — оцінювання того, наскільки далеко ціна відійшла від середніх/рівнів і чи є сильна зона опору/підтримки для розвороту.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> <code>RSI</code> (екстремальні зони й дивергенції), рівні/зони ліквідності, свічкові патерни виснаження імпульсу, сплески обсягу на кульмінації руху, а також фандинг і відкритий інтерес (сильний перекіс у лонги/шорти часто посилює імпульсні відкати).',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> спот або ф’ючерси з <strong>консервативним плечем (<code>1x–3x</code>)</strong> і суворим контролем ризику; потрібно уважно стежити за моментом уповільнення ціни та обов’язково використовувати стоп-лос.',
      '<span class="trading-detail-subheading">Суть:</span> коли рух стає надто різким та емоційним («кульмінація», перегрів, масовий вхід тих, хто запізнився, або ліквідації), імпульс часто згасає та дає відчутний відкат або розворот. Стратегія полягає в пошуку таких точок виснаження руху з коротким стопом за екстремумом — за умови, що ціна вже показує ознаки уповільнення, а не просто летить проти нас.',
      '<span class="trading-detail-subheading">Порядок дій:</span>',
      '1. Після тривалого руху знайти зону сильного відхилення/екстремуму (ключовий рівень, зняття ліквідності, перегрів/дивергенція).',
      '2. Встановити сповіщення й <strong>не входити лише «тому, що високо/низько»</strong> — дочекатися ознак уповільнення імпульсу або зламу молодшої структури.',
      '3. Відкрити угоду з чітким коротким стопом одразу за екстремумом: якщо рух продовжиться без зупинки, збиток буде обмежений.',
      '4. Зафіксувати ціль біля найближчої зони/рівня відкату (часто це середина імпульсу або найближча підтримка/опір), не перетворюючи відкат на «новий вічний тренд».',
      '<span class="trading-detail-subheading">Переваги та недоліки:</span>',
      '<span class="trading-detail-subheading">Переваги:</span> можна спіймати різкий відкат із хорошим співвідношенням ризику до прибутку, якщо увійти в момент виснаження імпульсу.',
      '<span class="trading-detail-subheading">Недоліки:</span> найчастіша помилка новачків — «ловити падаючі ножі» та ставати проти сильного тренду, який може тривати довше, ніж здається логічним.',
      '<span class="trading-detail-subheading">Кому найбільше підходить психологічно:</span> холоднокровним трейдерам, які не піддаються загальній ейфорії чи паніці, вміють чекати на підтвердження розвороту й без вагань обмежують збиток, якщо ринок не розвернувся.',
      '<span class="trading-detail-subheading">Критично:</span>',
      '<strong>Жорсткий стоп за екстремумом</strong> — без стопа контртрендова торгівля на крипторинку небезпечна швидким зростанням збитку.',
      'Дочекатися <strong>підтвердження уповільнення/розвороту</strong>, а не ставити лімітний ордер навмання посеред вертикальної свічки.',
      'Не відсувати ціль надто далеко, якщо старший тренд залишається сильним — частіше це корекція, а не зміна епохи.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">«Занадто рано»</span> — вхід до вичерпання імпульсу, через що ціну ще кілька разів протягують за стоп.',
      '<span class="trading-detail-subheading">Усереднення проти сильного тренду</span> — збільшення збиткової контртрендової позиції в надії на відскок.',
      '<span class="trading-detail-subheading">Ігнорування новинного/ліквідаційного імпульсу</span> — за сильного драйвера ціна ігнорує звичайні сигнали «перегріву» на графіку.',
      '<span class="trading-detail-subheading">Пов’язані стилі:</span> <em>Інтрадей</em>, <em>Свінг-трейдинг</em>.'
    ]
  }
};

const arbitrageStrategyNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Подходящие стили:</span> арбитраж и дельта-нейтральный стиль (горизонт от нескольких дней до недель/месяцев для фандинг-связок или от минут/часов для ценовых расхождений).',
      '<span class="trading-detail-subheading">Основной график:</span> вместо классического графика цены здесь первичны <strong>таблицы ставок финансирования (Funding Rate), разница цен спот/фьючерс (базис), спреды и расчёт комиссий</strong>.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> <code>1h–4h</code> по базовому активу — контроль резких ценовых скачков, которые влияют на маржу и необходимость перебалансировки.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> мониторинг фандинга и времени его выплат, калькулятор комиссий и доходности (APR/APY), контроль маржинального запаса и ликвидности стаканов.',
      '<span class="trading-detail-subheading">Формат и занятость:</span> связка спот + бессрочные фьючерсы (или кросс-инструменты/биржи); занятость умеренная — <strong>15–30 минут в день</strong> на проверку маржи, ставок фандинга и комиссий (плюс контроль при резких движениях рынка).',
      '<span class="trading-detail-subheading">Суть:</span> при сильном перекосе в сторону лонгов на бессрочных фьючерсах держатели длинных позиций регулярно платят ставку финансирования шортам. Дельта-нейтральная связка (например, покупка монеты на споте и одновременный шорт такого же объёма на фьючерсах) позволяет компенсировать колебания цены монеты и забирать выплаты по фандингу или ценовой спред.',
      '<span class="trading-detail-subheading">Порядок действий:</span>',
      '1. Найти инструмент с устойчиво высокой положительной ставкой финансирования и достаточной ликвидностью на споте и фьючерсах.',
      '2. Просчитать чистую доходность с учётом всех комиссий за вход, выход, переводы и возможные колебания ставки.',
      '3. Открыть обе части связки (например, спот-покупку и шорт-фьючерс равного объёма) и проверить уровень маржи/ликвидации по фьючерсной ноге.',
      '4. Регулярно отслеживать ставку фандинга и маржу — при падении/развороте ставки или резком изменении баланса закрыть или пересобрать позицию.',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> доходность меньше зависит от угадывания направления тренда, можно получать выплаты даже в боковике или при росте рынка.',
      '<span class="trading-detail-subheading">Минусы:</span> ставка финансирования может быстро снизиться или стать отрицательной, комиссии и перебалансировка съедают часть прибыли, при сильном росте актива требуется следить за маржой шорта.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> расчётливым и спокойным людям, которым ближе цифры, таблицы и контроль рисков, чем поиск резких ценовых движений и азарт.',
      '<span class="trading-detail-subheading">Критично:</span>',
      'Считать <strong>чистую прибыль после всех комиссий</strong> (торговых, сетевых, на ввод/вывод).',
      'Следить за <strong>маржинальным запасом</strong> на фьючерсной позиции, чтобы резкий памп монеты не привёл к ликвидации шорта.',
      'Вовремя реагировать, когда ставка фандинга перестаёт оправдывать удержание позиции.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">«Красивый» процент в моменте без учёта длительности и комиссий</span> — ставка могла быть высокой пару часов, а после комиссий остаётся мизер.',
      '<span class="trading-detail-subheading">Забытая маржа на шорт-позиции при пампе</span> — цена монеты улетает вверх, спот растёт, а шорт с высоким плечом может быть ликвидирован, если не следить за обеспечением.',
      '<span class="trading-detail-subheading">Неожиданная смена знака фандинга</span> — вместо получения выплат вы начинаете платить сами.',
      '<span class="trading-detail-subheading">Связанные стили:</span> <em>Арбитраж и дельта-нейтральный стиль</em>.'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Suitable styles:</span> arbitrage and delta-neutral trading (from several days to weeks/months for funding-rate trades, or from minutes/hours for price discrepancies).',
      '<span class="trading-detail-subheading">Primary chart:</span> rather than a conventional price chart, the primary references are <strong>funding-rate tables, the spot/futures price difference (basis), spreads, and fee calculations</strong>.',
      '<span class="trading-detail-subheading">Supporting charts:</span> <code>1h–4h</code> charts for the underlying asset — monitor sharp price moves that affect margin and the need to rebalance.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> funding-rate and payment-time monitoring, a fees and returns calculator (APR/APY), margin-buffer monitoring, and order-book liquidity.',
      '<span class="trading-detail-subheading">Format and workload:</span> a spot + perpetual futures position (or cross-instrument/exchange setup); moderate workload — <strong>15–30 minutes a day</strong> to check margin, funding rates, and fees, plus monitoring during sharp market moves.',
      '<span class="trading-detail-subheading">Core idea:</span> when perpetual futures are heavily skewed toward longs, long-position holders regularly pay the funding rate to shorts. A delta-neutral position (for example, buying a coin on spot while shorting the same amount in futures) can offset fluctuations in the coin’s price and collect funding payments or capture a price spread.',
      '<span class="trading-detail-subheading">Steps:</span>',
      '1. Find an instrument with a consistently high positive funding rate and sufficient liquidity in both spot and futures markets.',
      '2. Calculate net returns after all entry, exit, and transfer fees, and account for possible changes in the rate.',
      '3. Open both legs of the position (for example, a spot buy and an equal-sized futures short) and check the margin/liquidation level of the futures leg.',
      '4. Monitor the funding rate and margin regularly — close or rebuild the position if the rate falls/reverses or the balance changes sharply.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> returns depend less on predicting trend direction, and payments may be earned even in a range or a rising market.',
      '<span class="trading-detail-subheading">Cons:</span> the funding rate can fall quickly or turn negative; fees and rebalancing eat into profits; a sharp rise in the asset requires monitoring short-position margin.',
      '<span class="trading-detail-subheading">Best suited psychologically to:</span> analytical, level-headed people who prefer numbers, tables, and risk controls to chasing sharp price moves and excitement.',
      '<span class="trading-detail-subheading">Critical:</span>',
      'Calculate <strong>net profit after all fees</strong> (trading, network, deposit, and withdrawal fees).',
      'Monitor the futures position’s <strong>margin buffer</strong> so a sharp coin pump does not liquidate the short.',
      'React promptly when the funding rate no longer justifies holding the position.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">A “great” snapshot rate without accounting for duration and fees</span> — the rate may have been high for only a couple of hours, leaving very little after fees.',
      '<span class="trading-detail-subheading">Forgetting margin on a short during a pump</span> — the coin price rockets upward and spot gains value, but a highly leveraged short may be liquidated if collateral is not monitored.',
      '<span class="trading-detail-subheading">An unexpected funding-rate sign change</span> — instead of receiving payments, you start paying them.',
      '<span class="trading-detail-subheading">Related styles:</span> <em>Arbitrage / Delta-Neutral</em>.'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Відповідні стилі:</span> арбітраж і дельта-нейтральна торгівля (горизонт від кількох днів до тижнів/місяців для фандингових зв’язок або від хвилин/годин для цінових розбіжностей).',
      '<span class="trading-detail-subheading">Основний графік:</span> замість класичного графіка ціни першочерговими є <strong>таблиці ставок фінансування (Funding Rate), різниця цін спот/ф’ючерс (базис), спреди та розрахунок комісій</strong>.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> <code>1h–4h</code> за базовим активом — контроль різких стрибків ціни, які впливають на маржу та потребу в ребалансуванні.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> моніторинг фандингу й часу його виплат, калькулятор комісій і дохідності (APR/APY), контроль запасу маржі та ліквідності стаканів.',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> зв’язка спот + безстрокові ф’ючерси (або крос-інструменти/біржі); помірна зайнятість — <strong>15–30 хвилин на день</strong> для перевірки маржі, ставок фандингу й комісій (а також контроль під час різких рухів ринку).',
      '<span class="trading-detail-subheading">Суть:</span> за значного перекосу в бік лонгів на безстрокових ф’ючерсах власники довгих позицій регулярно сплачують шортам ставку фінансування. Дельта-нейтральна зв’язка (наприклад, купівля монети на споті та одночасний шорт такого самого обсягу на ф’ючерсах) дає змогу компенсувати коливання ціни монети й отримувати виплати за фандингом або заробляти на ціновому спреді.',
      '<span class="trading-detail-subheading">Порядок дій:</span>',
      '1. Знайти інструмент зі стабільно високою позитивною ставкою фінансування та достатньою ліквідністю на споті й ф’ючерсах.',
      '2. Розрахувати чисту дохідність з урахуванням усіх комісій за вхід, вихід, перекази та можливих коливань ставки.',
      '3. Відкрити обидві частини зв’язки (наприклад, купівлю на споті та ф’ючерсний шорт такого самого обсягу) і перевірити рівень маржі/ліквідації ф’ючерсної ноги.',
      '4. Регулярно відстежувати ставку фандингу й маржу — якщо ставка падає/змінює напрямок або баланс різко змінюється, закрити чи перебудувати позицію.',
      '<span class="trading-detail-subheading">Переваги та недоліки:</span>',
      '<span class="trading-detail-subheading">Переваги:</span> дохідність менше залежить від вгадування напрямку тренду; виплати можна отримувати навіть у боковику або під час зростання ринку.',
      '<span class="trading-detail-subheading">Недоліки:</span> ставка фінансування може швидко знизитися або стати від’ємною, комісії та ребалансування зменшують прибуток, а за сильного зростання активу потрібно стежити за маржею шорту.',
      '<span class="trading-detail-subheading">Кому найбільше підходить психологічно:</span> розважливим і спокійним людям, яким ближчі цифри, таблиці та контроль ризиків, ніж пошук різких рухів ціни й азарт.',
      '<span class="trading-detail-subheading">Критично:</span>',
      'Розраховувати <strong>чистий прибуток після всіх комісій</strong> (торгових, мережевих, за введення та виведення коштів).',
      'Стежити за <strong>запасом маржі</strong> у ф’ючерсній позиції, щоб різкий памп монети не призвів до ліквідації шорту.',
      'Вчасно реагувати, коли ставка фандингу більше не виправдовує утримання позиції.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">«Привабливий» відсоток без урахування тривалості та комісій</span> — ставка могла бути високою лише кілька годин, а після сплати комісій залишиться мізер.',
      '<span class="trading-detail-subheading">Забута маржа шорт-позиції під час пампу</span> — ціна монети стрімко зростає, спот дорожчає, а шорт із великим плечем можуть ліквідувати, якщо не стежити за забезпеченням.',
      '<span class="trading-detail-subheading">Неочікувана зміна знака фандингу</span> — замість отримання виплат ви починаєте платити самі.',
      '<span class="trading-detail-subheading">Пов’язані стилі:</span> <em>Арбітраж і дельта-нейтральний стиль</em>.'
    ]
  }
};

const dcaGridStrategyNotes = {
  RUS: {
    heading: 'Горизонт, графики и инструменты:',
    items: [
      '<span class="trading-detail-subheading">Подходящие стили:</span> долгосрок / инвестирование (<code>DCA</code>) и алготрейдинг / сеточные боты (<code>Grid / DCA-боты</code>), горизонт от недель до месяцев и лет.',
      '<span class="trading-detail-subheading">Основной график:</span> <code>1h–4h</code> для настройки сетки диапазона у ботов и <code>1D–1W</code> для оценки зон накопления по <code>DCA</code>.',
      '<span class="trading-detail-subheading">Вспомогательные графики:</span> <code>1D–1W</code> / <code>1M</code> — понимание глобального тренда, рыночного цикла и границ, где диапазон может быть сломан.',
      '<span class="trading-detail-subheading">Инструменты и индикаторы:</span> сетка лимитных ордеров (<code>Grid</code>), регулярные/ступенчатые покупки (<code>DCA</code>), уровни поддержки/сопротивления, волатильность (<code>ATR</code>) и расчёт риска на случай выхода цены за пределы диапазона.',
      '<span class="trading-detail-subheading">Формат и занятость:</span> спот (безопаснее для старта и накопления) или фьючерсы с осторожным плечом; автоматизация снимает необходимость постоянно кликать вручную, но требует <strong>регулярных проверок</strong> для контроля диапазона, просадки и настроек.',
      '<span class="trading-detail-subheading">Суть:</span> вместо попытки угадать одну идеальную точку входа, стратегия разбивает покупку или торговлю внутри коридора на части. При <code>DCA</code> позиция набирается поэтапно (по графику или на снижениях), а сеточный бот автоматически покупает ниже и продаёт выше внутри заданного диапазона, пока цена колеблется между границами.',
      '<span class="trading-detail-subheading">Порядок действий:</span>',
      '1. Определить цель и горизонт: долгосрочное накопление (<code>DCA</code>) или работа в боковом коридоре (<code>Grid</code>).',
      '2. Разметить границы диапазона или зоны накопления и рассчитать размер шага/частей так, чтобы хватило средств на просадку.',
      '3. Запустить алгоритм или план покупок с понятным правилом остановки/корректировки при выходе цены за пределы сценария.',
      '4. Периодически проверять работу стратегии и отключать/перенастраивать бота, если рынок перешёл из боковика в сильный безоткатный тренд.',
      '<span class="trading-detail-subheading">Плюсы и минусы:</span>',
      '<span class="trading-detail-subheading">Плюсы:</span> снижает влияние эмоций на каждом отдельном ордере, помогает усреднять цену входа и отрабатывать колебания в боковике без постоянного участия у экрана.',
      '<span class="trading-detail-subheading">Минусы:</span> при сильном падении без отскока можно набрать позицию в глубокую просадку, а при сильном росте за пределы сетки бот может продать монету слишком рано.',
      '<span class="trading-detail-subheading">Кому больше подходит по психологии:</span> системным людям, которые умеют продумывать сценарии заранее, не считают бота «волшебной кнопкой» и готовы контролировать параметры при смене рыночной фазы.',
      '<span class="trading-detail-subheading">Критично:</span>',
      'Не запускать сеточного бота «навсегда» без контроля границ и сценария выхода цены за коридор.',
      'Заранее рассчитывать распределение капитала, чтобы не остаться без резерва на середине пути.',
      'Использовать осторожный подход к плечу — на сильном тренде сетка против движения быстро накапливает нагрузку.',
      '<span class="trading-detail-subheading">Подводные камни:</span>',
      '<span class="trading-detail-subheading">Запуск сетки в безоткатном падении</span> — бот покупает на каждом снижении, а цена продолжает падать, оставляя вас с подешевевшим активом.',
      '<span class="trading-detail-subheading">Иллюзия «пассивного автопилота»</span> — полное игнорирование бота после запуска, пока рынок уже давно изменился.',
      '<span class="trading-detail-subheading">Слишком частая сетка на слабой монете</span> — комиссии и риск просадки оказываются выше реальной отдачи.',
      '<span class="trading-detail-subheading">Связанные стили:</span> <em>Долгосрок / Инвестирование (HODL / DCA)</em>, <em>Алготрейдинг и сеточные боты (Grid / DCA-боты)</em>.'
    ]
  },
  ENG: {
    heading: 'Time horizon, charts and tools:',
    items: [
      '<span class="trading-detail-subheading">Suitable styles:</span> long-term investing (<code>DCA</code>) and algorithmic trading / grid bots (<code>Grid / DCA bots</code>), with a horizon from weeks to months or years.',
      '<span class="trading-detail-subheading">Primary chart:</span> <code>1h–4h</code> for setting a bot’s range grid and <code>1D–1W</code> for identifying accumulation zones for <code>DCA</code>.',
      '<span class="trading-detail-subheading">Supporting charts:</span> <code>1D–1W</code> / <code>1M</code> — understand the global trend, market cycle, and boundaries where the range may break.',
      '<span class="trading-detail-subheading">Tools and indicators:</span> a grid of limit orders (<code>Grid</code>), regular/staggered purchases (<code>DCA</code>), support/resistance levels, volatility (<code>ATR</code>), and risk calculations for a price move beyond the range.',
      '<span class="trading-detail-subheading">Format and workload:</span> spot (safer for starting out and accumulating) or futures with cautious leverage; automation removes the need to click manually all the time, but requires <strong>regular checks</strong> to monitor the range, drawdown, and settings.',
      '<span class="trading-detail-subheading">Core idea:</span> instead of trying to guess one perfect entry point, the strategy splits buying or trading within a corridor into portions. With <code>DCA</code>, a position is built gradually (on a schedule or during declines); a grid bot automatically buys lower and sells higher within a set range while price fluctuates between its boundaries.',
      '<span class="trading-detail-subheading">Steps:</span>',
      '1. Define the goal and horizon: long-term accumulation (<code>DCA</code>) or trading within a sideways range (<code>Grid</code>).',
      '2. Mark the range boundaries or accumulation zones, and calculate grid spacing/position portions so sufficient funds remain to handle drawdown.',
      '3. Start the algorithm or purchase plan with a clear rule for stopping or adjusting it if price moves outside the planned scenario.',
      '4. Check the strategy periodically and stop/reconfigure the bot if the market shifts from a range into a strong, uninterrupted trend.',
      '<span class="trading-detail-subheading">Pros and cons:</span>',
      '<span class="trading-detail-subheading">Pros:</span> reduces the effect of emotion on each individual order, helps average the entry price, and captures range fluctuations without constant screen time.',
      '<span class="trading-detail-subheading">Cons:</span> in a sharp decline without a rebound, the position can build into a deep drawdown; in a strong rally beyond the grid, the bot may sell the coin too early.',
      '<span class="trading-detail-subheading">Best suited psychologically to:</span> systematic people who plan scenarios in advance, do not treat a bot as a “magic button,” and are ready to monitor its parameters as the market phase changes.',
      '<span class="trading-detail-subheading">Critical:</span>',
      'Do not leave a grid bot running “forever” without monitoring its boundaries and planning for price to leave the range.',
      'Plan capital allocation in advance so you do not run out of reserves halfway through.',
      'Use leverage cautiously — against a strong trend, a grid quickly accumulates exposure.',
      '<span class="trading-detail-subheading">Common pitfalls:</span>',
      '<span class="trading-detail-subheading">Starting a grid during an uninterrupted decline</span> — the bot buys each dip while price keeps falling, leaving you with an asset that has lost value.',
      '<span class="trading-detail-subheading">The illusion of a “passive autopilot”</span> — completely ignoring the bot after launch while the market has long since changed.',
      '<span class="trading-detail-subheading">A grid that is too tight on a weak coin</span> — fees and drawdown risk outweigh the actual returns.',
      '<span class="trading-detail-subheading">Related styles:</span> <em>Long-Term Investing (HODL / DCA)</em>, <em>Algorithmic Trading / Grid Bots (Grid / DCA bots)</em>.'
    ]
  },
  UKR: {
    heading: 'Горизонт, графіки та інструменти:',
    items: [
      '<span class="trading-detail-subheading">Відповідні стилі:</span> довгострокове інвестування (<code>DCA</code>) та алготрейдинг / сіткові боти (<code>Grid / DCA-боти</code>), горизонт — від тижнів до місяців і років.',
      '<span class="trading-detail-subheading">Основний графік:</span> <code>1h–4h</code> для налаштування сітки діапазону в ботах і <code>1D–1W</code> для оцінювання зон накопичення за <code>DCA</code>.',
      '<span class="trading-detail-subheading">Допоміжні графіки:</span> <code>1D–1W</code> / <code>1M</code> — розуміння глобального тренду, ринкового циклу та меж, за якими діапазон може бути пробито.',
      '<span class="trading-detail-subheading">Інструменти та індикатори:</span> сітка лімітних ордерів (<code>Grid</code>), регулярні/ступінчасті купівлі (<code>DCA</code>), рівні підтримки/опору, волатильність (<code>ATR</code>) і розрахунок ризику на випадок виходу ціни за межі діапазону.',
      '<span class="trading-detail-subheading">Формат і зайнятість:</span> спот (безпечніший для початку й накопичення) або ф’ючерси з обережним плечем; автоматизація позбавляє потреби постійно натискати кнопки вручну, але потребує <strong>регулярних перевірок</strong> для контролю діапазону, просадки та налаштувань.',
      '<span class="trading-detail-subheading">Суть:</span> замість спроби вгадати одну ідеальну точку входу стратегія розбиває купівлю або торгівлю всередині коридору на частини. За <code>DCA</code> позиція набирається поступово (за графіком або під час зниження ціни), а сітковий бот автоматично купує нижче й продає вище в заданому діапазоні, поки ціна коливається між його межами.',
      '<span class="trading-detail-subheading">Порядок дій:</span>',
      '1. Визначити мету та горизонт: довгострокове накопичення (<code>DCA</code>) або робота в боковому коридорі (<code>Grid</code>).',
      '2. Позначити межі діапазону або зони накопичення та розрахувати крок сітки/частини позиції так, щоб вистачило коштів на просадку.',
      '3. Запустити алгоритм або план купівель із чітким правилом зупинки/коригування, якщо ціна вийде за межі сценарію.',
      '4. Періодично перевіряти роботу стратегії та вимикати/переналаштовувати бота, якщо ринок перейшов із боковика в сильний тренд без відкатів.',
      '<span class="trading-detail-subheading">Переваги та недоліки:</span>',
      '<span class="trading-detail-subheading">Переваги:</span> зменшує вплив емоцій на кожен окремий ордер, допомагає усереднювати ціну входу та відпрацьовувати коливання в боковику без постійної присутності біля екрана.',
      '<span class="trading-detail-subheading">Недоліки:</span> за сильного падіння без відскоку можна набрати позицію з глибокою просадкою, а під час сильного зростання за межі сітки бот може продати монету надто рано.',
      '<span class="trading-detail-subheading">Кому найбільше підходить психологічно:</span> системним людям, які вміють заздалегідь продумувати сценарії, не вважають бота «чарівною кнопкою» та готові контролювати параметри під час зміни ринкової фази.',
      '<span class="trading-detail-subheading">Критично:</span>',
      'Не запускати сіткового бота «назавжди» без контролю меж і сценарію виходу ціни за коридор.',
      'Заздалегідь розраховувати розподіл капіталу, щоб не залишитися без резерву на півдорозі.',
      'Обережно використовувати плече — за сильного тренду сітка проти руху швидко накопичує навантаження.',
      '<span class="trading-detail-subheading">Підводні камені:</span>',
      '<span class="trading-detail-subheading">Запуск сітки під час безвідкатного падіння</span> — бот купує на кожному зниженні, ціна продовжує падати, а у вас залишається знецінений актив.',
      '<span class="trading-detail-subheading">Ілюзія «пасивного автопілота»</span> — повне ігнорування бота після запуску, хоча ринок уже давно змінився.',
      '<span class="trading-detail-subheading">Надто часта сітка на слабкій монеті</span> — комісії та ризик просадки перевищують реальну віддачу.',
      '<span class="trading-detail-subheading">Пов’язані стилі:</span> <em>Довгострокове інвестування (HODL / DCA)</em>, <em>Алготрейдинг і сіткові боти (Grid / DCA-боти)</em>.'
    ]
  }
};

window.renderPopularStrategiesGrid = function () {
  const container = document.getElementById('cheatsheet-cards-container');
  if (!container) return;

  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const strategies = {
    ENG: [
      'Trading from Levels (S/R) and Liquidity',
      'Momentum Breakout / Trend Trading',
      'Range Trading (Sideways)',
      'Countertrend / Trading from Extremes',
      'Funding Arbitrage and Delta-Neutral',
      'DCA Accumulation and Grid Bots'
    ],
    RUS: [
      'Торговля от уровней (S/R) и ликвидности',
      'Пробой импульса / Работа по тренду',
      'Торговля в диапазоне (Флэт)',
      'Контртренд / Работа от экстремумов',
      'Фандинг-арбитраж и дельта-нейтрал',
      'DCA-накопление и сеточные боты'
    ],
    UKR: [
      'Торгівля від рівнів (S/R) і ліквідності',
      'Пробій імпульсу / Робота за трендом',
      'Торгівля в діапазоні (Флет)',
      'Контртренд / Робота від екстремумів',
      'Фандинг-арбітраж і дельта-нейтрал',
      'DCA-накопичення і сіткові боти'
    ]
  };
  const labels = strategies[lang] || strategies.ENG;

  container.classList.remove('trading-styles-grid');
  container.classList.add('popular-strategies-grid');
  container.innerHTML = labels.map((label, index) => `
    <button class="popular-strategy-tile" type="button" data-strategy="${index}" aria-label="${label}">
      <span>${label}</span>
    </button>
  `).join('');
  container.querySelectorAll('.popular-strategy-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      window.openPopularStrategyDetail(Number(tile.dataset.strategy));
    });
  });
};

window.openPopularStrategyDetail = function (strategyIndex) {
  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const strategies = {
    ENG: [
      'Trading from Levels (S/R) and Liquidity',
      'Momentum Breakout / Trend Trading',
      'Range Trading (Sideways)',
      'Countertrend / Trading from Extremes',
      'Funding Arbitrage and Delta-Neutral',
      'DCA Accumulation and Grid Bots'
    ],
    RUS: [
      'Торговля от уровней (S/R) и ликвидности',
      'Пробой импульса / Работа по тренду',
      'Торговля в диапазоне (Флэт)',
      'Контртренд / Работа от экстремумов',
      'Фандинг-арбитраж и дельта-нейтрал',
      'DCA-накопление и сеточные боты'
    ],
    UKR: [
      'Торгівля від рівнів (S/R) і ліквідності',
      'Пробій імпульсу / Робота за трендом',
      'Торгівля в діапазоні (Флет)',
      'Контртренд / Робота від екстремумів',
      'Фандинг-арбітраж і дельта-нейтрал',
      'DCA-накопичення і сіткові боти'
    ]
  };
  const labels = strategies[lang] || strategies.ENG;
  if (!labels[strategyIndex]) return;

  const detailPage = document.getElementById('detail-page');
  const detailTitle = document.getElementById('detail-title');
  const detailBody = document.getElementById('detail-body');
  const cheatsheet = document.getElementById('cheatsheet');

  if (detailTitle) detailTitle.textContent = labels[strategyIndex];
  const detailBack = document.getElementById('detail-back-btn');
  if (detailBack) {
    detailBack.textContent = lang === 'ENG' ? '← BACK' : '← НАЗАД';
  }
  if (detailBody) {
    if (strategyIndex >= 0 && strategyIndex <= 5) {
      const strategyNotes = [
        levelsLiquidityStrategyNotes,
        momentumBreakoutStrategyNotes,
        rangeTradingStrategyNotes,
        countertrendStrategyNotes,
        arbitrageStrategyNotes,
        dcaGridStrategyNotes
      ][strategyIndex];
      const notes = strategyNotes[lang] || strategyNotes.ENG;
      detailBody.innerHTML = `
        <div class="popular-strategy-detail-card" aria-label="${labels[strategyIndex]}">
          <div class="trading-detail-scroll">
            <article class="trading-detail-notes">
              <h3>${notes.heading}</h3>
              ${notes.items.map((item) => `<p>${item}</p>`).join('')}
            </article>
          </div>
        </div>`;
    } else {
      detailBody.innerHTML = '<div class="popular-strategy-detail-card" aria-label="' + labels[strategyIndex] + '"></div>';
    }
  }

  detailPage?.classList.remove(
    'detail-subpage--analytics',
    'detail-subpage--screeners',
    'detail-subpage--trading-magenta',
    'detail-subpage--trading-yellow',
    'detail-subpage--trading-blue',
    'detail-subpage--trading-green'
  );
  detailPage?.classList.add('detail-subpage--trading-blue');
  cheatsheet?.classList.remove('active');
  if (detailPage) {
    detailPage.style.display = 'flex';
    requestAnimationFrame(() => detailPage.classList.add('active'));
  }

  window.currentDetailSection = 'cheatsheet';
  window.detailOrigin = 'popularStrategies';
  window.popularStrategyDetailOpen = true;
  window.popularStrategyDetailIndex = strategyIndex;
  window.tradingStyleDetailOpen = false;
  window.tradingStyleDetailIndex = null;
  window.cheatDetailOpenedFrom = null;
};

const safetyTopicTitles = {
  ENG: [
    'Position sizing and risk per trade',
    'Leverage and liquidation',
    'Stop-loss and room for error',
    'Psychology: FOMO, tilt, and greed',
    'What to avoid (anti-patterns)',
    'Trade journal and discipline'
  ],
  RUS: [
    'Размер позиции и риск на сделку',
    'Кредитное плечо и ликвидации',
    'Стоп-лосс и право на ошибку',
    'Психология: FOMO, тильт и жадность',
    'Чего избегать (антипаттерны)',
    'Журнал сделок и дисциплина'
  ],
  UKR: [
    'Розмір позиції та ризик на угоду',
    'Кредитне плече та ліквідації',
    'Стоп-лос і право на помилку',
    'Психологія: FOMO, тільт і жадібність',
    'Чого уникати (антипатерни)',
    'Журнал угод і дисципліна'
  ]
};

window.renderSafetyTopicsGrid = function () {
  const container = document.getElementById('cheatsheet-cards-container');
  if (!container) return;

  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const labels = safetyTopicTitles[lang] || safetyTopicTitles.ENG;

  container.classList.remove('trading-styles-grid', 'popular-strategies-grid');
  container.classList.add('safety-topics-grid');
  container.innerHTML = labels.map((label, index) => `
    <button class="safety-topic-tile" type="button" data-topic="${index}" aria-label="${label}">
      <span>${label}</span>
    </button>
  `).join('');
  container.querySelectorAll('.safety-topic-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      window.openSafetyTopicDetail(Number(tile.dataset.topic));
    });
  });
};

window.openSafetyTopicDetail = function (topicIndex) {
  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const labels = safetyTopicTitles[lang] || safetyTopicTitles.ENG;
  if (!labels[topicIndex]) return;

  const positionSizingDetails = {
    ENG: `
      <p><span class="trading-detail-subheading">Words of the old-timer:</span> “I saw hundreds of accounts burn out—not because of a bad market or a tricky chart, but because people went all in on a “sure thing” and risked half their deposit. The market doesn’t care how confident you are in a trade—it cares about only one thing: whether you have enough left in reserve when the price moves against you.”</p>
      <h3>Before the “Buy / Sell” button, check:</h3>
      <ol>
        <li><strong>The cost of a mistake:</strong> exactly how much money will you lose if the stop is triggered? A usual limit is <code>0.5%–2%</code> of the account.</li>
        <li><strong>The daily limit:</strong> how many losses in a row will be your ceiling today? Usually <code>2–3</code> stops—and then close the terminal until tomorrow.</li>
        <li><strong>The ratio:</strong> is the target at least <code>2–3</code> times larger than the risk, so you are not feeding the market penny by penny?</li>
        <li><strong>Fees and slippage:</strong> will the charges eat half of your planned stop on a sharp candle?</li>
        <li><strong>Your head:</strong> are you calculating figures now, or are you already spending the profit in your head?</li>
      </ol>
      <p><span class="trading-detail-subheading">Main guideline:</span> if the thought of the stop being triggered makes you feel tense inside, the position size is too large. Cut it in half until your breathing becomes steady.</p>
    `,
    RUS: `
      <p><span class="trading-detail-subheading">Слово старого:</span> «Видел я сотни счетов, которые сгорели не от плохого рынка и не от хитрого графика, а от того, что в “верняк” зашли на полдепозита. Рынку всё равно, насколько велика уверенность в сделке — ему важно только одно: хватит ли запаса, когда цена пойдёт против тебя».</p>
      <h3>Перед кнопкой «Купить / Продать» проверь:</h3>
      <ol>
        <li><strong>Цена ошибки:</strong> сколько ровно в деньгах ты теряешь, если сработает стоп? Обычный предел — <code>0.5%–2%</code> от счёта.</li>
        <li><strong>Потолок на день:</strong> сколько минусов подряд сегодня — твой потолок? Обычно <code>2–3</code> стопа — и закрываешь терминал до завтра.</li>
        <li><strong>Соотношение:</strong> цель хотя бы в <code>2–3</code> раза больше риска, чтобы не кормить рынок мелочью?</li>
        <li><strong>Комиссии и проскальзывание:</strong> не сожрут ли сборы половину задуманного стопа на резкой свече?</li>
        <li><strong>Голова:</strong> ты сейчас считаешь цифры или уже в голове тратишь прибыль?</li>
      </ol>
      <p><span class="trading-detail-subheading">Главный ориентир:</span> если при мысли о срабатывании стопа внутри всё сжимается — объём велик. Режь наполовину, пока дыхание не станет ровным.</p>
    `,
    UKR: `
      <p><span class="trading-detail-subheading">Слово старого:</span> «Бачив я сотні рахунків, які згоріли не через поганий ринок і не через хитрий графік, а через те, що в “вірняк” заходили на півдепозиту. Ринку байдуже, наскільки велика впевненість в угоді — йому важливо лише одне: чи вистачить запасу, коли ціна піде проти тебе».</p>
      <h3>Перед кнопкою «Купити / Продати» перевір:</h3>
      <ol>
        <li><strong>Ціна помилки:</strong> скільки точно в грошах ти втратиш, якщо спрацює стоп? Звичайна межа — <code>0.5%–2%</code> від рахунку.</li>
        <li><strong>Стеля на день:</strong> скільки мінусів поспіль сьогодні — твоя стеля? Зазвичай <code>2–3</code> стопи — і закриваєш термінал до завтра.</li>
        <li><strong>Співвідношення:</strong> чи мета хоча б у <code>2–3</code> рази більша за ризик, щоб не годувати ринок дрібницею?</li>
        <li><strong>Комісії та ковзання:</strong> чи не з’їдять збори половину задуманого стопа на різкій свічці?</li>
        <li><strong>Голова:</strong> ти зараз рахуєш цифри чи вже в голові витрачаєш прибуток?</li>
      </ol>
      <p><span class="trading-detail-subheading">Головний орієнтир:</span> якщо при думці про спрацьовування стопа всередині все стискається — обсяг завеликий. Ріж його навпіл, доки дихання не стане рівним.</p>
    `
  };
  const leverageDetails = {
    ENG: `
      <p><span class="trading-detail-subheading">Words of the old-timer:</span> “Leverage is neither a gift nor free money. It is like a sharp razor: in skilled hands, shaving is easy, but if your hand slips, you will be covered in blood. The exchange can offer you <code>50x</code> or <code>100x</code>, but liquidation does not happen because the market has lost its mind—it happens because you put your own account on thin ice.”</p>
      <h3>Before the “Buy / Sell” button, check:</h3>
      <ol>
        <li><strong>Real risk, not the leverage number:</strong> how much of your deposit will you lose if the stop is triggered, rather than which leverage number flashes in the corner of the screen?</li>
        <li><strong>Room before liquidation:</strong> is liquidation farther away than your stop-loss and a normal volatility spike?</li>
        <li><strong>Spot or leverage:</strong> do you need borrowed funds here at all, if spot trading will not liquidate you on a single candle?</li>
        <li><strong>Funding and margin:</strong> could the funding rate eat your margin if you are stuck in the position for more than a couple of hours?</li>
        <li><strong>A cold calculation:</strong> did you use leverage for the trade mathematics or simply to “grow a small account faster”?</li>
      </ol>
      <p><span class="trading-detail-subheading">Main guideline:</span> high leverage leaves little room for mistakes and quickly turns an ordinary pullback into a wiped-out account.</p>
    `,
    RUS: `
      <p><span class="trading-detail-subheading">Слово старого:</span> «Плечо — не подарок и не бесплатные деньги. Это как острая бритва: в умелых руках бриться удобно, а чуть дрогнула рука — уже весь в крови. Биржа даст тебе и <code>50x</code>, и <code>100x</code>, но ликвидация наступает не потому, что рынок сошёл с ума, а потому, что ты сам поставил свой счёт на тонкий лёд».</p>
      <h3>Перед кнопкой «Купить / Продать» проверь:</h3>
      <ol>
        <li><strong>Реальный риск, а не цифра плеча:</strong> сколько ты теряешь от депозита при стопе, а не какое плечо моргает в углу экрана?</li>
        <li><strong>Запас до ликвидации:</strong> стоит ли ликвидация дальше твоего стоп-лосса и обычного шпиля волатильности?</li>
        <li><strong>Спот или плечо:</strong> нужен ли тебе здесь заём вообще, если на споте тебя не вынесет одной свечой?</li>
        <li><strong>Фандинг и маржа:</strong> не съест ли ставка финансирования маржу, если застрянешь в позиции дольше пары часов?</li>
        <li><strong>Холодный расчёт:</strong> ты взял плечо ради математики сделки или чтобы «разогнать мелочь побыстрее»?</li>
      </ol>
      <p><span class="trading-detail-subheading">Главный ориентир:</span> высокое плечо прощает мало ошибок и быстро превращает обычный откат в обнуление счёта.</p>
    `,
    UKR: `
      <p><span class="trading-detail-subheading">Слово старого:</span> «Плече — не подарунок і не безкоштовні гроші. Це як гостра бритва: у вправних руках голитися зручно, а трохи здригнулася рука — уже весь у крові. Біржа дасть тобі і <code>50x</code>, і <code>100x</code>, але ліквідація настає не тому, що ринок збожеволів, а тому, що ти сам поставив свій рахунок на тонкий лід».</p>
      <h3>Перед кнопкою «Купити / Продати» перевір:</h3>
      <ol>
        <li><strong>Реальний ризик, а не цифра плеча:</strong> скільки ти втратиш від депозиту при стопі, а не яке плече миготить у кутку екрана?</li>
        <li><strong>Запас до ліквідації:</strong> чи знаходиться ліквідація далі за твій стоп-лос і звичайний викид волатильності?</li>
        <li><strong>Спот чи плече:</strong> чи потрібна тобі тут позика взагалі, якщо на споті тебе не винесе однією свічкою?</li>
        <li><strong>Фандинг і маржа:</strong> чи не з’їсть ставка фінансування маржу, якщо ти застрягнеш у позиції довше ніж на пару годин?</li>
        <li><strong>Холодний розрахунок:</strong> ти взяв плече заради математики угоди чи щоб «розігнати дрібницю швидше»?</li>
      </ol>
      <p><span class="trading-detail-subheading">Головний орієнтир:</span> високе плече вибачає мало помилок і швидко перетворює звичайний відкат на обнулення рахунку.</p>
    `
  };
  const stopLossDetails = {
    ENG: `
      <p><span class="trading-detail-subheading">Words of the old-timer:</span> “It is shameful to make mistakes in the market only to those who have never traded. The shame is in failing to admit a mistake in time. A stop is not defeat—it is a ticket to the next round. Anyone who does not set a stop or moves it farther away with ‘maybe it will turn around’ will sooner or later give the market everything.”</p>
      <h3>Before the “Buy / Sell” button, check:</h3>
      <ol>
        <li><strong>The point where the idea is invalidated:</strong> where on the chart does it become clear that your scenario is broken, rather than simply “a little noise”?</li>
        <li><strong>Protection from noise:</strong> is the stop not placed directly at a level where others usually hunt for stop orders?</li>
        <li><strong>Set in advance:</strong> is the stop-loss already placed as an order, rather than being “in your head, to be closed manually”?</li>
        <li><strong>Untouchable:</strong> do you promise yourself not to move the stop farther into loss when the price approaches it?</li>
        <li><strong>Acceptance of the outcome:</strong> are you prepared to calmly accept this loss and move on without anger?</li>
      </ol>
      <p><span class="trading-detail-subheading">Main guideline:</span> place a stop where the idea is broken, not where the number simply looks prettier.</p>
    `,
    RUS: `
      <p><span class="trading-detail-subheading">Слово старого:</span> «Ошибаться на рынке стыдно только тем, кто ни разу не торговал. Стыдно не признать ошибку вовремя. Стоп — это не поражение, это билет на следующий раунд. Кто не ставит стоп или тянет его подальше “авось развернётся”, тот рано или поздно отдаёт рынку всё».</p>
      <h3>Перед кнопкой «Купить / Продать» проверь:</h3>
      <ol>
        <li><strong>Точка отмены идеи:</strong> где на графике становится ясно, что твой сценарий сломан, а не просто «немного пошумело»?</li>
        <li><strong>Защита от шума:</strong> не стоит ли стоп прямо на уровне, куда обычно залетают собрать чужие стопы?</li>
        <li><strong>Выставлен заранее:</strong> стоит ли стоп-лосс ордером уже сейчас, а не «в голове, закрою руками»?</li>
        <li><strong>Неприкасаемость:</strong> даёшь себе слово не двигать стоп дальше в минус, когда цена подходит к нему?</li>
        <li><strong>Принятие исхода:</strong> готов ли ты спокойно принять этот минус и пойти дальше без злости?</li>
      </ol>
      <p><span class="trading-detail-subheading">Главный ориентир:</span> стоп ставят там, где ломается идея, а не там, где цифра выглядит покрасивее.</p>
    `,
    UKR: `
      <p><span class="trading-detail-subheading">Слово старого:</span> «Помилятися на ринку соромно лише тим, хто жодного разу не торгував. Соромно не визнавати помилку вчасно. Стоп — це не поразка, це квиток у наступний раунд. Хто не ставить стоп або тягне його подалі «авось розвернеться», той рано чи пізно віддасть ринку все».</p>
      <h3>Перед кнопкою «Купити / Продати» перевір:</h3>
      <ol>
        <li><strong>Точка скасування ідеї:</strong> де на графіку стає ясно, що твій сценарій зламаний, а не просто «трохи пошуміло»?</li>
        <li><strong>Захист від шуму:</strong> чи не стоїть стоп прямо на рівні, куди зазвичай залітають збирати чужі стопи?</li>
        <li><strong>Виставлений завчасно:</strong> чи стоїть стоп-лос ордером уже зараз, а не «в голові, закрию руками»?</li>
        <li><strong>Недоторканність:</strong> чи даєш собі слово не рухати стоп далі в мінус, коли ціна наближається до нього?</li>
        <li><strong>Прийняття результату:</strong> чи готовий ти спокійно прийняти цей мінус і йти далі без злості?</li>
      </ol>
      <p><span class="trading-detail-subheading">Головний орієнтир:</span> стоп ставлять там, де ламається ідея, а не там, де цифра виглядає красивіше.</p>
    `
  };
  const psychologyDetails = {
    ENG: `
      <p><span class="trading-detail-subheading">Words of the old-timer:</span> “Your main enemy is not on the chart—it is in the mirror. When a green candle shoots up and an inner voice says, ‘everyone is riding it, but I am standing still,’ that is FOMO. When you take two stops in a row and immediately want to win it back, that is tilt. And when you already have a good profit but keep waiting for ‘just a little more’ and give it all back, that is greed. I have been through all three.”</p>
      <h3>Before the “Buy / Sell” button, check:</h3>
      <ol>
        <li><strong>FOMO:</strong> are you jumping aboard a departing train only out of fear of missing the move?</li>
        <li><strong>Tilt:</strong> are you entering a trade faster than usual to “get your money back” after a loss?</li>
        <li><strong>Greed:</strong> are you increasing your position size after a winning streak and imagining yourself invincible?</li>
        <li><strong>Physical state:</strong> are you angry, rushing, or tired of staring at the screen?</li>
        <li><strong>The right to pass:</strong> can you simply close the chart and say “today is not my day”?</li>
      </ol>
      <p><span class="trading-detail-subheading">Main guideline:</span> an entry made in anger or euphoria almost always turns out to be the worst one.</p>
    `,
    RUS: `
      <p><span class="trading-detail-subheading">Слово старого:</span> «Главный враг у тебя не на графике, а в зеркале. Когда улетает зелёная свеча и внутри свербит “все едут, а я стою” — это FOMO. Когда получил два стопа подряд и хочется прямо сейчас отыграться — это тильт. А когда уже есть хороший плюс, но ты всё ждёшь “ещё чуть-чуть” и отдаёшь его обратно — это жадность. Я через все три прошёл».</p>
      <h3>Перед кнопкой «Купить / Продать» проверь:</h3>
      <ol>
        <li><strong>FOMO:</strong> не прыгаешь ли ты в уходящий поезд только из страха упустить движение?</li>
        <li><strong>Тильт:</strong> не заходишь ли ты в сделку быстрее обычного, чтобы «вернуть своё» после минуса?</li>
        <li><strong>Жадность:</strong> не завышаешь ли объём после удачной серии, вообразив себя непобедимым?</li>
        <li><strong>Состояние тела:</strong> не злишься ли, не спешишь ли, не устал ли от экрана?</li>
        <li><strong>Право пропустить:</strong> можешь ли ты просто закрыть график и сказать «сегодня не мой день»?</li>
      </ol>
      <p><span class="trading-detail-subheading">Главный ориентир:</span> лучший вход в состоянии злости или эйфории почти всегда оказывается худшим.</p>
    `,
    UKR: `
      <p><span class="trading-detail-subheading">Слово старого:</span> «Головний ворог у тебе не на графіку, а в дзеркалі. Коли летить зелена свічка і всередині свербить “всі їдуть, а я стою” — це FOMO. Коли отримав два стопи поспіль і хочеться прямо зараз відігратися — це тільт. А коли вже є гарний плюс, але ти все чекаєш “ще трохи” і віддаєш його назад — це жадібність. Я через усі три пройшов».</p>
      <h3>Перед кнопкою «Купити / Продати» перевір:</h3>
      <ol>
        <li><strong>FOMO:</strong> чи не стрибаєш ти в потяг, що відходить, лише зі страху упустити рух?</li>
        <li><strong>Тільт:</strong> чи не заходиш ти в угоду швидше зазвичай, щоб «повернути своє» після мінусу?</li>
        <li><strong>Жадібність:</strong> чи не завищуєш ти обсяг після вдалої серії, уявивши себе непереможним?</li>
        <li><strong>Стан тіла:</strong> чи не злишся ти, чи не поспішаєш, чи не втомився від екрана?</li>
        <li><strong>Право пропустити:</strong> чи можеш ти просто закрити графік і сказати «сьогодні не мій день»?</li>
      </ol>
      <p><span class="trading-detail-subheading">Головний орієнтир:</span> найкращий вхід у стані злості чи ейфорії майже завжди виявляється найгіршим.</p>
    `
  };
  const antiPatternsDetails = {
    ENG: `
      <p><span class="trading-detail-subheading">Words of the old-timer:</span> “There are mistakes generations keep repeating. Averaging down a falling knife without a plan, entering the market without a chart marked up, chasing losses, clicking from boredom, and blindly repeating someone else’s signals are all tried-and-tested ways to slim down a deposit. Learn from other people’s bruises—you will have enough of your own.”</p>
      <h3>Before the “Buy / Sell” button, check:</h3>
      <ol>
        <li><strong>No ‘averaging down out of desperation’:</strong> are you adding to a falling position only because it hurts to realize the loss?</li>
        <li><strong>Not blindly following someone else’s advice:</strong> do you understand your own entry, stop, and target, rather than simply pressing a button because someone else did?</li>
        <li><strong>Not from boredom:</strong> is there a real setup that follows your rules, or are you just bored and doing nothing?</li>
        <li><strong>Not against an obvious flow:</strong> are you trying to stop a strong impulse on your own?</li>
        <li><strong>Not without an exit plan:</strong> do you know before entry where you will take profit and where you will take the loss?</li>
      </ol>
      <p><span class="trading-detail-subheading">Main guideline:</span> if a trade survives on hope rather than rules, it is no longer trading—it is guesswork.</p>
    `,
    RUS: `
      <p><span class="trading-detail-subheading">Слово старого:</span> «Есть грабли, на которые наступают поколениями. Усреднять падающий нож без плана, лезть в рынок без разметки, “догонять” убытки, кликать от скуки и повторять чужие сигналы с закрытыми глазами — всё это старые добрые способы похудеть депозитом. Учись на чужих синяках, своих хватит».</p>
      <h3>Перед кнопкой «Купить / Продать» проверь:</h3>
      <ol>
        <li><strong>Никакого «усреднения от безысходности»:</strong> не доливаешь ли ты в падающую позицию просто потому, что жалко фиксировать убыток?</li>
        <li><strong>Не вслепую по чужим подсказкам:</strong> понимаешь ли сам, где твой вход, стоп и цель, а не просто жмёшь кнопку за кем-то?</li>
        <li><strong>Не от скуки:</strong> есть ли реальный сетап по правилам или тебе просто скучно сидеть без дела?</li>
        <li><strong>Не против явного потока:</strong> не пытаешься ли ты в одиночку остановить сильный импульс?</li>
        <li><strong>Не без плана выхода:</strong> знаешь ли ещё до входа, где будешь фиксировать прибыль и где — убыток?</li>
      </ol>
      <p><span class="trading-detail-subheading">Главный ориентир:</span> если сделка держится на надежде, а не на правилах — это уже не трейдинг, а угадайка.</p>
    `,
    UKR: `
      <p><span class="trading-detail-subheading">Слово старого:</span> «Є граблі, на які наступають поколіннями. Усереднювати падаючий ніж без плану, лізти на ринок без розмітки, “доганяти” збитки, клікати від нудьги і повторювати чужі сигнали із заплющеними очима — усе це перевірені способи схудити депозитом. Вчися на чужих синцях, твоїх вистачить».</p>
      <h3>Перед кнопкою «Купити / Продати» перевір:</h3>
      <ol>
        <li><strong>Жодного «усереднення від безвиході»:</strong> чи не доливаєш ти в падаючу позицію просто тому, що шкода фіксувати збиток?</li>
        <li><strong>Не навпомацки за чужими підказками:</strong> чи розумієш ти сам, де твій вхід, стоп і ціль, а не просто натискаєш кнопку за кимось?</li>
        <li><strong>Не від нудьги:</strong> чи є реальний сетап за правилами, чи тобі просто нудно сидіти без справи?</li>
        <li><strong>Не проти явного потоку:</strong> чи не намагаєшся ти наодинці зупинити сильний імпульс?</li>
        <li><strong>Не без плану виходу:</strong> чи знаєш ти ще до входу, де фіксуватимеш прибуток і де — збиток?</li>
      </ol>
      <p><span class="trading-detail-subheading">Головний орієнтир:</span> якщо угода тримається на надії, а не на правилах — це вже не трейдинг, а вгадування.</p>
    `
  };
  const tradeJournalDetails = {
    ENG: `
      <p><span class="trading-detail-subheading">Words of the old-timer:</span> “Human memory is tricky: it remembers successes vividly and smooths over failures so they do not hurt. Without a journal, in a month you will think you are trading systematically, while in reality you are just pulling the levers. Record trades honestly—numbers will quickly show where you are doing well and where you are hurting yourself.”</p>
      <h3>Before the “Buy / Sell” button, check:</h3>
      <ol>
        <li><strong>The reason for entry:</strong> can you write in two lines why you are opening the trade exactly here?</li>
        <li><strong>Following your rules:</strong> are you entering according to your plan, rather than breaking it for an “exception”?</li>
        <li><strong>Reviewing past experience:</strong> before the session, did you review your recent mistakes so you do not repeat them again?</li>
        <li><strong>Honesty with yourself:</strong> are you ready to record both a foolish entry and a rule violation in the journal without excuses?</li>
        <li><strong>Long-term perspective:</strong> are you ready to evaluate yourself not from one candle, but across a series of dozens of trades?</li>
      </ol>
      <p><span class="trading-detail-subheading">Main guideline:</span> discipline means doing what you decided with a cool head, even after your mood has changed.</p>
    `,
    RUS: `
      <p><span class="trading-detail-subheading">Слово старого:</span> «Память у человека хитрая: удачи она помнит ярко, а провалы сглаживает, чтобы не было больно. Без журнала ты через месяц будешь думать, что торгуешь по системе, хотя на деле просто дёргаешь рычаги. Записывай сделки честно — цифры быстро покажут, где ты молодец, а где сам себе вредишь».</p>
      <h3>Перед кнопкой «Купить / Продать» проверь:</h3>
      <ol>
        <li><strong>Причина входа:</strong> сможешь ли ты в двух строках записать, почему именно здесь открываешь сделку?</li>
        <li><strong>Соблюдение правил:</strong> входишь ли ты по своему плану, а не нарушаешь его ради «исключения»?</li>
        <li><strong>Разбор прошлого опыта:</strong> посмотрел ли ты перед сессией свои последние ошибки, чтобы не повторить их снова?</li>
        <li><strong>Честность к себе:</strong> готов ли ты записать в дневник и глупый вход, и нарушение лимита без отговорок?</li>
        <li><strong>Дистанция:</strong> готов ли ты оценивать себя не по одной свече, а по серии из десятков сделок?</li>
      </ol>
      <p><span class="trading-detail-subheading">Главный ориентир:</span> дисциплина — это когда делаешь то, что решил на холодную голову, даже когда настроение уже поменялось.</p>
    `,
    UKR: `
      <p><span class="trading-detail-subheading">Слово старого:</span> «Памʼять у людини хитра: успіхи вона памʼятає яскраво, а невдачі згладжує, щоб не було боляче. Без журналу за місяць ти будеш думати, що торгуєш за системою, хоча насправді просто дергаєш важелі. Записуй угоди чесно — цифри швидко покажуть, де ти молодець, а де шкодиш собі сам».</p>
      <h3>Перед кнопкою «Купити / Продати» перевір:</h3>
      <ol>
        <li><strong>Причина входу:</strong> чи зможеш ти в двох рядках записати, чому саме тут відкриваєш угоду?</li>
        <li><strong>Дотримання правил:</strong> чи входиш ти за своїм планом, а не порушуєш його ради «винятку»?</li>
        <li><strong>Розбір минулого досвіду:</strong> чи переглянув ти перед сесією свої останні помилки, щоб не повторити їх знову?</li>
        <li><strong>Чесність із собою:</strong> чи готовий ти записати в щоденник і дурний вхід, і порушення ліміту без відмовок?</li>
        <li><strong>Дистанція:</strong> чи готовий ти оцінювати себе не за однією свічкою, а за серією з десятків угод?</li>
      </ol>
      <p><span class="trading-detail-subheading">Головний орієнтир:</span> дисципліна — це коли робиш те, що вирішив із холодною головою, навіть коли настрій уже змінився.</p>
    `
  };

  const detailPage = document.getElementById('detail-page');
  const detailTitle = document.getElementById('detail-title');
  const detailBody = document.getElementById('detail-body');
  const cheatsheet = document.getElementById('cheatsheet');
  const detailBack = document.getElementById('detail-back-btn');
  const placeholders = {
    ENG: 'Section content coming soon.',
    RUS: 'Содержимое раздела появится позже.',
    UKR: 'Матеріали розділу з’являться незабаром.'
  };

  if (detailTitle) detailTitle.textContent = labels[topicIndex];
  if (detailBack) detailBack.textContent = lang === 'ENG' ? '← BACK' : '← НАЗАД';
  if (detailBody) {
    const content = topicIndex === 0
      ? positionSizingDetails[lang] || positionSizingDetails.ENG
      : topicIndex === 1
        ? leverageDetails[lang] || leverageDetails.ENG
        : topicIndex === 2
          ? stopLossDetails[lang] || stopLossDetails.ENG
          : topicIndex === 3
            ? psychologyDetails[lang] || psychologyDetails.ENG
            : topicIndex === 4
              ? antiPatternsDetails[lang] || antiPatternsDetails.ENG
              : topicIndex === 5
                ? tradeJournalDetails[lang] || tradeJournalDetails.ENG
                : `<p class="safety-topic-detail-placeholder">${placeholders[lang] || placeholders.ENG}</p>`;
    detailBody.innerHTML = `
      <div class="trading-style-detail-card safety-topic-detail-card" aria-label="${labels[topicIndex]}">
        ${topicIndex >= 0 && topicIndex <= 5
          ? `<div class="trading-detail-scroll"><article class="trading-detail-notes">${content}</article></div>`
          : content}
      </div>`;
  }

  detailPage?.classList.remove(
    'detail-subpage--analytics',
    'detail-subpage--screeners',
    'detail-subpage--trading-magenta',
    'detail-subpage--trading-yellow',
    'detail-subpage--trading-blue',
    'detail-subpage--trading-green'
  );
  detailPage?.classList.add('detail-subpage--trading-green');
  cheatsheet?.classList.remove('active');
  if (detailPage) {
    detailPage.style.display = 'flex';
    requestAnimationFrame(() => detailPage.classList.add('active'));
  }

  window.currentDetailSection = 'cheatsheet';
  window.detailOrigin = 'safetyTopics';
  window.safetyTopicDetailOpen = true;
  window.safetyTopicDetailIndex = topicIndex;
  window.tradingStyleDetailOpen = false;
  window.tradingStyleDetailIndex = null;
  window.popularStrategyDetailOpen = false;
  window.popularStrategyDetailIndex = null;
  window.cheatDetailOpenedFrom = null;
};

window.openCheatSheetCategory = function (category) {
  const categoryText = {
    rules: 'cheatsheetRules',
    tradingStyles: 'cheatsheetTradingStyles',
    strategies: 'cheatsheetStrategies',
    safety: 'cheatsheetSafety'
  };
  const labelIds = {
    rules: 'cheatsheet-rules-label',
    tradingStyles: 'cheatsheet-trading-styles-label',
    strategies: 'cheatsheet-strategies-label',
    safety: 'cheatsheet-safety-label'
  };
  const title = document.getElementById('cheatsheet-title-text');
  const content = document.getElementById('cheatsheet-content');
  const label = document.getElementById(labelIds[category]);
  const container = document.getElementById('cheatsheet-cards-container');
  const placeholder = document.getElementById('cheatsheet-placeholder');
  const menu = document.getElementById('cheatsheet-category-grid');
  const page = document.getElementById('cheatsheet');
  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  if (!categoryText[category] || !label || !content || !menu) return;

  if (title) title.textContent = label.textContent;
  content.dataset.category = category;
  page?.classList.add('cheatsheet-category-open');
  if (category === 'rules') {
    container?.classList.remove('trading-styles-grid');
    container?.classList.remove('popular-strategies-grid');
    container?.classList.remove('safety-topics-grid');
    if (container) container.hidden = false;
    if (placeholder) placeholder.hidden = true;
    window.renderRulesSectionsGrid();
  } else if (category === 'tradingStyles') {
    if (container) container.hidden = false;
    if (placeholder) placeholder.hidden = true;
    window.renderTradingStylesGrid();
  } else if (category === 'strategies') {
    if (container) {
      container.hidden = false;
      container.classList.remove('trading-styles-grid');
      container.classList.remove('popular-strategies-grid');
    }
    if (placeholder) placeholder.hidden = true;
    window.renderPopularStrategiesGrid();
  } else if (category === 'safety') {
    if (container) container.hidden = false;
    if (placeholder) placeholder.hidden = true;
    window.renderSafetyTopicsGrid();
  } else {
    container?.classList.remove('trading-styles-grid');
    container?.classList.remove('popular-strategies-grid');
    if (container) container.hidden = true;
    if (placeholder) {
      placeholder.textContent = lang === 'RUS'
        ? 'Скоро'
        : lang === 'UKR'
          ? 'Незабаром'
          : 'Coming soon';
      placeholder.hidden = false;
    }
  }
  if (menu) menu.classList.add('hidden');
  if (content) content.classList.add('active');
};

window.closeCheatSheetCategory = function () {
  const menu = document.getElementById('cheatsheet-category-grid');
  const content = document.getElementById('cheatsheet-content');
  const title = document.getElementById('cheatsheet-title-text');
  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const titleByLanguage = {
    ENG: 'Cheat Sheet',
    RUS: 'Шпаргалка',
    UKR: 'Шпаргалка'
  };
  const container = document.getElementById('cheatsheet-cards-container');
  const placeholder = document.getElementById('cheatsheet-placeholder');
  const page = document.getElementById('cheatsheet');
  if (content) content.classList.remove('active');
  if (menu) menu.classList.remove('hidden');
  if (title) title.textContent = titleByLanguage[lang] || titleByLanguage.ENG;
  if (content) delete content.dataset.category;
  if (container) container.hidden = false;
  if (container) container.classList.remove('trading-styles-grid');
  if (container) container.classList.remove('popular-strategies-grid');
  if (container) container.classList.remove('safety-topics-grid');
  if (container) container.classList.remove('rules-sections-grid');
  if (placeholder) placeholder.hidden = true;
  if (page) page.classList.remove('cheatsheet-category-open');
};

window.handleCheatSheetBack = function () {
  const content = document.getElementById('cheatsheet-content');
  if (content && content.classList.contains('active')) {
    window.closeCheatSheetCategory();
  } else {
    window.showPage('home');
  }
};

window.openCheatDetail = function (index, origin = 'cheatsheet', returnToIndex = 1) {
  const topic = terminologyTopics[index];
  if (!topic) return;

  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  const title = topic.title[lang] || topic.title.ENG;
  const detailTitle = document.getElementById('detail-title');
  const detailBody = document.getElementById('detail-body');

  if (detailTitle) detailTitle.textContent = title;
  if (detailBody) detailBody.innerHTML = buildCheatSheetDetail(topic, lang);

  const detailPage = document.getElementById('detail-page');
  detailPage.classList.toggle('detail-subpage--analytics', origin === 'analytics');
  detailPage.classList.remove('detail-subpage--screeners');
  const cheatsheet = document.getElementById('cheatsheet');
  if (cheatsheet) cheatsheet.classList.remove('active');
  if (detailPage) {
    detailPage.style.display = 'flex';
    requestAnimationFrame(() => detailPage.classList.add('active'));
  }

  window.currentDetailSection = origin;
  window.currentDetailIndex = index + 1;
  window.detailOrigin = origin;
  window.cheatDetailOpenedFrom = origin;
  window.cheatDetailReturnIndex = origin === 'analytics' ? returnToIndex : null;
};

window.showDetail = function (section, itemIndex) {
  window.currentDetailSection = section;
  window.detailOrigin = section;
  window.currentDetailIndex = itemIndex;
  window.cheatDetailOpenedFrom = null;
  const config = detailConfig[section];
  if (!config) return;

  const item = config.items[itemIndex - 1];
  if (!item) return;

  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  
  let label = config.label;
  if (lang === 'ENG') label = config.labelEng;
  if (lang === 'UKR') label = config.labelUkr;

  let itemTitle = item.title;
  if (lang === 'ENG' && item.titleEng) itemTitle = item.titleEng;
  if (lang === 'UKR' && item.titleUkr) itemTitle = item.titleUkr;
  if (lang === 'RUS' && item.titleRus) itemTitle = item.titleRus;

  renderDetailTitle(document.getElementById('detail-title'), label, itemTitle, section, itemIndex, lang);
const detailBodyEl = document.getElementById('detail-body');

detailBodyEl.innerHTML = buildDetailBody(section, itemIndex, item, lang);
  // Ensure newly inserted detail content is localized (covers templates/iframes inserted dynamically)
  try { window.selectLanguage(localStorage.getItem('selectedLanguage') || lang); } catch (e) { /* ignore */ }

  document.getElementById(section).classList.remove('active');
  const detailPage = document.getElementById('detail-page');
  detailPage.classList.toggle('detail-subpage--analytics', section === 'analytics');
  detailPage.classList.toggle('detail-subpage--screeners', section === 'screeners');
  detailPage.style.display = 'flex';
  setTimeout(() => {
    document.getElementById(section).style.display = 'none';
    detailPage.classList.add('active');
  }, 100);
};

window.closeDetail = function () {
  const returnToAnalyticsIndex = window.cheatDetailOpenedFrom === 'analytics'
    ? window.cheatDetailReturnIndex || 1
    : null;
  const detailPage = document.getElementById('detail-page');
  detailPage.classList.remove('active');

  setTimeout(() => {
    detailPage.style.display = 'none';
    detailPage.classList.remove(
      'detail-subpage--trading-magenta',
      'detail-subpage--trading-yellow',
      'detail-subpage--trading-blue',
      'detail-subpage--trading-green'
    );
    if (returnToAnalyticsIndex) {
      window.showDetail('analytics', returnToAnalyticsIndex);
      return;
    }

    if (window.rulesMechanicsDetailOpen) {
      window.rulesMechanicsDetailOpen = false;
      window.rulesMechanicsDetailIndex = null;
      window.rulesSectionDetailOpen = false;
      window.rulesSectionDetailIndex = null;
      window.showPage('cheatsheet');
      requestAnimationFrame(() => {
        window.openCheatSheetCategory('rules');
        window.openRulesSectionDetail(2);
      });
      return;
    }

    if (window.rulesTerminologyDetailOpen) {
      window.rulesTerminologyDetailOpen = false;
      window.rulesSectionDetailOpen = false;
      window.rulesSectionDetailIndex = null;
      window.showPage('cheatsheet');
      requestAnimationFrame(() => {
        window.openCheatSheetCategory('rules');
        window.openRulesSectionDetail(0);
      });
      return;
    }

    if (window.rulesIndicatorsDetailOpen) {
      window.rulesIndicatorsDetailOpen = false;
      window.rulesTerminologyDetailOpen = false;
      window.rulesSectionDetailOpen = false;
      window.rulesSectionDetailIndex = null;
      window.showPage('cheatsheet');
      requestAnimationFrame(() => {
        window.openCheatSheetCategory('rules');
        window.openRulesSectionDetail(1);
      });
      return;
    }

    if (window.rulesSectionDetailOpen) {
      window.rulesSectionDetailOpen = false;
      window.rulesSectionDetailIndex = null;
      window.showPage('cheatsheet');
      requestAnimationFrame(() => {
        window.openCheatSheetCategory('rules');
      });
      return;
    }

    if (window.tradingStyleDetailOpen) {
      window.tradingStyleDetailOpen = false;
      window.tradingStyleDetailIndex = null;
      window.showPage('cheatsheet');
      requestAnimationFrame(() => {
        window.openCheatSheetCategory('tradingStyles');
      });
      return;
    }

    if (window.popularStrategyDetailOpen) {
      window.popularStrategyDetailOpen = false;
      window.popularStrategyDetailIndex = null;
      window.showPage('cheatsheet');
      requestAnimationFrame(() => {
        window.openCheatSheetCategory('strategies');
      });
      return;
    }

    if (window.safetyTopicDetailOpen) {
      window.safetyTopicDetailOpen = false;
      window.safetyTopicDetailIndex = null;
      window.showPage('cheatsheet');
      requestAnimationFrame(() => {
        window.openCheatSheetCategory('safety');
      });
      return;
    }

    window.showPage(window.currentDetailSection || 'analytics');
  }, 300);
};

window.requestSMCAnalysis = async function requestSMCAnalysis() {
    // 1. Получаем элементы интерфейса
    const btnScan = document.getElementById('btn-run-scan');
    const statusText = document.getElementById('scan-status');
    const longsList = document.getElementById('smc-longs-list');
    const shortsList = document.getElementById('smc-shorts-list');

    // 2. Собираем актуальные значения фильтров, введенные пользователем
    const scanSettings = {
        timeframe: document.getElementById('scan-timeframe').value,
        min_volume: parseFloat(document.getElementById('scan-volume').value) || 50000000,
        min_change: parseFloat(document.getElementById('scan-change').value) || 2.0,
        structure_window: parseInt(document.getElementById('scan-window').value) || 10
    };

    // Translations setup
    const langCode = localStorage.getItem('selectedLanguage') || 'ENG';
    const langData = {
        'ENG': { analyzing: 'ANALYZING...', analyzingTf: 'Connecting to Binance, scanning timeframe', scanWait: 'Scanning...', complete: 'Analysis completed successfully!', noCoins: 'No coins', errServer: 'Server Error', errAnalysis: 'Analysis Error:', errFetch: 'Failed to fetch data. See console.', err: 'Error', runBtn: 'RUN ANALYSIS' },
        'RUS': { analyzing: 'АНАЛИЗИРУЮ...', analyzingTf: 'Подключаюсь к Binance, сканирую таймфрейм', scanWait: 'Сканирование...', complete: 'Анализ завершен успешно!', noCoins: 'Монеты не найдены', errServer: 'Ошибка сервера:', errAnalysis: 'Ошибка анализа:', errFetch: 'Не удалось получить данные. Проверьте консоль.', err: 'Ошибка', runBtn: 'ЗАПУСТИТЬ АНАЛИЗ' },
        'UKR': { analyzing: 'АНАЛІЗУЮ...', analyzingTf: 'Підключаюся до Binance, сканую таймфрейм', scanWait: 'Сканування...', complete: 'Аналіз успішно завершено!', noCoins: 'Монети не знайдено', errServer: 'Помилка сервера:', errAnalysis: 'Помилка аналізу:', errFetch: 'Не вдалося отримати дані. Перевірте консоль.', err: 'Помилка', runBtn: 'ЗАПУСТИТИ АНАЛІЗ' }
    };
    const t = langData[langCode] || langData['ENG'];

    // 3. Визуализируем загрузку
    btnScan.disabled = true;
    btnScan.innerText = t.analyzing;
    statusText.style.display = "block";
    statusText.innerText = `${t.analyzingTf} ${scanSettings.timeframe}...`;
    
    longsList.innerText = t.scanWait;
    shortsList.innerText = t.scanWait;

    try {
        // 4. Отправляем запрос в нашу Python Netlify Function
        const endpoint = window.location.hostname === 'localhost' 
            ? 'http://localhost:5174/.netlify/functions/smc-scan'
            : '/.netlify/functions/smc-scan';
        
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(scanSettings)
        });

        if (!response.ok) throw new Error(`${t.errServer} ${response.status}`);

        const data = await response.json();

        if (data.success) {
            statusText.innerText = t.complete;
            
            // Выводим списки монет (если они пустые — пишем "Нет монет")
            longsList.innerHTML = data.longs.length > 0 
                ? data.longs.map(coin => `<span class="coin-tag tag-long">${coin}</span>`).join(' ')
                : t.noCoins;

            shortsList.innerHTML = data.shorts.length > 0 
                ? data.shorts.map(coin => `<span class="coin-tag tag-short">${coin}</span>`).join(' ')
                : t.noCoins;
        } else {
            statusText.innerText = `${t.errAnalysis} ${data.error}`;
        }
    } catch (error) {
        console.error("SMC Scanner Error:", error);
        statusText.innerText = t.errFetch;
        longsList.innerText = t.err;
        shortsList.innerText = t.err;
    } finally {
        // 5. Возвращаем кнопку в исходное состояние
        btnScan.disabled = false;
        btnScan.innerText = document.getElementById('btn-run-scan')?.getAttribute('data-default') || t.runBtn;
    }
};

window.requestTop15Screener = async function requestTop15Screener() {
    const btnScan = document.getElementById('btn-run-top15');
    const statusText = document.getElementById('top15-status');
    const resultsBody = document.getElementById('top15-results-body');

    if (!btnScan || !statusText || !resultsBody) return;

    const langCode = localStorage.getItem('selectedLanguage') || 'ENG';
    const top15Lang = {
        ENG: {
            scanning: 'SCANNING...',
            loading: 'Loading data...',
            collecting: 'Collecting Binance Futures data...',
            empty: 'No pairs match the current filters.',
            error: 'Binance Futures data loading error.',
            done: (count) => `Found ${count} pairs. Ranked by combined score.`
        },
        RUS: {
            scanning: 'СКАНИРУЮ...',
            loading: 'Загрузка данных...',
            collecting: 'Собираю данные Binance Futures...',
            empty: 'По текущим фильтрам подходящих пар нет.',
            error: 'Ошибка загрузки данных Binance Futures.',
            done: (count) => `Найдено ${count} пар. Отображены по суммарному рангу.`
        },
        UKR: {
            scanning: 'СКАНУЮ...',
            loading: 'Завантаження даних...',
            collecting: 'Збираю дані Binance Futures...',
            empty: 'За поточними фільтрами підходящих пар немає.',
            error: 'Помилка завантаження даних Binance Futures.',
            done: (count) => `Знайдено ${count} пар. Відображено за сумарним рангом.`
        }
    };
    const t = top15Lang[langCode] || top15Lang.ENG;

    const minVolume = parseFloat(document.getElementById('top15-volume').value) || 50000000;
    const minChange = parseFloat(document.getElementById('top15-change').value) || 2;
    const minTrades = parseFloat(document.getElementById('top15-trades').value) || 500000;

    btnScan.disabled = true;
    btnScan.innerText = t.scanning;
    statusText.style.display = 'block';
    statusText.innerText = t.collecting;
    resultsBody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:18px; color:#94a3b8;">${t.loading}</td></tr>`;

    try {
        const response = await fetch('https://fapi.binance.com/fapi/v1/ticker/24hr', {
            headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error('Invalid Binance response');

        const filtered = data.filter((item) => {
            if (!item?.symbol || !String(item.symbol).endsWith('USDT')) return false;
            const volume = parseFloat(item.quoteVolume || 0);
            const change = Math.abs(parseFloat(item.priceChangePercent || 0));
            const trades = parseFloat(item.count || 0);
            return volume >= minVolume && change >= minChange && trades >= minTrades;
        });

        const volumeRankMap = new Map();
        [...filtered].sort((a, b) => parseFloat(b.quoteVolume || 0) - parseFloat(a.quoteVolume || 0))
            .forEach((item, index) => volumeRankMap.set(item.symbol, index + 1));

        const tradesRankMap = new Map();
        [...filtered].sort((a, b) => parseFloat(b.count || 0) - parseFloat(a.count || 0))
            .forEach((item, index) => tradesRankMap.set(item.symbol, index + 1));

        const changeRankMap = new Map();
        [...filtered].sort((a, b) => Math.abs(parseFloat(b.priceChangePercent || 0)) - Math.abs(parseFloat(a.priceChangePercent || 0)))
            .forEach((item, index) => changeRankMap.set(item.symbol, index + 1));

        const scored = filtered.map((item) => {
            const symbol = String(item.symbol);
            const volume = parseFloat(item.quoteVolume || 0);
            const change = parseFloat(item.priceChangePercent || 0);
            const trades = parseFloat(item.count || 0);
            return {
                symbol,
                volume,
                trades,
                change,
                volumeRank: volumeRankMap.get(symbol) || 0,
                tradesRank: tradesRankMap.get(symbol) || 0,
                changeRank: changeRankMap.get(symbol) || 0,
                totalRank: (volumeRankMap.get(symbol) || 0) + (tradesRankMap.get(symbol) || 0) + (changeRankMap.get(symbol) || 0)
            };
        });

        const sorted = scored.sort((a, b) => a.totalRank - b.totalRank || a.volumeRank - b.volumeRank || a.tradesRank - b.tradesRank || a.changeRank - b.changeRank);
        const top15 = sorted.slice(0, 15);

        if (top15.length === 0) {
            resultsBody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:18px; color:#94a3b8;">${t.empty}</td></tr>`;
            statusText.innerText = t.empty;
            return;
        }

        const rows = top15.map((row, index) => {
            const volumeDisplay = row.volume.toLocaleString('ru-RU');
            const tradesDisplay = row.trades.toLocaleString('ru-RU');
            const changeDisplay = `${row.change >= 0 ? '+' : ''}${row.change.toFixed(2)}%`;
            return `
                <tr style="border-top: 1px solid rgba(148,163,184,0.16);">
                    <td style="padding: 10px 8px; text-align: center; color: #f8fafc;">${index + 1}</td>
                    <td style="padding: 10px 8px; color: #00ff88; font-weight: 700;">${row.symbol}</td>
                    <td style="padding: 10px 8px; color: #f8fafc;">${volumeDisplay}</td>
                    <td style="padding: 10px 8px; text-align: center; color: #f8fafc;">${row.volumeRank}</td>
                    <td style="padding: 10px 8px; color: #f8fafc;">${tradesDisplay}</td>
                    <td style="padding: 10px 8px; text-align: center; color: #f8fafc;">${row.tradesRank}</td>
                    <td style="padding: 10px 8px; color: ${row.change >= 0 ? '#22c55e' : '#ef4444'};">${changeDisplay}</td>
                    <td style="padding: 10px 8px; text-align: center; color: #f8fafc;">${row.changeRank}</td>
                    <td style="padding: 10px 8px; text-align: center; color: #00ff88; font-weight: 700;">${row.totalRank}</td>
                </tr>`;
        }).join('');

        resultsBody.innerHTML = rows;
        statusText.innerText = t.done(top15.length);
    } catch (error) {
        console.error('Top-15 screener error:', error);
        statusText.innerText = t.error;
        resultsBody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:18px; color:#ef4444;">${t.error}</td></tr>`;
    } finally {
        btnScan.disabled = false;
        btnScan.innerText = btnScan.getAttribute('data-default') || 'START';
    }
};

// Build detail page body content
function buildDetailBody(section, index, item, lang = 'ENG') {
  const sectionColors = {
    analytics: '#00ff88',
    cheatsheet: '#7dd3fc'
  };
  const color = sectionColors[section] || '#00ff88';

if (section === 'screeners' && index === 6) {
    const text = getDerivativesText(lang);
    setTimeout(() => initDerivativesBoard(), 50);
    return `
      <div id="drv-board" class="drv-board">
        <div class="drv-top-bar">
          <div class="drv-filters">
            <input id="drv-search" type="text" placeholder="${text.searchPlaceholder}" />
            <select id="drv-funding-filter">
              <option value="all">${text.filterAll}</option>
              <option value="positive">${text.filterPositive}</option>
              <option value="negative">${text.filterNegative}</option>
            </select>
          </div>
          <div class="drv-actions">
            <button id="drv-refresh" type="button">${text.refresh}</button>
            <button id="drv-help-btn" type="button" title="${text.helpTitle}" aria-label="${text.helpTitle}">i</button>
          </div>
        </div>

        <div id="drv-summary" class="drv-summary">
          <div class="drv-stat-card">
            <span class="drv-stat-label">${text.summaryOi}</span>
            <strong id="drv-sum-oi" class="drv-stat-value">—</strong>
          </div>
          <div class="drv-stat-card">
            <span class="drv-stat-label">${text.summaryVolume}</span>
            <strong id="drv-sum-vol" class="drv-stat-value">—</strong>
          </div>
          <div class="drv-stat-card">
            <span class="drv-stat-label">${text.summaryFunding}</span>
            <strong id="drv-sum-funding" class="drv-stat-value">—</strong>
          </div>
          <div class="drv-stat-card">
            <span class="drv-stat-label">${text.summaryLongShort}</span>
            <strong id="drv-sum-ls" class="drv-stat-value">—</strong>
          </div>
        </div>

        <div class="drv-table-wrap">
          <table class="drv-table">
            <thead>
              <tr>
                <th class="drv-sort-th" data-sort="ticker">${text.sort.ticker}</th>
                <th class="drv-sort-th" data-sort="price">${text.sort.price}</th>
                <th class="drv-sort-th" data-sort="funding">${text.sort.funding}</th>
                <th class="drv-sort-th" data-sort="oi">${text.sort.oi}</th>
                <th class="drv-sort-th" data-sort="vol">${text.sort.vol}</th>
                <th class="drv-sort-th" data-sort="long">${text.sort.long}</th>
              </tr>
            </thead>
            <tbody id="drv-tbody">
              <tr>
                <td colspan="6" class="drv-empty">${text.loading}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div id="drv-detail-box" class="drv-detail-box">
          <div class="drv-detail-header">
            <span id="drv-detail-title">${text.selectAsset}</span>
            <span id="drv-updated-at" class="drv-updated-at"></span>
          </div>
          <div id="drv-detail-content" class="drv-detail-content"></div>
        </div>
      </div>
    `;
  }

  if (section === 'screeners' && index === 5) {
    const screenerText = NTS_UI_TRANSLATIONS[lang] || NTS_UI_TRANSLATIONS.RUS;
    setTimeout(() => initNewTokensScreener(), 50);
    return `
      <div id="nts-app" style="display:flex; flex-direction:column; gap:16px; color:#e6fff2;">
        <div id="nts-chains" style="display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:14px;">
              <button class="nts-chain-btn active" data-chain="solana">Solana</button>
              <button class="nts-chain-btn" data-chain="eth">Ethereum</button>
              <button class="nts-chain-btn" data-chain="base">Base</button>
              <button class="nts-chain-btn" data-chain="bsc">BSC</button>
              <button class="nts-chain-btn" data-chain="ton">TON</button>
              <button class="nts-chain-btn" data-chain="arbitrum">Arbitrum</button>
              <button id="nts-help-btn" class="nts-help-btn" type="button" aria-haspopup="dialog">i</button>
            </div>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap:10px; padding:12px; border-radius:10px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08);">
          <label style="display:flex; flex-direction:column; gap:4px; font-size:12px;">
            ${screenerText.minLiquidity}
            <input id="nts-min-liq" type="number" value="1000" min="0" step="500" style="padding:6px 8px; border-radius:6px; background:#111; color:#fff; border:1px solid #333;">
          </label>
          <label style="display:flex; flex-direction:column; gap:4px; font-size:12px;">
            ${screenerText.maxAge}
            <input id="nts-max-age" type="number" value="1440" min="1" step="10" style="padding:6px 8px; border-radius:6px; background:#111; color:#fff; border:1px solid #333;">
          </label>
          <label style="display:flex; flex-direction:column; gap:4px; font-size:12px;">
            ${screenerText.minVolume}
            <input id="nts-min-vol5" type="number" value="0" min="0" step="100" style="padding:6px 8px; border-radius:6px; background:#111; color:#fff; border:1px solid #333;">
          </label>
          <label style="display:flex; flex-direction:column; gap:4px; font-size:12px;">
            ${screenerText.search}
            <input id="nts-search" type="text" placeholder="${screenerText.searchPlaceholder}" style="padding:6px 8px; border-radius:6px; background:#111; color:#fff; border:1px solid #333;">
          </label>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:16px; align-items:center; font-size:13px;">
          <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
            <input id="nts-only-socials" type="checkbox"> ${screenerText.onlySocials}
          </label>
          <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
            <input id="nts-more-buys" type="checkbox"> ${screenerText.moreBuys}
          </label>
          <button id="nts-refresh" type="button" style="margin-left:auto; padding:6px 14px; border-radius:6px; border:1px solid #00ff88; background:rgba(0,255,136,0.12); color:#00ff88; cursor:pointer;">
            ${screenerText.refresh}
          </button>
        </div>

        <div style="overflow-x:auto; border:1px solid rgba(255,255,255,0.08); border-radius:10px; max-height:340px;">
          <table style="width:100%; border-collapse:collapse; font-size:13px; text-align:left;">
           <thead style="position:sticky; top:0; background:#0d1411; color:#00ff88; user-select:none;">
              <tr>
                <th style="padding:10px;">${screenerText.table.pair}</th>
                <th class="nts-sort-th" data-sort="age" style="padding:10px; cursor:pointer;">${screenerText.sort.age} ▲</th>
                <th class="nts-sort-th" data-sort="price" style="padding:10px; cursor:pointer;">${screenerText.sort.price}</th>
                <th class="nts-sort-th" data-sort="liq" style="padding:10px; cursor:pointer;">${screenerText.sort.liq}</th>
                <th class="nts-sort-th" data-sort="vol5" style="padding:10px; cursor:pointer;">${screenerText.sort.vol5}</th>
                <th class="nts-sort-th" data-sort="buys" style="padding:10px; cursor:pointer;">${screenerText.sort.buys}</th>
                <th style="padding:10px;">${screenerText.table.socials}</th>
              </tr>
            </thead>
            <tbody id="nts-tbody">
              <tr><td colspan="7" style="padding:16px; text-align:center;">${screenerText.initialLoading}</td></tr>
            </tbody>
          </table>
        </div>

        <div id="nts-chart-box" style="border:1px solid rgba(0,255,136,0.2); border-radius:10px; padding:12px; background:#090d0b;">
          <div id="nts-chart-title" style="font-size:13px; color:#00ff88; margin-bottom:8px;">
            ${screenerText.chartPrompt}
          </div>
          <iframe id="nts-dextools-frame" title="${screenerText.chartFrameTitle}" width="100%" height="420" style="border:0; border-radius:8px; background:#000;" src=""></iframe>
        </div>

        <div id="nts-help-modal" class="nts-help-modal" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="nts-help-title">
          <div class="nts-help-dialog">
            <div class="nts-help-heading">
              <h3 id="nts-help-title"></h3>
              <button id="nts-help-close" type="button" class="nts-help-close" aria-label="Close">×</button>
            </div>
            <div id="nts-help-content" class="nts-help-content"></div>
          </div>
        </div>
      </div>
    `;
  }
  if (section === 'cheatsheet') {
    const topic = terminologyTopics[index - 1];
    if (!topic) return '<p>Topic not found.</p>';
    return buildCheatSheetDetail(topic, lang || 'ENG');
  }

  if (section === 'analytics' && index === 1) {
    return `
      <div style="width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box; height: 100%;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; width: 100%; margin: 0; height: 100%;">
          <iframe src="/fear-greed-terminal.html" width="100%" style="height: 100%; min-height: 100%; display: block; border-radius: 14px;" frameborder="0"></iframe>
        </div>
      </div>
    `;
  }

  if (section === 'analytics' && index === 2) {
    const title = lang === 'ENG' ? '🛰️ CryptoStatix PRO: Social Signal Terminal v10.0' : '🛰️ CryptoStatix PRO: Social Signal Terminal v10.0'; // Same for both
    const intro = lang === 'ENG' 
      ? 'CryptoStatix PRO is an interactive analytical tool designed to visualize market dominance and short-term momentum of cryptocurrency assets. The terminal combines market share data from major exchanges with real-time volatility metrics and a simulated social interest index.'
      : (lang === 'UKR' 
        ? 'CryptoStatix PRO — це інтерактивний аналітичний інструмент, призначений для візуалізації ринкової домінації та короткострокового імпульсу (Momentum) криптовалютних активів. Термінал поєднує дані про частку ринку найбільших бірж із реальними показниками волатильності та симульованим індексом соціального інтересу.'
        : 'CryptoStatix PRO — это интерактивный аналитический инструмент, предназначенный для визуализации рыночной доминанты и краткосрочного импульса (Momentum) криптовалютных активов. Терминал объединяет данные о доле рынка крупнейших бирж с реальными показателями волатильности и симулированным индексом социального интереса.');
    const guideTitle = lang === 'ENG' ? '📋 Quick Start Guide' : (lang === 'UKR' ? '📋 Короткий посібник' : '📋 Краткая инструкция');
    const point1 = lang === 'ENG' 
      ? '<strong>1. Launch:</strong> Data is automatically fetched via the CoinGecko API upon page load.'
      : (lang === 'UKR'
        ? '<strong>1. Запуск:</strong> Дані підтягуються автоматично через API CoinGecko під час завантаження сторінки.'
        : '<strong>1. Запуск:</strong> Данные подтягиваются автоматически через API CoinGecko при загрузке страницы.');
    const point2Title = lang === 'ENG' ? '<strong>2. Radar Analysis (Top Widget):</strong>' : (lang === 'UKR' ? '<strong>2. Аналіз Radar (Верхній віджет):</strong>' : '<strong>2. Анализ Radar (Верхний виджет):</strong>');
    const point2List = lang === 'ENG'
      ? `<li>The pie chart shows the distribution of trading influence between the top 8 exchanges and the rest of the market.</li>
         <li>Click on any sector (e.g., Bybit or OKX) to instantly filter the bubble chart for that specific platform's listings.</li>`
      : (lang === 'UKR'
        ? `<li>Кругова діаграма показує розподіл торгового впливу між 8 найбільшими біржами та рештою ринку.</li>
           <li>Клацніть на будь-який сектор (наприклад, Bybit або OKX), щоб миттєво відфільтрувати бульбашкову діаграму під лістинг конкретного майданчика.</li>`
        : `<li>Круговая диаграмма показывает распределение торгового влияния между 8 крупнейшими биржами и остальным рынком.</li>
           <li>Кликните на любой сектор (например, Bybit или OKX), чтобы мгновенно отфильтровать пузырьковый график под листинг конкретной площадки.</li>`);
    const point3Title = lang === 'ENG' ? '<strong>3. Momentum Analysis (Bottom Widget):</strong>' : (lang === 'UKR' ? '<strong>3. Аналіз Momentum (Нижній віджет):</strong>' : '<strong>3. Анализ Momentum (Нижний виджет):</strong>');
    const point3List = lang === 'ENG'
      ? `<li><strong>Y-Axis (Velocity %):</strong> Real price change over 24 hours. The higher the bubble, the stronger the bullish momentum.</li>
         <li><strong>X-Axis (Hype Index):</strong> Social activity surrounding the coin (scale 50 to 90).</li>
         <li><strong>Bubble Size:</strong> Reflects actual 24h trading volume in USD. Large bubbles represent market "whales" with high liquidity.</li>
         <li><strong>Details:</strong> Hover over any bubble to trigger the Cyber-Tooltip with precise figures and Market Weight evaluation.</li>`
      : (lang === 'UKR'
        ? `<li><strong>Вісь Y (Velocity %):</strong> Реальна зміна ціни за 24 години. Чим вища бульбашка, тим сильніший «бичачий» імпульс.</li>
           <li><strong>Вісь X (Hype Index):</strong> Соціальна активність навколо монети (від 50 до 90).</li>
           <li><strong>Розмір бульбашки:</strong> Відображає реальний обсяг торгів у доларах. Великі бульбашки — це «кити» ринку з високою ліквідністю.</li>
           <li><strong>Деталізація:</strong> Наведіть курсор на будь-яку бульбашку, щоб побачити Cyber-Tooltip з точними цифрами та оцінкою ринкової ваги (Market Weight).</li>`
        : `<li><strong>Ось Y (Velocity %):</strong> Реальное изменение цены за 24 часа. Чем выше пузырек, тем сильнее «бычий» импульс.</li>
           <li><strong>Ось X (Hype Index):</strong> Социальная активность вокруг монеты (от 50 до 90).</li>
           <li><strong>Размер пузырька:</strong> Отражает реальный объем торгов в долларах. Крупные пузырьки — это «киты» рынка с высокой ликвидностью.</li>
           <li><strong>Детализация:</strong> Наведите курсор на любой пузырек, чтобы увидеть Cyber-Tooltip с точными цифрами и оценкой рыночного веса (Market Weight).</li>`);
    const tipTitle = lang === 'ENG' ? '💡 Pro Tip from Swappy' : (lang === 'UKR' ? '💡 Порада від Swappy' : '💡 Совет от Swappy');
    const tipQuote = lang === 'ENG' ? '"Keep an eye on the \'outliers\' in the upper-right quadrant."' : (lang === 'UKR' ? '«Слідкуйте за "вискочками" у правому верхньому квадранті».' : '«Следите за "выскочками" в правом верхнем квадранте».»');
    const tipBody = lang === 'ENG'
      ? 'In trading, the most profitable yet dangerous sector consists of coins with high Hype Index and high Velocity. If you see a large bubble (high liquidity) surging upward while hype remains moderate, it’s often a sign of organic accumulation by "smart money."'
      : (lang === 'UKR'
        ? 'У трейдингу найприбутковіший, але й найнебезпечніший сектор — це монети з високим Hype Index та високою Velocity. Якщо ви бачите, що велика бульбашка (висока ліквідність) різко рухається вгору при помірному хайпі — це ознака органічного накопичення «розумними грошима».'
        : 'В трейдинге самый прибыльный, но и самый опасный сектор — это монеты с высоким Hype Index и высокой Velocity. Если вы видите, что крупный пузырек (высокая ликвидность) резко перемещается вверх при умеренном хайпе — это признак органического накопления «умными деньгами».');
    const techTip = lang === 'ENG'
      ? 'Technical Note: The free API has rate limits. If the status in the corner changes to API Limit, simply wait a minute — the terminal will automatically reconnect and refresh the data without needing a page reload.'
      : (lang === 'UKR'
        ? 'Технічна порада: Безкоштовне API має ліміти. Якщо статус у кутку змінився на API Limit, просто зачекайте хвилину — термінал сам відновить з\'єднання та оновить цифри без перезавантаження сторінки.'
        : 'Технический совет: Бесплатное API имеет лимиты. Если статус в углу сменился на API Limit, просто подождите минуту — терминал сам восстановит соединение и обновит цифры без перезагрузки страницы.');

    return `
      <div style="display: flex; flex-direction: row; gap: 40px; width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; flex: 1.2; margin: 0; min-height: unset; height: 100%;">
          <iframe src="/social-signal-terminal.html" width="100%" style="height: 100%; min-height: 100%; display: block; border-radius: 14px;" frameborder="0"></iframe>
        </div>
        <div class="instructions-panel" style="flex: 0.8; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--detail-color, ${color}); border-radius: 14px; padding: 25px 30px; box-shadow: 0 0 30px color-mix(in srgb, ${color} 15%, transparent); overflow-y: auto; color: rgba(255,255,255,0.8); line-height: 1.6; font-size: 0.85rem; height: 100%;">
          <h3 style="color: ${color}; margin-top: 0; margin-bottom: 20px; font-family: 'Orbitron', sans-serif; font-size: 1rem; text-transform: uppercase; letter-spacing: 1.2px;">${title}</h3>
          
          <p style="margin-bottom: 20px; color: #fff; font-weight: 500;">${intro}</p>

          <h4 style="color: ${color}; margin-top: 25px; margin-bottom: 15px; font-size: 0.95rem; text-transform: uppercase;">${guideTitle}</h4>
          
          <p>${point1}</p>

          <p>${point2Title}</p>
          <ul style="padding-left: 20px; margin-bottom: 15px;">
            ${point2List}
          </ul>

          <p>${point3Title}</p>
          <ul style="padding-left: 20px; margin-bottom: 15px;">
            ${point3List}
          </ul>

          <div style="margin-top: 30px; padding: 20px; background: rgba(0, 242, 255, 0.05); border-radius: 12px; border: 1px dashed ${color};">
            <h4 style="color: ${color}; margin-top: 0; margin-bottom: 10px; font-size: 0.95rem;">${tipTitle}</h4>
            <p style="font-style: italic; color: rgba(255,255,255,0.9); margin-bottom: 10px;">${tipQuote}</p>
            <p>${tipBody}</p>
            <p style="margin-top: 10px; font-weight: 600; color: ${color};">${techTip}</p>
          </div>
        </div>
      </div>
    `;
  }

  if (section === 'screeners' && index === 4) {
    const scanTemplate = document.getElementById('rsi-scan-template');
    const scanMarkup = scanTemplate ? scanTemplate.innerHTML : '<div class="rsi-scanner-container"><h3>RSI Screener</h3><p>Content unavailable.</p></div>';

    return `
      <div style="width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box; height: 100%; overflow: auto;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; width: 100%; margin: 0; min-height: 100%;">
          ${scanMarkup}
        </div>
      </div>
    `;
  }

  if (section === 'analytics' && index === 3) {
    const title = lang === 'ENG' ? '⚡️ How to Use the Market Dominance Panel' : (lang === 'UKR' ? '⚡️ Як використовувати панель Market Dominance' : '⚡️ Как использовать панель Market Dominance');
    const intro = lang === 'ENG'
      ? 'This panel is your primary capital sentiment indicator. It shows where the money is flowing: into the safe-haven asset (Bitcoin) or into riskier assets (Altcoins).'
      : (lang === 'UKR'
        ? 'Ця панель — ваш головний індикатор настроїв капіталу. Вона показує, куди течуть гроші: у захисний актив (Bitcoin) чи в ризикові активи (Альти).'
        : 'Эта панель — ваш главный индикатор настроения капитала. Она показывает, куда текут деньги: в защитный актив (Bitcoin) или в рисковые активы (Альты).');
    const point1Title = lang === 'ENG' ? '1. What to look for in the table (Market Share)' : (lang === 'UKR' ? '1. Що шукати в таблиці (Market Share)' : '1. Что искать в таблице (Market Share)');
    const point1Desc = lang === 'ENG'
      ? 'The top widget displays each coin\'s percentage share of the total crypto market.'
      : (lang === 'UKR'
        ? 'Верхній віджет відображає відсоткову частку кожної монети від усього крипторинку.'
        : 'Верхний виджет отображает процентную долю каждой монеты от всего крипторынка.');
    const point1List = lang === 'ENG'
      ? `<li><strong>Rising BTC Dominance:</strong> Money is exiting altcoins and flowing into Bitcoin. This typically happens during a market drop (panic) or at the start of a massive bull rally.</li>
         <li><strong>Falling BTC Dominance:</strong> The start of "Altseason." Investors are taking profits from Bitcoin and rotating them into ETH, SOL, and XRP, triggering explosive growth.</li>`
      : (lang === 'UKR'
        ? `<li><strong>Ріст BTC Dominance:</strong> Гроші виходять з альткоїнів і перетікають у біткоїн. Зазвичай це відбувається під час падіння ринку (паніка) або на початку потужного бичачого ралі.</li>
           <li><strong>Падіння BTC Dominance:</strong> Початок «Альтсезову». Інвестори фіксують прибуток у біткоїні та перекладають його в ETH, SOL та XRP, що викликає їхнє бурхливе зростання.</li>`
        : `<li><strong>Рост BTC Dominance:</strong> Деньги выходят из альткоинов и перетекают в биткоин. Обычно это происходит при падении рынка (паника) или в начале мощного бычьего ралли.</li>
           <li><strong>Падение BTC Dominance:</strong> Начало «Альтсезона». Инвесторы фиксируют прибыль в биткоине и перекладывают её в ETH, SOL и XRP, что вызывает их бурный рост.</li>`);
    const point2Title = lang === 'ENG' ? '2. How to read Sentiment Analysis' : (lang === 'UKR' ? '2. Як читати Sentiment Analysis' : '2. Как читать Sentiment Analysis');
    const point2Desc = lang === 'ENG'
      ? 'The bottom widget is a technical compass for the Bitcoin Dominance Index ($BTC.D).'
      : (lang === 'UKR'
        ? 'Нижній віджет — це технічний компас для індексу домінації біткоїна (<strong>$BTC.D</strong>).'
        : 'Нижний виджет — это технический компас для индекса доминации биткоина (<strong>$BTC.D</strong>).');
    const point2List = lang === 'ENG'
      ? `<li><strong>Strong Buy Zone:</strong> Expect dominance to rise. Altcoins may weaken relative to BTC. Exercise caution with long positions on alts.</li>
         <li><strong>Strong Sell Zone:</strong> An ideal signal for altcoins. Dominance is falling, creating space for Solana, Ethereum, and other assets to surge.</li>`
      : (lang === 'UKR'
        ? `<li><strong>Зона «Активно купувати» (Strong Buy):</strong> Очікується зростання домінації. Альткоїни можуть слабшати відносно BTC. Рекомендується обережність із довгими позиціями по альтах.</li>
           <li><strong>Зона «Активно продавати» (Strong Sell):</strong> Ідеальний сигнал для альткоїнів. Домінація падає, звільняючи простір для зростання Solana, Ethereum та інших активів.</li>`
        : `<li><strong>Зона «Активно покупать» (Strong Buy):</strong> Ожидается рост доминации. Альткоины могут слабеть относительно BTC. Рекомендуется осторожность с длинными позициями по альтам.</li>
           <li><strong>Зона «Активно продавать» (Strong Sell):</strong> Идеальный сигнал для альткоинов. Доминация падает, освобождая пространство для роста Solana, Ethereum и других активов.</li>`);
    const point3Title = lang === 'ENG' ? '3. The Trader\'s Golden Rule' : (lang === 'UKR' ? '3. Золоте правило трейдера' : '3. Золотое правило трейдера');
    const point3Rule = lang === 'ENG'
      ? '<strong>Profit = Falling BTC Dominance + Stable Bitcoin Price.</strong>'
      : (lang === 'UKR'
        ? '<strong>Профіт = Падіння BTC Dominance + Стабільна ціна Біткоїна.</strong>'
        : '<strong>Профит = Падение BTC Dominance + Стабильная цена Биткоина.</strong>');
    const point3Desc = lang === 'ENG'
      ? 'If the bottom widget shows a "Sell" signal for dominance while Bitcoin\'s price is sideways or slowly rising, it’s a "green light" to enter the strongest altcoins from the list above.'
      : (lang === 'UKR'
        ? 'Якщо ви бачите, що нижній віджет показує сигнал «Продавати» по домінації, а ціна самого Біткоїна при цьому стоїть на місці або плавно зростає — це «зелене світло» для входу в найсильніші альткоїни зі списку вище.'
        : 'Если вы видите, что нижний виджет показывает сигнал «Продавать» по доминации, а цена самого Биткоина при этом стоит на месте или плавно растет — это «зеленый свет» для входа в наиболее сильные альткоины из списка выше.');
    const assetGuideTitle = lang === 'ENG' ? 'Asset Quick-Guide:' : (lang === 'UKR' ? 'Підказка по активах:' : 'Подсказка по активам:');
    const asset1 = lang === 'ENG' ? '<strong>Ethereum (ETH):</strong> The main health indicator of the smart contract ecosystem.' : (lang === 'UKR' ? '<strong>Ethereum (ETH):</strong> Головний індикатор здоров\'я екосистеми смарт-контрактів.' : '<strong>Ethereum (ETH):</strong> Главный индикатор здоровья экосистемы смарт-контрактов.');
    const asset2 = lang === 'ENG' ? '<strong>Solana (SOL) / BNB:</strong> Indicators of speculative interest and on-chain activity.' : (lang === 'UKR' ? '<strong>Solana (SOL) / BNB:</strong> Індикатори спекулятивного інтересу та активності в мережах.' : '<strong>Solana (SOL) / BNB:</strong> Индикаторы спекулятивного интереса и активности в сетях.');
    const asset3 = lang === 'ENG' ? '<strong>XRP:</strong> Often moves against the market based on legal news.' : (lang === 'UKR' ? '<strong>XRP:</strong> Часто рухається проти ринку на тлі юридичних новин.' : '<strong>XRP:</strong> Часто двигается против рынка на фоне юридических новостей.');

    return `
      <div style="display: flex; flex-direction: row; gap: 40px; width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; flex: 0.8; margin: 0; min-height: unset; height: 100%;">
          <iframe src="/dominance-terminal.html" width="100%" style="height: 100%; min-height: 100%; display: block; border-radius: 14px;" frameborder="0"></iframe>
        </div>
        <div class="instructions-panel" style="flex: 1.2; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--detail-color, ${color}); border-radius: 14px; padding: 25px 30px; box-shadow: 0 0 30px color-mix(in srgb, ${color} 15%, transparent); overflow-y: auto; color: rgba(255,255,255,0.8); line-height: 1.6; font-size: 0.85rem; height: 100%;">
          <h3 style="color: ${color}; margin-top: 0; margin-bottom: 20px; font-family: 'Orbitron', sans-serif; font-size: 1.1rem; text-transform: uppercase; letter-spacing: 1.5px;">${title}</h3>
          
          <p style="margin-bottom: 20px; color: #fff; font-weight: 500;">${intro}</p>

          <h4 style="color: ${color}; margin-top: 25px; margin-bottom: 10px; font-size: 0.95rem;">${point1Title}</h4>
          <p>${point1Desc}</p>
          <ul style="padding-left: 20px; margin-bottom: 20px;">
            ${point1List}
          </ul>

          <h4 style="color: ${color}; margin-top: 25px; margin-bottom: 10px; font-size: 0.95rem;">${point2Title}</h4>
          <p>${point2Desc}</p>
          <ul style="padding-left: 20px; margin-bottom: 20px;">
            ${point2List}
          </ul>

          <h4 style="color: ${color}; margin-top: 25px; margin-bottom: 10px; font-size: 0.95rem;">${point3Title}</h4>
          <p style="background: rgba(0,255,136,0.1); padding: 10px; border-radius: 8px; border-left: 3px solid ${color};">
            ${point3Rule}
          </p>
          <p>${point3Desc}</p>

          <div style="margin-top: 30px; padding: 15px; background: rgba(255,255,255,0.03); border-radius: 10px;">
            <p><strong>${assetGuideTitle}</strong></p>
            <ul style="padding-left: 20px; margin-bottom: 0;">
              <li>${asset1}</li>
              <li>${asset2}</li>
              <li>${asset3}</li>
            </ul>
          </div>
        </div>
      </div>
    `;
  }
  if (section === 'analytics' && index === 4) {
    return `
      <div style="width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box; height: 100%;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; width: 100%; margin: 0; height: 100%;">
          <iframe src="/dominance-history.html" width="100%" style="height: 100%; min-height: 100%; display: block; border-radius: 14px;" frameborder="0"></iframe>
        </div>
      </div>
    `;
  }

  if (section === 'analytics' && index === 5) {
    return `
      <div style="width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box; height: 100%;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; width: 100%; margin: 0; height: 100%;">
          <iframe src="/heatmap-terminal.html" width="100%" style="height: 100%; min-height: 100%; display: block; border-radius: 14px;" frameborder="0"></iframe>
        </div>
      </div>
    `;
  }

  if (section === 'screeners' && index === 3) {
    const scanTemplate = document.getElementById('smc-scan-template');
    const scanMarkup = scanTemplate ? scanTemplate.innerHTML : '<div class="smc-scanner-container"><h3>SMC Смарт-Сканер</h3><p>Контент временно недоступен.</p></div>';

    return `
      <div style="width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box; height: 100%; overflow: auto;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; width: 100%; margin: 0; min-height: 100%;">
          ${scanMarkup}
        </div>
      </div>
    `;
  }

  if (section === 'analytics' && index === 8) {
    const header = lang === 'ENG' ? '📊 OI & Funding Terminal: Left Axis' : (lang === 'UKR' ? '📊 OI & Funding Terminal: Left Axis' : '📊 OI & Funding Terminal Left Axis');
    const guideTitle = lang === 'ENG' ? '🛠 Quick User Guide' : (lang === 'UKR' ? '🛠 Коротка інструкція' : '🛠 Краткая инструкция');
    
    const oiTermLabel = lang === 'ENG'
      ? '<button type="button" onclick="openCheatDetail(2, \'analytics\', 8)" style="border: 0; background: transparent; color: #10b981; padding: 0; font: inherit; font-weight: 700; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: pointer;">Open Interest</button>'
      : (lang === 'UKR'
        ? '<button type="button" onclick="openCheatDetail(2, \'analytics\', 8)" style="border: 0; background: transparent; color: #10b981; padding: 0; font: inherit; font-weight: 700; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: pointer;">Операційний інтерес</button>'
        : '<button type="button" onclick="openCheatDetail(2, \'analytics\', 8)" style="border: 0; background: transparent; color: #10b981; padding: 0; font: inherit; font-weight: 700; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: pointer;">Операционный интерес</button>');
    const panelTitle = lang === 'ENG'
      ? `Top Panel (${oiTermLabel}):`
      : (lang === 'UKR'
        ? `Верхня панель (${oiTermLabel}):`
        : `Верхняя панель (${oiTermLabel}):`);
    const panelDesc = lang === 'ENG' 
      ? 'Displays the total value of all open positions (Long + Short) for Bitcoin in millions of dollars ($M).'
      : (lang === 'UKR' 
        ? 'Відображає сукупну вартість усіх відкритих позицій (Long + Short) по Біткоїну в мільйонах доларів ($M).'
        : 'Отображает совокупную стоимость всех открытых позиций (Long + Short) по Биткоину в миллионах долларов ($M).');

    const chartRise = lang === 'ENG' ? '<strong>Rising Chart:</strong> New capital and aggressive players are entering the market.' : (lang === 'UKR' ? '<strong>Зростання графіка:</strong> В ринок заходять нові гроші та агресивні гравці.' : '<strong>Рост графика:</strong> В рынок заходят новые деньги и агрессивные игроки.');
    const chartFall = lang === 'ENG' ? '<strong>Falling Chart:</strong> Mass liquidations or profit-taking (exiting to cash) are occurring.' : (lang === 'UKR' ? '<strong>Падіння графіка:</strong> Відбуваються масові ліквідації або фіксація прибутку (вихід у кеш).' : '<strong>Падение графика:</strong> Происходят массовые ликвидации или фиксация прибыли (выход в кэш).');

    const fundingTitle = lang === 'ENG'
      ? '<button type="button" onclick="openCheatDetail(3, \'analytics\', 8)" style="border: 0; background: transparent; color: #10b981; padding: 0; font: inherit; font-weight: 700; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: pointer;">Funding Rate:</button>'
      : (lang === 'UKR'
        ? '<button type="button" onclick="openCheatDetail(3, \'analytics\', 8)" style="border: 0; background: transparent; color: #10b981; padding: 0; font: inherit; font-weight: 700; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: pointer;">Ставка фінансування (Funding Rate):</button>'
        : '<button type="button" onclick="openCheatDetail(3, \'analytics\', 8)" style="border: 0; background: transparent; color: #10b981; padding: 0; font: inherit; font-weight: 700; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; cursor: pointer;">Funding Rate (Ставка финансирования):</button>');
    const fundPos = lang === 'ENG' 
      ? '<strong style="color: #10b981;">Positive (Green):</strong> Longs pay Shorts. The market is bullish, but potential overheating is possible.'
      : (lang === 'UKR'
        ? '<strong style="color: #10b981;">Позитивна (Зелена):</strong> Лонги платять шортам. Ринок налаштований по-бичачому, але можливий перегрів.'
        : '<strong style="color: #10b981;">Положительная (Зеленая):</strong> Лонги платят шортам. Рынок настроен по-бычьи, но возможен перегрев.');
    const fundNeg = lang === 'ENG'
      ? '<strong style="color: #ef4444;">Negative (Red):</strong> Shorts pay Longs. Pessimism prevails; watch out for a potential "short squeeze."'
      : (lang === 'UKR'
        ? '<strong style="color: #ef4444;">Негативна (Червона):</strong> Шорти платять лонгам. На ринку переважає песимізм, можливий «шорт-сквіз».'
        : '<strong style="color: #ef4444;">Отрицательная (Красная):</strong> Шорты платят лонгам. На рынке преобладает пессимизм, возможен «шорт-сквиз».');

    const altTable = lang === 'ENG'
      ? '<strong>Altcoin Table:</strong> Shows the TOP 10 coins by trading volume over the last 24 hours (excluding BTC). This is your indicator of where liquidity is rotating right now.'
      : (lang === 'UKR'
        ? '<strong>Таблиця альткоїнів:</strong> Показує ТОП-10 монет за обсягом торгів за останні 24 години (виключаючи BTC). Це ваш індикатор того, куди перетікає ліквідність прямо зараз.'
        : '<strong>Таблица альткоинов:</strong> Показывает ТОП-10 монет по объему торгов за последние 24 часа (исключая BTC). Это ваш индикатор того, куда перетекает ликвидность прямо сейчас.');

    const tipTitle = lang === 'ENG' ? '💡 Tip from Swappy' : (lang === 'UKR' ? '💡 Порада від Swappy' : '💡 Совет от Swappy');
    const tipIntro = lang === 'ENG' 
      ? 'Use this widget to spot divergences. This is one of the most reliable signals in crypto trading:'
      : (lang === 'UKR'
        ? 'Використовуйте цей віджет для пошуку дивергенцій (розбіжностей). Це один із найнадійніших сигналів у криптотрейдингу:'
        : 'Используйте этот виджет для поиска дивергенций (расхождений). Это один из самых надежных сигналов в криптотрейдинге:');

    const dangerSig = lang === 'ENG'
      ? '<strong>"Danger Signal":</strong> If the BTC price is rising sharply while the Open Interest (OI) chart begins to fall, it’s a sign that the rally is driven by short-covering (liquidations) rather than new buying pressure. Such moves are often exhausted quickly and lead to a reversal.'
      : (lang === 'UKR'
        ? '<strong>«Сигнал Небезпеки»:</strong> Якщо ціна BTC активно зростає, а графік Open Interest (OI) у віджеті починає падати — це ознака того, що зростання йде на закритті шортів (ліквідаціях), а не на нових покупках.'
        : '<strong>«Сигнал Опасности»:</strong> Если цена BTC активно растет, а график Open Interest (OI) в виджете начинает падать — это признак того, что рост идет на закрытии шортов (ликвидациях), а не на новых покупках. Такой рост часто бывает ложным и быстро заканчивается разворотом.');

    const strengthSig = lang === 'ENG'
      ? '<strong>"Strength Signal":</strong> If the price remains stagnant while OI starts to surge, it means major players are accumulating positions within a tight range. Expect a powerful impulsive move in the coming hours.'
      : (lang === 'UKR'
        ? '<strong>«Сигнал Сили»:</strong> Якщо ціна стоїть на місці, а OI починає різко зростати — значить, великі гравці набирають позицію у вузькому діапазоні. Чекайте потужного імпульсу в найближчі години.'
        : '<strong>«Сигнал Силы»:</strong> Если цена стоит на месте, а OI начинает резко расти — значит, крупные игроки набирают позицию в узком диапазоне. Ждите мощного импульса в ближайшие часы.');

    return `
      <div style="display: flex; flex-direction: row; gap: 40px; width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; flex: 0.8; margin: 0; min-height: unset; height: 100%;">
          <iframe src="/oi-terminal.html" width="100%" style="height: 100%; min-height: 100%; display: block; border-radius: 14px;" frameborder="0"></iframe>
        </div>
        <div class="instructions-panel" style="flex: 1.2; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--detail-color, ${color}); border-radius: 14px; padding: 25px 30px; box-shadow: 0 0 30px color-mix(in srgb, ${color} 15%, transparent); overflow-y: auto; color: rgba(255,255,255,0.8); line-height: 1.6; font-size: 0.85rem; height: 100%;">
          <h3 style="color: ${color}; margin-top: 0; margin-bottom: 20px; font-family: 'Orbitron', sans-serif; font-size: 1.1rem; text-transform: uppercase; letter-spacing: 1.5px;">${header}</h3>
          
          <h4 style="color: ${color}; margin-top: 25px; margin-bottom: 15px; font-size: 0.95rem; text-transform: uppercase;">${guideTitle}</h4>
          <p><strong>${panelTitle}</strong> ${panelDesc}</p>
          <ul style="padding-left: 20px; margin-bottom: 15px;">
            <li>${chartRise}</li>
            <li>${chartFall}</li>
          </ul>

          <p><strong>${fundingTitle}</strong></p>
          <ul style="padding-left: 20px; margin-bottom: 15px;">
            <li>${fundPos}</li>
            <li>${fundNeg}</li>
          </ul>

          <p>${altTable}</p>

          <div style="margin-top: 30px; padding: 20px; background: rgba(0, 255, 136, 0.05); border-radius: 12px; border: 1px dashed ${color};">
            <h4 style="color: ${color}; margin-top: 0; margin-bottom: 10px; font-size: 0.95rem;">${tipTitle}</h4>
            <p style="font-style: italic; color: rgba(255,255,255,0.9); margin-bottom: 10px;">${tipIntro}</p>
            <p>${dangerSig}</p>
            <p style="margin-top: 10px;">${strengthSig}</p>
          </div>
        </div>
      </div>
    `;
  }

  if (section === 'analytics' && index === 7) {
    return `
      <div style="width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box; height: 100%;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; width: 100%; margin: 0; height: 100%;">
          <iframe src="/whale-terminal.html" width="100%" style="height: 100%; min-height: 100%; display: block; border-radius: 14px;" frameborder="0"></iframe>
        </div>
      </div>
    `;
  }

  if (section === 'analytics' && index === 6) {
    const header = lang === 'ENG' ? '📊 RSI Signals PRO Scanner' : (lang === 'UKR' ? '📊 RSI Signals PRO Скенер' : '📊 RSI Signals PRO Scanner');
    
    const intro = lang === 'ENG'
      ? 'RSI Signals PRO is a high-precision analytical widget designed for instant discovery of trading opportunities in the crypto market. The tool scans the TOP 50 most liquid assets in real-time, displaying only the coins currently in critical "Overbought" or "Oversold" zones.'
      : (lang === 'UKR'
        ? 'RSI Signals PRO — це високоточний аналітичний віджет, призначений для миттєвого пошуку торгових можливостей на крипторинку. Інструмент сканує ТОП-50 найбільш ліквідних активів у реальному часі та виводить тільки ті монети, які знаходяться в критичних зонах «перекупленості» або «перепроданості».'
        : 'RSI Signals PRO — это высокоточный аналитический виджет, предназначенный для мгновенного поиска торговых возможностей на крипторынке. Инструмент сканирует ТОП-50 наиболее ликвидных активов в реальном времени и выводит только те монеты, которые находятся в критических зонах «перекупленности» или «перепроданности».');
    const linkedIntro = intro.replace(
      'RSI',
      `<button type="button" class="cheat-sheet-inline-link" aria-label="${lang === 'ENG' ? 'Open RSI guide' : (lang === 'UKR' ? 'Відкрити довідку RSI' : 'Открыть справку RSI')}" onclick="openCheatDetail(1, 'analytics', 6)">RSI</button>`
    );

    const guideTitle = lang === 'ENG' ? '🛠 Quick User Guide' : (lang === 'UKR' ? '🛠 Коротка інструкція' : '🛠 Краткая инструкция пользователя');
    
    const point1 = lang === 'ENG'
      ? '<strong>1. Select Timeframe:</strong> Use the buttons at the top (5M, 1H, 1D) to switch between strategies:'
      : (lang === 'UKR'
        ? '<strong>1. Вибір таймфрейму:</strong> Використовуйте кнопки у верхній частині віджета (5M, 1H, 1D) для перемикання між стратегіями:'
        : '<strong>1. Выбор таймфрейма:</strong> Используйте кнопки в верхней части виджета (5M, 1H, 1D) для переключения между стратегиями:');

    const p1List = lang === 'ENG'
      ? `<li><strong>5M:</strong> For scalping and fast day trading.</li>
         <li><strong>1H:</strong> For intraday and mid-term trades.</li>
         <li><strong>1D:</strong> For assessing global trend reversals.</li>`
      : (lang === 'UKR'
        ? `<li><strong>5M:</strong> Для скальпінгу та швидкої внутрішньоденної торгівлі.</li>
           <li><strong>1H:</strong> Для середньострокових угод (інтрадей).</li>
           <li><strong>1D:</strong> Для оцінки глобальних розворотів тренду.</li>`
        : `<li><strong>5M:</strong> Для скальпинга и быстрой внутридневной торговли.</li>
           <li><strong>1H:</strong> Для среднесрочных сделок (интрадей).</li>
           <li><strong>1D:</strong> Для оценки глобальных разворотов тренда.</li>`);

    const point2 = lang === 'ENG'
      ? '<strong>2. Progress Monitoring:</strong> The blue bar under the header shows the status of the current market scan.'
      : (lang === 'UKR'
        ? '<strong>2. Моніторинг прогресу:</strong> Синя смуга під заголовком показує статус поточного сканування ринку.'
        : '<strong>2. Мониторинг прогресса:</strong> Синяя полоса под заголовком показывает статус текущего сканирования рынка.');

    const point3Title = lang === 'ENG' ? '<strong>3. Reading Signals:</strong>' : (lang === 'UKR' ? '<strong>3. Читання сигналів:</strong>' : '<strong>3. Чтение сигналов:</strong>');
    
    const p3List = lang === 'ENG'
      ? `<li><strong style="color: #10b981;">Green (Oversold):</strong> RSI is below 30. The coin is oversold. A technical bounce upward is likely.</li>
         <li><strong style="color: #ef4444;">Red (Overbought):</strong> RSI is above 70. The coin is overheated. A correction or downward reversal is likely.</li>`
      : (lang === 'UKR'
        ? `<li><strong style="color: #10b981;">Зелений колір (Oversold):</strong> RSI нижче 30. Монета перепродана. Ймовірний технічний відскок вгору.</li>
           <li><strong style="color: #ef4444;">Червоний колір (Overbought):</strong> RSI вище 70. Монета перегріта. Ймовірна корекція або розворот вниз.</li>`
        : `<li><strong style="color: #10b981;">Зеленый цвет (Oversold):</strong> RSI ниже 30. Монета перепродана. Вероятен технический отскок вверх.</li>
           <li><strong style="color: #ef4444;">Красный цвет (Overbought):</strong> RSI выше 70. Монета перегрета. Вероятна коррекция или разворот вниз.</li>`);

    const point4 = lang === 'ENG'
      ? '<strong>4. Filtering:</strong> The widget automatically hides "market noise" (neutral coins), leaving only active signals.'
      : (lang === 'UKR'
        ? '<strong>4. Фільтрація:</strong> Віджет автоматично приховує «ринковий шум» (нейтральні монети), залишаючи тільки активні сигнали.'
        : '<strong>4. Фильтрация:</strong> Виджет автоматически скрывает «рыночный шум» (нейтральные монеты), оставляя только активные сигналы.');

    const tipTitle = lang === 'ENG' ? '💡 Tip from Swappy' : (lang === 'UKR' ? '💡 Порада від Swappy' : '💡 Совет от Swappy');
    const tipQuote = lang === 'ENG' ? '«Remember, RSI is not a command to act, but context.»' : (lang === 'UKR' ? '«Пам\'ятай, що RSI — це не наказ до дії, а контекст.»' : '«Помни, что RSI — это не приказ к действию, а контекст.»');
    
    const tipText = lang === 'ENG'
      ? 'The most powerful signals occur not just when touching the 30 or 70 zones, but when exiting them. If a coin stays below 30 for a long time (extreme oversold), it may indicate a strong downtrend — don\'t rush to "catch a falling knife" without volume confirmation or chart patterns.'
      : (lang === 'UKR'
        ? 'Найпотужніші сигнали виникають не просто при торканні зон 30 або 70, а при виході з них. Якщо монета довго перебуває в зоні нижче 30 (екстремальна перепроданість), це може вказувати на сильний спадний тренд — не поспішай «ловити падаючий ніж» без підтвердження обсягами або патернами на графіку.'
        : 'Самые мощные сигналы возникают не просто при касании зон 30 или 70, а при выходе из них. Если монета долго находится в зоне ниже 30 (экстремальная перепроданность), это может указывать на сильный нисходящий тренд — не спеши "ловить падающий нож" без подтверждения объемами или паттернами на графике.');

    const masterRule = lang === 'ENG'
      ? 'Golden Rule: Combine RSI readings with support and resistance levels. If RSI < 30 coincides with a touch of a key historical support level, the probability of a successful bounce increases significantly!'
      : (lang === 'UKR'
        ? 'Золоте правило: Поєднуй показання RSI з рівнями підтримки та опору. Якщо RSI < 30 збігається з торканням важливого історичного рівня підтримки — ймовірність успішного відскоку зростає в рази!'
        : 'Золотое правило: Сочетай показания RSI с уровнями поддержки и сопротивления. Если RSI < 30 совпадает с касанием важного исторического уровня поддержки — вероятность успешного отскока возрастает в разы!');

    return `
      <div style="display: flex; flex-direction: row; gap: 40px; width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; flex: 0.8; margin: 0; min-height: unset; height: 100%;">
          <iframe src="/rsi-terminal.html" width="100%" style="height: 100%; min-height: 100%; display: block; border-radius: 14px;" frameborder="0"></iframe>
        </div>
        <div class="instructions-panel" style="flex: 1.2; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--detail-color, ${color}); border-radius: 14px; padding: 25px 30px; box-shadow: 0 0 30px color-mix(in srgb, ${color} 15%, transparent); overflow-y: auto; color: rgba(255,255,255,0.8); line-height: 1.6; font-size: 0.85rem; height: 100%;">
          <h3 style="color: ${color}; margin-top: 0; margin-bottom: 20px; font-family: 'Orbitron', sans-serif; font-size: 1.1rem; text-transform: uppercase; letter-spacing: 1.5px;">${header}</h3>
          
          <p style="margin-bottom: 20px; color: #fff; font-weight: 500;">${linkedIntro}</p>

          <h4 style="color: ${color}; margin-top: 25px; margin-bottom: 15px; font-size: 0.95rem; text-transform: uppercase;">${guideTitle}</h4>
          
          <p>${point1}</p>
          <ul style="padding-left: 20px; margin-bottom: 15px;">
            ${p1List}
          </ul>

          <p>${point2}</p>

          <p>${point3Title}</p>
          <ul style="padding-left: 20px; margin-bottom: 15px;">
            ${p3List}
          </ul>

          <p>${point4}</p>

          <div style="margin-top: 30px; padding: 20px; background: rgba(0, 255, 136, 0.05); border-radius: 12px; border: 1px dashed ${color};">
            <h4 style="color: ${color}; margin-top: 0; margin-bottom: 10px; font-size: 0.95rem;">${tipTitle}</h4>
            <p style="font-style: italic; color: rgba(255,255,255,0.9); margin-bottom: 10px;">${tipQuote}</p>
            <p>${tipText}</p>
            <p style="margin-top: 10px; font-weight: 600; color: ${color};">${masterRule}</p>
          </div>
        </div>
      </div>
    `;
  }

  if (section === 'analytics' && index === 9) {
    return `
      <div style="width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box; height: 100%;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; width: 100%; margin: 0; height: 100%;">
          <iframe src="/smart-suite-terminal.html" width="100%" style="height: 100%; min-height: 100%; display: block; border-radius: 14px;" frameborder="0"></iframe>
        </div>
      </div>
    `;
  }

  if (section === 'analytics' && index === 10) {
    const t = {
      'ENG': {
        manual: 'Terminal Manual',
        timeTitle: '🕒 Time Settings',
        timeDesc: 'By default, the terminal displays your local time. To verify the time zone or switch to UTC, click the gear icon within the widget or check your system settings.',
        columnsTitle: '📊 Column Definitions:',
        actual: 'ACTUAL',
        actualDesc: 'The real-time data point. Released at the exact moment of the event.',
        forecast: 'FORECAST',
        forecastDesc: 'Analyst consensus. The market has typically already priced this in.',
        previous: 'PREVIOUS',
        previousDesc: 'Data from the prior period for comparison.',
        volatilityTitle: '🔥 Volatility Levels:',
        highDesc: '<b>Critical:</b> Includes Fed rate decisions and inflation data (CPI/PCE). Expect sharp movements in BTC.',
        medDesc: '<b>Moderate:</b> Includes speeches by officials and PMI indices. These influence the intraday trend.',
        lowDesc: '<b>Low:</b> Minor reports. Usually, these do not significantly impact market conditions.',
        button: 'GOT IT'
      },
      'RUS': {
        manual: 'Инструкция терминала',
        timeTitle: '🕒 Настройка времени',
        timeDesc: 'По умолчанию отображается <b>ваше местное время</b>. Чтобы сверить пояс или переключить на UTC, нажмите на иконку шестеренки внутри виджета или проверьте настройки вашей системы.',
        columnsTitle: '📊 Значение колонок:',
        actual: 'ACTUAL',
        actualDesc: 'Текущий факт. Выходит в момент события.',
        forecast: 'FORECAST',
        forecastDesc: 'Прогноз аналитиков. Рынок уже учел его в цене.',
        previous: 'PREVIOUS',
        previousDesc: 'Данные прошлого периода для сравнения.',
        volatilityTitle: '🔥 Уровни волатильности:',
        highDesc: '<b>Критично:</b> Ставки ФРС, инфляция (CPI/PCE). Возможны резкие движения BTC.',
        medDesc: '<b>Умеренно:</b> Речи чиновников, индексы PMI. Влияют на внутридневной тренд.',
        lowDesc: '<b>Низко:</b> Второстепенные отчеты. Обычно не меняют рыночную ситуацию значительно.',
        button: 'ПОНЯТНО'
      },
      'UKR': {
        manual: 'Інструкція термінала',
        timeTitle: '🕒 Налаштування часу',
        timeDesc: 'За замовчуванням відображається <b>ваш місцевий час</b>. Щоб звірити пояс або переключити на UTC, натисніть на іконку шестерні всередині віджета або перевірте налаштування вашої системи.',
        columnsTitle: '📊 Значення колонок:',
        actual: 'ACTUAL',
        actualDesc: 'Поточний факт. Виходить у момент події.',
        forecast: 'FORECAST',
        forecastDesc: 'Прогноз аналітиків. Ринок уже врахував його в ціні.',
        previous: 'PREVIOUS',
        previousDesc: 'Дані минулого періоду для порівняння.',
        volatilityTitle: '🔥 Рівні волатильності:',
        highDesc: '<b>Критично:</b> Ставки ФРС, інфляція (CPI/PCE). Можливі різкі рухи BTC.',
        medDesc: '<b>Помірно:</b> Промови чиновників, індекси PMI. Впливають на внутрішньоденний тренд.',
        lowDesc: '<b>Низько:</b> Другорядні звіти. Зазвичай не змінюють ринкову ситуацію значно.',
        button: 'ЗРОЗУМІЛО'
      }
    };

    const cur = t[lang] || t['RUS'];

    return `
      <div style="width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box; height: 100%;">
        <section id="stx-terminal" style="margin: 0; padding: 0; height: 100%; display: flex; flex-direction: column; position: relative; font-family: 'Inter', sans-serif; width: 100%;">
            <div class="detail-chart-placeholder" style="--detail-color: ${color}; background: #0f172a; flex-grow: 1; display: flex; flex-direction: column; overflow: hidden; margin: 0; height: 100%; border-radius: 14px;">
              
                <div style="padding: 15px 20px; border-bottom: 1px solid color-mix(in srgb, ${color} 30%, transparent); background: rgba(255,255,255,0.03); display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div style="width: 10px; height: 10px; background: ${color}; border-radius: 50%; box-shadow: 0 0 10px ${color}; animation: stx-pulse 2s infinite;"></div>
                        <h3 style="color: #f9fafb; margin: 0; font-size: 14px; text-transform: uppercase; font-weight: 700; letter-spacing: 1.5px; font-family: 'Orbitron', sans-serif;">
                            Market Intelligence Terminal
                        </h3>
                    </div>
                    
                    <button onclick="document.getElementById('stx-modal').style.display='flex'" style="
                        background: ${color}; color: #000; border: none; padding: 8px 18px; 
                        border-radius: 6px; font-size: 11px; font-weight: bold; cursor: pointer;
                        transition: 0.3s; box-shadow: 0 0 10px color-mix(in srgb, ${color} 40%, transparent);
                        text-transform: uppercase; letter-spacing: 1px;
                    " onmouseover="this.style.opacity='0.8'" onmouseout="this.style.opacity='1'">
                        📊 ${lang === 'ENG' ? 'TERMINAL GUIDE' : (lang === 'UKR' ? 'ІНСТРУКЦІЯ ТЕРМІНАЛА' : 'ИНСТРУКЦИЯ ТЕРМИНАЛА')}
                    </button>
                </div>

              <div style="flex-grow: 1; width: 100%; background: #111827;">
                  <iframe 
                      src="https://www.tradingview-widget.com/embed-widget/events/?locale=${lang === 'ENG' ? 'en' : 'ru'}#%7B%22colorTheme%22%3A%22dark%22%2C%22isTransparent%22%3Atrue%2C%22width%22%3A%22100%25%22%2C%22height%22%3A%22100%25%22%2C%22importanceFilter%22%3A%22-1%2C0%2C1%22%2C%22currencyFilter%22%3A%22USD%2CEUR%2CJPY%2CGBP%2CAUD%2CCAD%2CCHF%22%7D" 
                      width="100%" height="100%" frameborder="0" style="border: none; min-height: 500px;">
                  </iframe>
              </div>
            </div>
        </section>
      </div>
          <div id="stx-modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.92); z-index: 9999; justify-content: center; align-items: center; backdrop-filter: blur(10px);">
              <div style="background: #1e293b; border: 1px solid ${color}; width: 95%; max-width: 600px; padding: 35px; border-radius: 20px; position: relative; color: #f1f5f9; max-height: 85vh; overflow-y: auto; box-shadow: 0 0 50px rgba(0,0,0,0.6); display: flex; flex-direction: column; gap: 20px;">
                  <button onclick="document.getElementById('stx-modal').style.display='none'" style="position: absolute; top: 20px; right: 20px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 50%; width: 32px; height: 32px; color: #64748b; font-size: 16px; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center;" onmouseover="this.style.color='#fff'; this.style.borderColor='${color}'" onmouseout="this.style.color='#64748b'; this.style.borderColor='rgba(255,255,255,0.1)'">✕</button>

                  <h2 style="margin: 0 0 10px 0; color: ${color}; font-size: 20px; border-bottom: 2px solid ${color}; padding-bottom: 12px; text-transform: uppercase; font-family: 'Orbitron', sans-serif; letter-spacing: 2px;">
                      ${cur.manual}
                  </h2>
                  
                  <div style="margin-top: 10px; background: color-mix(in srgb, ${color} 10%, transparent); padding: 18px; border-left: 4px solid ${color}; border-radius: 8px;">
                      <h4 style="margin: 0 0 10px 0; font-size: 14px; color: ${color}; text-transform: uppercase; font-weight: 800;">${cur.timeTitle}</h4>
                      <p style="font-size: 13px; color: #94a3b8; margin: 0; line-height: 1.6;">
                          ${cur.timeDesc}
                      </p>
                  </div>

                  <h4 style="margin: 10px 0 0px 0; font-size: 14px; color: ${color}; text-transform: uppercase; font-weight: 800; letter-spacing: 1px;">${cur.columnsTitle}</h4>
                  <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 10px;">
                      <div style="background: #0f172a; padding: 15px; border-radius: 12px; border: 1px solid #334155;">
                          <div style="color: #f1f5f9; font-size: 11px; font-weight: bold; margin-bottom: 8px; letter-spacing: 1px;">${cur.actual}</div>
                          <div style="font-size: 10px; color: #94a3b8; line-height: 1.4;">${cur.actualDesc}</div>
                      </div>
                      <div style="background: #0f172a; padding: 15px; border-radius: 12px; border: 1px solid #334155;">
                          <div style="color: #f1f5f9; font-size: 11px; font-weight: bold; margin-bottom: 8px; letter-spacing: 1px;">${cur.forecast}</div>
                          <div style="font-size: 10px; color: #94a3b8; line-height: 1.4;">${cur.forecastDesc}</div>
                      </div>
                      <div style="background: #0f172a; padding: 15px; border-radius: 12px; border: 1px solid #334155;">
                          <div style="color: #f1f5f9; font-size: 11px; font-weight: bold; margin-bottom: 8px; letter-spacing: 1px;">${cur.previous}</div>
                          <div style="font-size: 10px; color: #94a3b8; line-height: 1.4;">${cur.previousDesc}</div>
                      </div>
                  </div>

                  <h4 style="margin: 10px 0 0px 0; font-size: 14px; color: ${color}; text-transform: uppercase; font-weight: 800; letter-spacing: 1px;">${cur.volatilityTitle}</h4>
                  <div style="display: flex; flex-direction: column; gap: 15px;">
                      <div style="display: flex; gap: 15px; align-items: flex-start; background: rgba(255,255,255,0.02); padding: 10px; border-radius: 10px;">
                          <div style="min-width: 70px; height: 26px; background: #ef4444; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900; color: #fff; box-shadow: 0 4px 10px rgba(239, 68, 68, 0.3);">HIGH</div>
                          <div style="font-size: 13px; color: #cbd5e1; line-height: 1.5;">${cur.highDesc}</div>
                      </div>
                      <div style="display: flex; gap: 15px; align-items: flex-start; background: rgba(255,255,255,0.02); padding: 10px; border-radius: 10px;">
                          <div style="min-width: 70px; height: 26px; background: #f59e0b; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900; color: #fff; box-shadow: 0 4px 10px rgba(245, 158, 11, 0.3);">MEDIUM</div>
                          <div style="font-size: 13px; color: #cbd5e1; line-height: 1.5;">${cur.medDesc}</div>
                      </div>
                      <div style="display: flex; gap: 15px; align-items: flex-start; background: rgba(255,255,255,0.02); padding: 10px; border-radius: 10px;">
                          <div style="min-width: 70px; height: 26px; background: #64748b; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900; color: #f1f5f9;">LOW</div>
                          <div style="font-size: 13px; color: #94a3b8; line-height: 1.5;">${cur.lowDesc}</div>
                      </div>
                  </div>

                  <button onclick="document.getElementById('stx-modal').style.display='none'" style="margin-top: 15px; width: 100%; padding: 16px; background: ${color}; border: none; border-radius: 12px; color: #000; font-weight: 800; cursor: pointer; transition: 0.3s; text-transform: uppercase; letter-spacing: 2px; box-shadow: 0 10px 20px color-mix(in srgb, ${color} 30%, transparent);" onmouseover="this.style.opacity='0.8'; this.style.transform='translateY(-2px)'" onmouseout="this.style.opacity='1'; this.style.transform='translateY(0)'">${cur.button}</button>
              </div>
          </div>
      </section>

      <style>
          @keyframes stx-pulse {
              0% { transform: scale(0.95); box-shadow: 0 0 0 0 color-mix(in srgb, ${color} 70%, transparent); }
              70% { transform: scale(1); box-shadow: 0 0 0 10px color-mix(in srgb, ${color} 0%, transparent); }
              100% { transform: scale(0.95); box-shadow: 0 0 0 0 color-mix(in srgb, ${color} 0%, transparent); }
          }
          /* Стили скроллбара для модального окна */
          #stx-modal .content-container::-webkit-scrollbar { width: 6px; }
          #stx-modal .content-container::-webkit-scrollbar-track { background: #111827; }
          #stx-modal .content-container::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
      </style>
    `;
  }

  if (section === 'screeners' && index === 2) {
    const top15Text = lang === 'ENG'
      ? { title: 'Top-15 Screener (Binance Futures USDT)', volume: 'Min 24h Volume (USDT):', change: 'Min 24h Price Change (%):', trades: 'Min 24h Trades:', button: 'START', placeholder: 'Waiting for scan...', number: '№', ticker: 'Ticker', volumeCol: 'Volume', rank: 'Rank', tradesCol: 'Trades', changeCol: 'Price Change', totalRank: 'Total Rank', infoBtn: 'Info', infoTitle: 'How the Top-15 screener works', infoBody: '<ul><li><strong>Pairs used:</strong> Binance Futures USDT pairs from the 24h ticker feed.</li><li><strong>Filters:</strong> volume, price change, and trade count must all meet your thresholds.</li><li><strong>Ranking:</strong> each pair gets separate ranks for volume, trades, and price change, then the three ranks are summed into the final total rank.</li><li><strong>Output:</strong> the table shows the top 15 pairs starting from the lowest total rank.</li></ul>' }
      : (lang === 'UKR'
        ? { title: 'Скрінер Топ-15 (Binance Futures USDT)', volume: 'Мін. обсяг 24г (USDT):', change: 'Мін. змінa ціни 24г (%):', trades: 'Мін. к-ть угод 24г:', button: 'СТАРТ', placeholder: 'Очікування запуску...', number: '№', ticker: 'Тікер', volumeCol: 'Обсяг', rank: 'Ранг', tradesCol: 'Угоди', changeCol: 'Зміна ціни', totalRank: 'Сумарний ранг', infoBtn: 'Інфо', infoTitle: 'Як працює скрінер Топ-15', infoBody: '<ul><li><strong>Пари:</strong> використовуються пари Binance Futures USDT з 24-годинного ticker-фід.</li><li><strong>Фільтри:</strong> обсяг, зміна ціни та кількість угод мають відповідати вашим порогам.</li><li><strong>Ранжування:</strong> кожна пара отримує окремі ранги за обсягом, угодами та зміною ціни, після чого їх сума дає фінальний сумарний ранг.</li><li><strong>Результат:</strong> у таблиці показано 15 пар, починаючи з найменшого сумарного рангу.</li></ul>' }
        : { title: 'Скринер Топ-15 (Binance Futures USDT)', volume: 'Мин. объем 24ч (USDT):', change: 'Мин. изм. цены 24ч (%):', trades: 'Мин. кол-во сделок 24ч:', button: 'СТАРТ', placeholder: 'Ожидание запуска...', number: '№', ticker: 'Тикер', volumeCol: 'Объем', rank: 'Ранг', tradesCol: 'Сделки', changeCol: 'Изм. цены', totalRank: 'Суммарный ранг', infoBtn: 'Инфо', infoTitle: 'Как работает скринер Топ-15', infoBody: '<ul><li><strong>Пары:</strong> используются пары Binance Futures USDT из 24-часового ticker-фида.</li><li><strong>Фильтры:</strong> объем, изменение цены и количество сделок должны соответствовать вашим порогам.</li><li><strong>Ранжирование:</strong> каждая пара получает отдельные ранги по объему, сделкам и изменению цены, после чего их сумма дает итоговый суммарный ранг.</li><li><strong>Результат:</strong> в таблице отображаются 15 пар, начиная с наименьшего суммарного ранга.</li></ul>' });

    return `
      <div class="smc-scanner-container" style="width: 100%; max-width: 1400px; margin: 0 auto; padding: 22px; border-radius: 18px; background: linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(17, 24, 39, 0.95)); border: 1px solid rgba(0, 255, 136, 0.2); box-shadow: 0 12px 30px rgba(0, 0, 0, 0.3); color: #f8fafc; height: 100%; overflow: auto; box-sizing: border-box;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom: 14px;">
          <h3 id="top15-title" style="margin: 0; color: #00ff88; font-family: 'Orbitron', sans-serif; text-transform: uppercase; letter-spacing: 1px;">${top15Text.title}</h3>
          <button id="top15-info-btn" onclick="window.toggleTop15Info(true)" style="background: rgba(0,255,136,0.12); border: 1px solid rgba(0,255,136,0.25); color: #00ff88; border-radius: 999px; padding: 7px 12px; cursor: pointer; font-weight: 700; letter-spacing: 0.5px;">${top15Text.infoBtn}</button>
        </div>

        <div class="scanner-grid" style="grid-template-columns: repeat(3, minmax(220px, 1fr)); gap: 12px; margin-bottom: 14px;">
          <div class="input-group">
            <label id="top15-label-volume" for="top15-volume">${top15Text.volume}</label>
            <input type="number" id="top15-volume" value="50000000" step="10000000">
          </div>
          <div class="input-group">
            <label id="top15-label-change" for="top15-change">${top15Text.change}</label>
            <input type="number" id="top15-change" value="2" step="0.1">
          </div>
          <div class="input-group">
            <label id="top15-label-trades" for="top15-trades">${top15Text.trades}</label>
            <input type="number" id="top15-trades" value="500000" step="100000">
          </div>
        </div>

        <button id="btn-run-top15" data-default="${top15Text.button}" onclick="requestTop15Screener()" style="background: linear-gradient(135deg, #00ff88, #22c55e); color: #04120a; border: none; border-radius: 999px; padding: 10px 16px; font-weight: 800; letter-spacing: 1px; cursor: pointer; margin-bottom: 12px; width: 100%;">${top15Text.button}</button>

        <div id="top15-status" class="scan-status-text" style="display: none; margin-bottom: 12px; color: #86efac; font-size: 0.85rem; font-weight: 600;"></div>

        <div style="overflow: auto; border: 1px solid rgba(148, 163, 184, 0.16); border-radius: 12px; background: rgba(15, 23, 42, 0.7);">
          <table style="width: 100%; border-collapse: collapse; font-size: 0.8rem; min-width: 900px;">
            <thead>
              <tr style="background: rgba(2, 6, 23, 0.9); color: #cbd5e1; text-transform: uppercase; letter-spacing: 0.6px;">
                <th id="top15-header-number" style="padding: 10px 8px; text-align: center;">${top15Text.number}</th>
                <th id="top15-header-ticker" style="padding: 10px 8px; text-align: left;">${top15Text.ticker}</th>
                <th id="top15-header-volume" style="padding: 10px 8px; text-align: left;">${top15Text.volumeCol}</th>
                <th id="top15-header-volume-rank" style="padding: 10px 8px; text-align: center;">${top15Text.rank}</th>
                <th id="top15-header-trades" style="padding: 10px 8px; text-align: left;">${top15Text.tradesCol}</th>
                <th id="top15-header-trades-rank" style="padding: 10px 8px; text-align: center;">${top15Text.rank}</th>
                <th id="top15-header-change" style="padding: 10px 8px; text-align: left;">${top15Text.changeCol}</th>
                <th id="top15-header-change-rank" style="padding: 10px 8px; text-align: center;">${top15Text.rank}</th>
                <th id="top15-header-total-rank" style="padding: 10px 8px; text-align: center;">${top15Text.totalRank}</th>
              </tr>
            </thead>
            <tbody id="top15-results-body">
              <tr>
                <td colspan="9" style="padding: 18px; text-align: center; color: #94a3b8;">${top15Text.placeholder}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div id="top15-info-modal" style="display:none; position:fixed; inset:0; background:rgba(2,6,23,0.88); z-index:3000; align-items:center; justify-content:center; padding:20px;">
          <div style="max-width:760px; width:100%; max-height:80vh; overflow:auto; border-radius:16px; border:1px solid rgba(0,255,136,0.24); background:linear-gradient(135deg, rgba(15,23,42,0.98), rgba(17,24,39,0.98)); box-shadow:0 15px 40px rgba(0,0,0,0.45); padding:24px; color:#f8fafc;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:12px;">
              <h4 id="top15-info-title" style="margin:0; color:#00ff88; font-family:'Orbitron',sans-serif; text-transform:uppercase; letter-spacing:1px;">${top15Text.infoTitle}</h4>
              <button onclick="window.toggleTop15Info(false)" style="background:transparent; border:none; color:#fff; font-size:24px; cursor:pointer;">×</button>
            </div>
            <div id="top15-info-body" style="line-height:1.6; font-size:0.9rem; color:#cbd5e1;">${top15Text.infoBody}</div>
          </div>
        </div>
      </div>
    `;
  }

  if (section === 'analytics' && index === 11) {
    return `
      <div style="width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box; height: 100%;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; width: 100%; margin: 0; height: 100%;">
          <iframe src="/binance-futures-terminal.html" width="100%" style="height: 100%; min-height: 100%; display: block; border-radius: 14px;" frameborder="0"></iframe>
        </div>
      </div>
    `;
  }

  if (section === 'screeners' && index === 1) {
    return `
      <div style="width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box; height: 100%;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; width: 100%; margin: 0; height: 100%;">
          <iframe src="/screener-terminal.html" width="100%" style="height: 100%; min-height: 100%; display: block; border-radius: 14px;" frameborder="0"></iframe>
        </div>
      </div>
    `;
  }

  if (section === 'analytics' && index === 12) {
    return `
      <div style="width: 100%; flex: 1; padding: 0 40px; box-sizing: border-box; height: 100%;">
        <div class="detail-chart-placeholder" style="--detail-color: ${color}; width: 100%; margin: 0; height: 100%;">
          <iframe src="/ai-forecast-terminal.html" title="AI Forecast Terminal" width="100%" style="height: 100%; min-height: 100%; display: block; border-radius: 14px;" frameborder="0"></iframe>
        </div>
      </div>
    `;
  }



  return `
    ${section === 'analytics' ? '' : `
      <div class="detail-header-block" style="--detail-color: ${color}">
        <div class="detail-index">${String(index).padStart(2, '0')}</div>
        <div class="detail-info">
          <div class="detail-item-title">${item.title}</div>
          <div class="detail-item-desc">${item.desc}</div>
        </div>
      </div>
      <div class="detail-grid">
        <div class="detail-stat-card">
          <div class="stat-label">СТАТУС</div>
          <div class="stat-value" style="color: ${color}">АКТИВЕН</div>
        </div>
        <div class="detail-stat-card">
          <div class="stat-label">ПРИОРИТЕТ</div>
          <div class="stat-value" style="color: ${color}">#${index}</div>
        </div>
        <div class="detail-stat-card">
          <div class="stat-label">МОДУЛЬ</div>
          <div class="stat-value" style="color: ${color}">${section.toUpperCase()}</div>
        </div>
        <div class="detail-stat-card">
          <div class="stat-label">ОБНОВЛЁН</div>
          <div class="stat-value" style="color: ${color}">LIVE</div>
        </div>
      </div>
    `}
    <div class="detail-chart-placeholder" style="--detail-color: ${color}">
      <div class="chart-scan-line" style="background: linear-gradient(90deg, transparent, ${color}30, transparent)"></div>
      <span class="chart-label" style="color: ${color}">ДАННЫЕ ЗАГРУЖАЮТСЯ...</span>
    </div>
  `;
}

// Dynamic Effects
function initEffects() {
  document.addEventListener('mousemove', (e) => {
    const home = document.getElementById('home');
    if (home && !home.classList.contains('hidden-home')) {
      const x = e.clientX / window.innerWidth;
      const y = e.clientY / window.innerHeight;

      // Subtle parallax on background
      home.style.backgroundPosition = `${50 + (x - 0.5) * 2}% ${50 + (y - 0.5) * 2}%`;
    }
  });
}

// Modal Logic
window.toggleModal = function (show) {
  const modal = document.getElementById('system-modal');
  if (!modal) return;

  if (show) {
    modal.style.display = 'flex';
    requestAnimationFrame(() => {
      modal.classList.add('active');
    });
  } else {
    modal.classList.remove('active');
    setTimeout(() => {
      modal.style.display = 'none';
    }, 400);
  }
}

// SMC Info modal toggle
window.toggleSMCInfo = function (show) {
  const modal = document.getElementById('smc-info-modal');
  if (!modal) return;
  if (show) {
    modal.style.display = 'flex';
    requestAnimationFrame(() => modal.classList.add('active'));
  } else {
    modal.classList.remove('active');
    setTimeout(() => modal.style.display = 'none', 300);
  }
}

window.toggleTop15Info = function (show) {
  const modal = document.getElementById('top15-info-modal');
  if (!modal) return;
  modal.style.display = show ? 'flex' : 'none';
};

// RSI Scan request
window.requestRSIAnalysis = async function requestRSIAnalysis() {
    const btn = document.getElementById('btn-run-rsi');
    const statusText = document.getElementById('rsi-scan-status');
    const oversoldList = document.getElementById('rsi-oversold-list');
    const overboughtList = document.getElementById('rsi-overbought-list');

    const settings = {
        timeframe: document.getElementById('rsi-timeframe').value,
        min_volume: parseFloat(document.getElementById('rsi-volume').value) || 50000000,
        min_change: parseFloat(document.getElementById('rsi-change').value) || 2.0,
        oversold: parseFloat(document.getElementById('rsi-oversold').value) || 30,
        overbought: parseFloat(document.getElementById('rsi-overbought').value) || 70
    };

    const langCode = localStorage.getItem('selectedLanguage') || 'ENG';
    const rsiLang = {
        'ENG': { scanning: 'SCANNING...', scanningTf: 'Scanning', scanningWait: 'Scanning...', noCoins: 'No coins', complete: 'Scan complete.', errorPref: 'Error:', fetchFail: 'Failed to fetch data. See console.', error: 'Error', runBtn: 'RUN RSI SCAN', unknown: 'unknown' },
        'RUS': { scanning: 'СКАНИРОВАНИЕ...', scanningTf: 'Сканирование', scanningWait: 'Сканирование...', noCoins: 'Монеты не найдены', complete: 'Сканирование завершено.', errorPref: 'Ошибка:', fetchFail: 'Не удалось получить данные. Проверьте консоль.', error: 'Ошибка', runBtn: 'ЗАПУСТИТЬ RSI СКАН', unknown: 'неизвестно' },
        'UKR': { scanning: 'СКАНУВАННЯ...', scanningTf: 'Сканування', scanningWait: 'Сканування...', noCoins: 'Монети не знайдено', complete: 'Сканування завершено.', errorPref: 'Помилка:', fetchFail: 'Не вдалося отримати дані. Перевірте консоль.', error: 'Помилка', runBtn: 'ЗАПУСТИТИ RSI СКАН', unknown: 'невідомо' }
    };
    const t = rsiLang[langCode] || rsiLang['ENG'];

    btn.disabled = true;
    btn.innerText = t.scanning;
    if (statusText) { statusText.style.display = 'block'; statusText.innerText = `${t.scanningTf} ${settings.timeframe}...`; }
    if (oversoldList) oversoldList.innerText = t.scanningWait;
    if (overboughtList) overboughtList.innerText = t.scanningWait;

    try {
        const endpoint = window.location.hostname === 'localhost' ? 'http://localhost:5174/.netlify/functions/rsi-scan' : '/.netlify/functions/rsi-scan';
        const resp = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(settings)
        });
        if (!resp.ok) throw new Error(`Server ${resp.status}`);
        const data = await resp.json();
        if (data.success) {
            if (oversoldList) oversoldList.innerHTML = data.oversold.length ? data.oversold.map(c => `<span class="coin-tag tag-long">${c}</span>`).join(' ') : t.noCoins;
            if (overboughtList) overboughtList.innerHTML = data.overbought.length ? data.overbought.map(c => `<span class="coin-tag tag-short">${c}</span>`).join(' ') : t.noCoins;
            if (statusText) statusText.innerText = t.complete;
        } else {
            if (statusText) statusText.innerText = `${t.errorPref} ${data.error || t.unknown}`;
        }
    } catch (e) {
        console.error('RSI Scan Error:', e);
        if (statusText) statusText.innerText = t.fetchFail;
        if (oversoldList) oversoldList.innerText = t.error;
        if (overboughtList) overboughtList.innerText = t.error;
    } finally {
        btn.disabled = false;
        btn.innerText = document.getElementById('btn-run-rsi')?.getAttribute('data-default') || t.runBtn;
    }
}

// RSI Info modal toggle
window.toggleRSIInfo = function (show) {
  const modal = document.getElementById('rsi-info-modal');
  if (!modal) return;
  if (show) { modal.style.display = 'flex'; requestAnimationFrame(() => modal.classList.add('active')); }
  else { modal.classList.remove('active'); setTimeout(() => modal.style.display = 'none', 300); }
}

// Language Selection Logic
window.selectLanguage = function (langCode) {
  const langDisplay = document.getElementById('current-lang');
  const options = document.querySelectorAll('.lang-option');

  const translations = {
    'ENG': {
      button: 'Eng.',
      options: ['Eng.', 'Rus.', 'Ukr.'],
      copyEmailLabel: 'Copy email address',
      copySuccess: 'Copied',
      copyFailed: 'Could not copy',
      navMarketPulse: 'Market Pulse',
      navAnalytics: 'Analytics',
      navDailySummary: 'Daily Summary',
      navDailyReview: 'Daily Market Review',
      navTopicDay: 'Topic of the Day',
      navWeeklyHeadliners: 'Weekly Headliners',
      navNewCryptoFaces: 'New Faces of the Crypto Market',
      navMarketDrivers: 'Crypto Market Drivers',
      marketDriversBack: 'TO HOME',
      marketPulseSubtitle: 'Analytics and data processing: Swappy AI Assistant',
      navCheatSheet: 'Cheat Sheet',
      navScreeners: 'Screeners',
      navCalculator: 'Calculator',
      navAbout: 'About us',
      cheatsheetTitle: 'Cheat Sheet',
      cheatsheetSubtitle: '',
      cheatsheetBack: 'BACK',
      cheatsheetRules: 'Terminology, indicators, and market mechanics',
      cheatsheetTradingStyles: 'Trading styles',
      cheatsheetStrategies: 'Popular strategies',
      cheatsheetSafety: 'Safe trading, risk, and discipline',
      cheatsheetSoon: 'Coming soon',
      cheatsheetOpenRules: 'Open cheat sheet',
      aboutTitle: 'About CryptoStatix',
      aboutDesc: '<strong>CryptoStatix</strong> is an analytical platform built for traders and investors who prioritize data integrity and speed. We don’t just display charts—we help you visualize market structure through the lens of key metrics.',
      aboutWhatTitle: 'What We Do',
      aboutWhatDesc: 'Our service aggregates data directly from Binance and CoinGecko, providing you with professional-grade tools in a single click:',
      aboutCard1Title: 'Real-time Monitoring',
      aboutCard1Desc: 'Track volatility and trading volumes as they happen.',
      aboutCard2Title: 'Smart Analytics',
      aboutCard2Desc: 'Instant access to RSI, liquidity heatmaps, and asset dominance.',
      aboutCard3Title: 'Trend Focus',
      aboutCard3Desc: 'We highlight promising ecosystems, such as MemeCore, AI infrastructure, and Layer-2 solutions.',
      aboutMissionTitle: 'Our Mission',
      aboutMissionDesc: 'To streamline your decision-making process. In a world where information updates every second, CryptoStatix acts as your filter—cutting through the noise to leave only the facts.',
      aboutCommunityTitle: 'Join Our Community',
      aboutCommunityDesc: 'For those who want to keep their finger on the pulse 24/7, we’ve launched our official Telegram channel. There, we provide:',
      aboutItem1: 'Urgent alerts on abnormal market movements.',
      aboutItem2: 'Deep dives into promising tokens.',
      aboutItem3: 'Feature updates for our web platform.',
      aboutEmail: 'admin@cryptostatix.pp.ua',
      aboutTgLink: 'CryptoStatix | Analytics & Data',
      aboutTgCaption: 'Daily market reviews, indicator snapshots & topic of the day',
      aiWelcome: 'Hello! I am your AI assistant in the world of CryptoStatix. Analyzing the market 24/7. Which asset shall we discuss today? 📈',
      aiPlaceholder: 'Enter your request...',
      aiAgentCircular: 'your personal ai-agent',
      smcTitle: 'SMC Smart Scanner (Binance Futures)',
      smcTimeframe: 'Timeframe:',
      smcVolume: 'Min 24h Volume (USDT):',
      smcChange: 'Min Price Change (%):',
      smcWindow: 'Noise Filter (candles):',
      smcButton: 'RUN ANALYSIS',
      smcLong: '🟢 MACRO TREND LONG',
      smcShort: '🔴 MACRO TREND SHORT',
      smcWaiting: 'Waiting for scan...'
        ,
        smcInfoBtn: 'Info',
        smcInfoTitle: 'What is SMC Smart Scanner?',
        smcInfoBody: `<p><strong>SMC Smart Scanner</strong> is an automated analytical tool designed for traders and investors. It is intended for instant evaluation of the market structure of crypto futures on Binance using the Smart Money (SMC) concept. Instead of manually opening dozens of charts and searching for trends, the scanner iterates hundreds of active trading pairs with one click, filters out market noise using a mathematical algorithm, and produces ready lists of coins that are in strong macro trends.</p>
            <h4>How it works (For the website user)</h4>
            <p>Using the scanner on the site is simple — the whole process is divided into 3 steps:</p>
            <h5>1. Filter settings (select parameters):</h5>
            <ul>
              <li><strong>Timeframe:</strong> Choose the time scale for the analysis. Smaller timeframes (5 minutes) suit fast intraday trades (scalping), while larger ones (1 hour) are better for more reliable swing positions.</li>
              <li><strong>Min 24h Volume (USDT):</strong> Liquidity filter. It automatically removes illiquid and low-traded coins. The default value ($50,000,000) keeps only assets where large players are active.</li>
              <li><strong>Min Price Change (%):</strong> Filters out coins stuck in a tight range, selecting only volatile, moving assets.</li>
              <li><strong>Noise Filter (candles):</strong> Sets the strictness of market structure detection. The higher the number, the larger and more global highs/lows the algorithm will consider.</li>
            </ul>
            <h5>2. Run analysis:</h5>
            <p>Press the big green "RUN ANALYSIS" button. A loading status appears while the site sends a command to the cloud, connects to Binance, downloads candle history for each coin, and performs computations.</p>
            <h5>3. Receiving signals:</h5>
            <p>After a few seconds the scanner outputs results as two lists:</p>
            <p>🟢 <strong>MACRO TREND LONG:</strong> Coins with a consistently rising structure — ideal for finding long entry points.</p>
            <p>🔴 <strong>MACRO TREND SHORT:</strong> Coins with a stable downtrend — ideal for short opportunities.</p>
            <p>All calculations run in the cloud, so the tool is fast and does not burden the user's computer.</p>`
        ,
        // Top-15 Screener labels
        top15Title: 'Top-15 Screener (Binance Futures USDT)',
        top15Volume: 'Min 24h Volume (USDT):',
        top15Change: 'Min 24h Price Change (%):',
        top15Trades: 'Min 24h Trades:',
        top15Button: 'START',
        top15Waiting: 'Waiting for scan...',
        top15Number: '№',
        top15Ticker: 'Ticker',
        top15VolumeCol: 'Volume',
        top15Rank: 'Rank',
        top15TradesCol: 'Trades',
        top15ChangeCol: 'Price Change',
        top15TotalRank: 'Total Rank',
        top15InfoBtn: 'Info',
        top15InfoTitle: 'How the Top-15 screener works',
        top15InfoBody: '<ul><li><strong>Pairs used:</strong> Binance Futures USDT pairs from the 24h ticker feed.</li><li><strong>Filters:</strong> volume, price change, and trade count must all meet your thresholds.</li><li><strong>Ranking:</strong> each pair gets separate ranks for volume, trades, and price change, then the three ranks are summed into the final total rank.</li><li><strong>Output:</strong> the table shows the top 15 pairs starting from the lowest total rank.</li></ul>',
        // RSI Screener labels
        rsiTitle: 'RSI Screener (Binance Futures USDT)',
        rsiTimeframe: 'Timeframe:',
        rsiVolume: 'Min 24h Volume (USDT):',
        rsiChange: 'Min Price Change (%):',
        rsiOversold: 'Oversold threshold:',
        rsiOverbought: 'Overbought threshold:',
        rsiButton: 'RUN RSI SCAN',
        rsiOversoldHeading: '🟢 OVERSOLD',
        rsiOverboughtHeading: '🔴 OVERBOUGHT',
        rsiInfoBtn: 'Info',
        rsiInfoTitle: 'How to use RSI Screener',
        rsiInfoBody: `<p>The RSI Screener scans Binance Futures USDT pairs and flags coins that are currently oversold or overbought according to your thresholds. Use volume and price-change filters to limit the universe to liquid and moving assets. Adjust timeframe for different strategies (5m for scalping, 1h for swings, 1d for macro).</p>`,
        rsiWaiting: 'Waiting for scan...'
    },
    'RUS': {
      button: 'Рус.',
      options: ['Анг.', 'Рус.', 'Укр.'],
      copyEmailLabel: 'Скопировать адрес электронной почты',
      copySuccess: 'Скопировано',
      copyFailed: 'Не удалось скопировать',
      navMarketPulse: 'Рыночный пульс',
      navAnalytics: 'Аналитика',
      navDailySummary: 'Сводка дня',
      navDailyReview: 'Ежедневный обзор рынка',
      navTopicDay: 'Тема дня',
      navWeeklyHeadliners: 'Хедлайнеры недели',
      navNewCryptoFaces: 'Новые лица крипторынка',
      navMarketDrivers: 'Драйверы крипторынка',
      marketDriversBack: 'НА ГЛАВНУЮ',
      marketPulseSubtitle: 'Аналитика и обработка данных: Swappy AI Assistant',
      navCheatSheet: 'Шпаргалка',
      navScreeners: 'Скринеры',
      navCalculator: 'Калькулятор',
      navAbout: 'О проекте',
      cheatsheetTitle: 'Шпаргалка',
      cheatsheetSubtitle: '',
      cheatsheetBack: 'НАЗАД',
      cheatsheetRules: 'Терминология, индикаторы и механика рынка',
      cheatsheetTradingStyles: 'Стили торговли',
      cheatsheetStrategies: 'Популярные стратегии',
      cheatsheetSafety: 'Безопасный трейдинг, риск и дисциплина',
      cheatsheetSoon: 'Скоро',
      cheatsheetOpenRules: 'Открыть шпаргалку',
      aboutTitle: 'О проекте CryptoStatix',
      aboutDesc: '<strong>CryptoStatix</strong> — это аналитическая платформа, созданная для трейдеров и инвесторов, которым важна чистота данных и оперативность. Мы не просто показываем графики, мы помогаем увидеть структуру рынка через призму ключевых метрик.',
      aboutWhatTitle: 'Что мы делаем?',
      aboutWhatDesc: 'Наш сервис агрегирует данные напрямую с Binance и CoinGecko, предоставляя вам инструменты профессионального уровня в один клик:',
      aboutCard1Title: 'Real-time Мониторинг',
      aboutCard1Desc: 'Отслеживание волатильности и объемов в реальном времени.',
      aboutCard2Title: 'Смарт-аналитика',
      aboutCard2Desc: 'Быстрый доступ к RSI, тепловым картам ликвидности и доминированию активов.',
      aboutCard3Title: 'Фокус на трендах',
      aboutCard3Desc: 'Мы подсвечиваем перспективные экосистемы, такие как MemeCore, AI-инфраструктуру и Layer-2 решения.',
      aboutMissionTitle: 'Наша миссия',
      aboutMissionDesc: 'Упростить процесс принятия решений. В мире, где информация обновляется каждую секунду, CryptoStatix становится вашим фильтром, отсекая шум и оставляя только факты.',
      aboutCommunityTitle: 'Присоединяйтесь к нашему комьюнити',
      aboutCommunityDesc: 'Для тех, кто хочет держать руку на пульсе 24/7, мы запустили официальный Telegram-канал. Там мы публикуем:',
      aboutItem1: 'Срочные уведомления об аномальных движениях рынка.',
      aboutItem2: 'Обзоры перспективных токенов.',
      aboutItem3: 'Обновления функционала нашего сайта.',
      aboutEmail: 'admin@cryptostatix.pp.ua',
      aboutTgLink: 'CryptoStatix_news/Аналитика и данные',
      aboutTgCaption: 'Ежедневные обзоры рынка, снимки индикаторов и тема дня',
      aiWelcome: 'Привет! Я твой AI-ассистент в мире CryptoStatix. Анализирую рынок 24/7. Какой актив обсудим сегодня? 📈',
      aiPlaceholder: 'Введите ваш запрос...',
      aiAgentCircular: 'ваш персональный ии-агент',
      smcTitle: 'SMC Смарт-Сканер (Binance Futures)',
      smcTimeframe: 'Таймфрейм:',
      smcVolume: 'Мин. Объем 24ч (USDT):',
      smcChange: 'Мин. Изменение цены (%):',
      smcWindow: 'Фильтр шума (свечей):',
      smcButton: 'ЗАПУСТИТЬ АНАЛИЗ',
      smcLong: '🟢 МАКРО-ТРЕНД LONG',
      smcShort: '🔴 МАКРО-ТРЕНД SHORT',
      smcWaiting: 'Ожидание запуска анализа...',
      smcInfoBtn: 'Инфо',
      smcInfoTitle: 'Что такое SMC Смарт-Сканер?',
      smcInfoBody: `<p><strong>SMC Смарт-Сканер</strong> — это автоматический аналитический инструмент, разработанный для трейдеров и инвесторов. Он предназначен для мгновенной оценки структуры рынка криптовалютных фьючерсов на бирже Binance по концепции Smart Money (SMC). Вместо того чтобы вручную открывать десятки графиков и искать тренды, сканер за один клик перебирает сотни активных торговых пар, очищает их от рыночного шума с помощью математического алгоритма и выдает готовые списки монет, находящихся в сильных макро-трендах.</p>
        <h4>Как это работает (Для пользователя сайта)</h4>
        <p>Пользоваться сканером на сайте очень просто — весь процесс разбит на 3 шага:</p>
        <h5>1. Настройка фильтров (выбор параметров):</h5>
        <ul>
          <li><strong>Таймфрейм:</strong> Выберите временной масштаб для анализа. Меньшие таймфреймы (5 минут) подходят для быстрых сделок внутри дня (скальпинг), а старшие (1 час) — для более надежных и затяжных позиций (свинг-трейдинг).</li>
          <li><strong>Мин. Объем 24ч (USDT):</strong> Фильтр ликвидности. Он автоматически отсекает «мертвые» и малоторгуемые монеты. Значение по умолчанию ($50,000,000) оставляет только те активы, где есть крупные игроки.</li>
          <li><strong>Мин. Изменение цены (%):</strong> Отсеивает монеты, которые стоят в жестком флэте (боковике), собирая только волатильные, двигающиеся активы.</li>
          <li><strong>Фильтр шума (свечей):</strong> Задает строгость определения рыночной структуры. Чем выше цифра, тем более крупные и глобальные ценовые максимумы и минимумы берет в расчет алгоритм.</li>
        </ul>
        <h5>2. Запуск анализа:</h5>
        <p>Нажмите большую зеленую кнопку «ЗАПУСТИТЬ АНАЛИЗ». На экране появится статус загрузки. В этот момент сайт отправляет команду в облако, подключается напрямую к бирже Binance, скачивает историю свечей по каждой монете и производит расчеты.</p>
        <h5>3. Получение сигналов:</h5>
        <p>Через несколько секунд сканер выведет результат в виде двух списков:</p>
        <p>🟢 <strong>МАКРО-ТРЕНД LONG:</strong> Список монет, у которых структура графика стабильно повышается (крупные покупатели толкают цену вверх). Идеально для поиска точек входа в покупки.</p>
        <p>🔴 <strong>МАКРО-ТРЕНД SHORT:</strong> Список монет с устойчивым нисходящим трендом, где доминируют продавцы. Идеально для поиска сделок на понижение.</p>
        <p>Все расчеты происходят изолированно в облаке, поэтому инструмент работает быстро и не нагружает компьютер пользователя.</p>`
      ,
      // Top-15 labels (RUS)
      top15Title: 'Скринер Топ-15 (Binance Futures USDT)',
      top15Volume: 'Мин. объем 24ч (USDT):',
      top15Change: 'Мин. изм. цены 24ч (%):',
      top15Trades: 'Мин. кол-во сделок 24ч:',
      top15Button: 'СТАРТ',
      top15Waiting: 'Ожидание запуска...',
      top15Number: '№',
      top15Ticker: 'Тикер',
      top15VolumeCol: 'Объем',
      top15Rank: 'Ранг',
      top15TradesCol: 'Сделки',
      top15ChangeCol: 'Изм. цены',
      top15TotalRank: 'Суммарный ранг',
      top15InfoBtn: 'Инфо',
      top15InfoTitle: 'Как работает скринер Топ-15',
      top15InfoBody: '<ul><li><strong>Пары:</strong> используются пары Binance Futures USDT из 24-часового ticker-фида.</li><li><strong>Фильтры:</strong> объем, изменение цены и количество сделок должны соответствовать вашим порогам.</li><li><strong>Ранжирование:</strong> каждая пара получает отдельные ранги по объему, сделкам и изменению цены, после чего их сумма дает итоговый суммарный ранг.</li><li><strong>Результат:</strong> в таблице отображаются 15 пар, начиная с наименьшего суммарного ранга.</li></ul>',
      // RSI labels (RUS)
      rsiTitle: 'Скринер RSI (Binance Futures USDT)',
      rsiTimeframe: 'Таймфрейм:',
      rsiVolume: 'Мин. Объем 24ч (USDT):',
      rsiChange: 'Мин. Изменение цены (%):',
      rsiOversold: 'Порог перепроданности:',
      rsiOverbought: 'Порог перекупленности:',
      rsiButton: 'ЗАПУСТИТЬ RSI СКАН',
      rsiOversoldHeading: '🟢 ПЕРЕПРОДАННОСТЬ',
      rsiOverboughtHeading: '🔴 ПЕРЕКУПЛЕННОСТЬ',
      rsiInfoBtn: 'Инфо',
      rsiInfoTitle: 'Как пользоваться Скринером RSI',
      rsiInfoBody: `<p>Скринер RSI проверяет пары Binance Futures (USDT) и помечает монеты, находящиеся в зоне перепроданности или перекупленности по заданным порогам. Используйте фильтры по объему и изменению цены, чтобы сузить выбор до ликвидных и активных активов. Выбирайте таймфрейм в зависимости от стратегии (5m — скальпинг, 1h — свинг, 1d — макро).</p>`
    },
    'UKR': {
      button: 'Укр.',
      options: ['Анг.', 'Рос.', 'Укр.'],
      copyEmailLabel: 'Скопіювати адресу електронної пошти',
      copySuccess: 'Скопійовано',
      copyFailed: 'Не вдалося скопіювати',
      navMarketPulse: 'Ринковий пульс',
      navAnalytics: 'Аналітика',
      navDailySummary: 'Зведення дня',
      navDailyReview: 'Щоденний огляд ринку',
      navTopicDay: 'Тема дня',
      navWeeklyHeadliners: 'Хедлайнери тижня',
      navNewCryptoFaces: 'Нові обличчя крипторинку',
      navMarketDrivers: 'Драйвери крипторинку',
      marketDriversBack: 'НА ГОЛОВНУ',
      marketPulseSubtitle: 'Аналітика та обробка даних: Swappy AI Assistant',
      navCheatSheet: 'Шпаргалка',
      navScreeners: 'Скрінери',
      navCalculator: 'Калькулятор',
      navAbout: 'Про проект',
      cheatsheetTitle: 'Шпаргалка',
      cheatsheetSubtitle: '',
      cheatsheetBack: 'НАЗАД',
      cheatsheetRules: 'Термінологія, індикатори та механіка ринку',
      cheatsheetTradingStyles: 'Стилі торгівлі',
      cheatsheetStrategies: 'Популярні стратегії',
      cheatsheetSafety: 'Безпечна торгівля, ризик і дисципліна',
      cheatsheetSoon: 'Незабаром',
      cheatsheetOpenRules: 'Відкрити шпаргалку',
      aboutTitle: 'Про проект CryptoStatix',
      aboutDesc: '<strong>CryptoStatix</strong> — це аналітична платформа, створена для трейдерів та інвесторів, яким важлива чистота даних та оперативність. Ми не просто показуємо графіки, ми допомагаємо побачити структуру ринку через призму ключових метрик.',
      aboutWhatTitle: 'Що ми робимо?',
      aboutWhatDesc: 'Наш сервіс агрегує дані безпосередньо з Binance та CoinGecko, надаючи вам інструменти професійного рівня в один клік:',
      aboutCard1Title: 'Real-time Моніторинг',
      aboutCard1Desc: 'Відстеження волатильності та обсягів у реальному часі.',
      aboutCard2Title: 'Смарт-аналітика',
      aboutCard2Desc: 'Швидкий доступ до RSI, теплових карт ліквідності та домінування активів.',
      aboutCard3Title: 'Фокус на трендах',
      aboutCard3Desc: 'Ми підсвічуємо перспективні екосистеми, такі як MemeCore, AI-інфраструктуру та Layer-2 рішення.',
      aboutMissionTitle: 'Наша місія',
      aboutMissionDesc: 'Спростити процес прийняття рішень. У світі, де інформація оновлюється кожну секунду, CryptoStatix стає вашим фільтром, відсікаючи шум і залишаючи лише факти.',
      aboutCommunityTitle: 'Приєднуйтесь до нашої спільноти',
      aboutCommunityDesc: 'Для тих, хто хоче тримати руку на пульсі 24/7, ми запустили офіційний Telegram-канал. Там ми публікуємо:',
      aboutItem1: 'Термінові повідомлення про аномальні рухи ринку.',
      aboutItem2: 'Огляди перспективних токенів.',
      aboutItem3: 'Оновлення функціоналу нашого сайту.',
      aboutEmail: 'admin@cryptostatix.pp.ua',
      aboutTgLink: '🔗 CryptoStatix_news | Аналітика та дані',
      aboutTgCaption: 'Щоденні огляди ринку, знімки індикаторів і тема дня',
      aiWelcome: 'Привіт! Я твій AI-асистент у світі CryptoStatix. Аналізую ринок 24/7. Який актив обговоримо сьогодні? 📈',
      aiPlaceholder: 'Введіть ваш запит...',
      aiAgentCircular: 'ваш персональний ші-агент',
      smcTitle: 'SMC Смарт-Сканер (Binance Futures)',
      smcTimeframe: 'Таймфрейм:',
      smcVolume: 'Мін. Обсяг 24г (USDT):',
      smcChange: 'Мін. Зміна ціни (%):',
      smcWindow: 'Фільтр шуму (свічок):',
      smcButton: 'ЗАПУСТИТИ АНАЛІЗ',
      smcLong: '🟢 МАКРО-ТРЕНД LONG',
      smcShort: '🔴 МАКРО-ТРЕНД SHORT',
      smcWaiting: 'Очікування запуску аналізу...',
      smcInfoBtn: 'Інфо',
      smcInfoTitle: 'Що таке SMC Смарт-Сканер?',
      smcInfoBody: `<p><strong>SMC Смарт-Сканер</strong> — це автоматичний аналітичний інструмент, розроблений для трейдерів та інвесторів. Він призначений для миттєвої оцінки структури ринку криптовалютних ф'ючерсів на біржі Binance за концепцією Smart Money (SMC). Замість того, щоб вручну відкривати десятки графіків і шукати тренди, сканер одним кліком перебирає сотні активних торгових пар, очищує їх від ринкового шуму за допомогою математичного алгоритму і видає готові списки монет, що знаходяться у сильних макро-трендах.</p>
        <h4>Як це працює (для користувача сайту)</h4>
        <p>Користуватися сканером на сайті дуже просто — увесь процес розбитий на 3 кроки:</p>
        <h5>1. Налаштування фільтрів (вибір параметрів):</h5>
        <ul>
          <li><strong>Таймфрейм:</strong> Оберіть часовий масштаб для аналізу. Менші таймфрейми (5 хвилин) підходять для швидких угод всередині дня (скальпінг), а старші (1 година) — для більш надійних свінг-позицій.</li>
          <li><strong>Мін. Обсяг 24г (USDT):</strong> Фільтр ліквідності. Він автоматично відсікає «мертві» та малоторгові монети. Значення за замовчуванням ($50,000,000) залишає лише ті активи, де присутні великі гравці.</li>
          <li><strong>Мін. Зміна ціни (%):</strong> Відсіює монети, що перебувають у вузькому флеті, вибираючи лише волатильні активи, що рухаються.</li>
          <li><strong>Фільтр шуму (свічок):</strong> Встановлює суворість визначення ринкової структури. Чим вища цифра, тим більші та глобальніші максимуми/мінімуми бере до уваги алгоритм.</li>
        </ul>
        <h5>2. Запуск аналізу:</h5>
        <p>Натисніть велику зелену кнопку «ЗАПУСТИТИ АНАЛІЗ». На екрані з'явиться статус завантаження. У цей момент сайт надсилає команду в хмару, підключається до Binance, завантажує історію свічок по кожній монеті та виконує розрахунки.</p>
        <h5>3. Отримання сигналів:</h5>
        <p>Через кілька секунд сканер виведе результат у вигляді двох списків:</p>
        <p>🟢 <strong>МАКРО-ТРЕНД LONG:</strong> Список монет зі стабільно зростаючою структурою — ідеально для пошуку точок входу в покупки.</p>
        <p>🔴 <strong>МАКРО-ТРЕНД SHORT:</strong> Список монет зі стійким низхідним трендом — ідеально для пошуку шорт-можливостей.</p>
        <p>Всі розрахунки виконуються в хмарі, тож інструмент працює швидко і не навантажує комп'ютер користувача.</p>`
      ,
      // Top-15 labels (UKR)
      top15Title: 'Скрінер Топ-15 (Binance Futures USDT)',
      top15Volume: 'Мін. обсяг 24г (USDT):',
      top15Change: 'Мін. змінa ціни 24г (%):',
      top15Trades: 'Мін. к-ть угод 24г:',
      top15Button: 'СТАРТ',
      top15Waiting: 'Очікування запуску...',
      top15Number: '№',
      top15Ticker: 'Тікер',
      top15VolumeCol: 'Обсяг',
      top15Rank: 'Ранг',
      top15TradesCol: 'Угоди',
      top15ChangeCol: 'Зміна ціни',
      top15TotalRank: 'Сумарний ранг',
      top15InfoBtn: 'Інфо',
      top15InfoTitle: 'Як працює скрінер Топ-15',
      top15InfoBody: '<ul><li><strong>Пари:</strong> використовуються пари Binance Futures USDT з 24-годинного ticker-фіду.</li><li><strong>Фільтри:</strong> обсяг, зміна ціни та кількість угод мають відповідати вашим порогам.</li><li><strong>Ранжування:</strong> кожна пара отримує окремі ранги за обсягом, угодами та зміною ціни, після чого їх сума дає фінальний сумарний ранг.</li><li><strong>Результат:</strong> у таблиці показано 15 пар, починаючи з найменшого сумарного рангу.</li></ul>',
      // RSI labels (UKR)
      rsiTitle: 'Скрінер RSI (Binance Futures USDT)',
      rsiTimeframe: 'Таймфрейм:',
      rsiVolume: 'Мін. Обсяг 24г (USDT):',
      rsiChange: 'Мін. Зміна ціни (%):',
      rsiOversold: 'Поріг перепроданості:',
      rsiOverbought: 'Поріг перекупленості:',
      rsiButton: 'ЗАПУСТИТИ RSI СКАН',
      rsiOversoldHeading: '🟢 ПЕРЕПРОДАНІСТЬ',
      rsiOverboughtHeading: '🔴 ПЕРЕКУПЛЕНІСТЬ',
      rsiInfoBtn: 'Інфо',
      rsiInfoTitle: 'Як користуватись Скрінером RSI',
      rsiInfoBody: `<p>Скрінер RSI перевіряє пари Binance Futures (USDT) і позначає монети, що знаходяться в зоні перепроданості або перекупленості за заданими порогами. Використовуйте фільтри по обсягу та зміні ціни, щоб звузити вибір до ліквідних і активних активів. Обирайте таймфрейм залежно від стратегії (5m — скальпінг, 1h — свінг, 1d — макро).</p>`
    }
  };


  const current = translations[langCode];
  if (!current) return;

  if (langDisplay) {
    langDisplay.textContent = current.button;
  }

  // Update navigation buttons
  const navAnalytics = document.getElementById('nav-analytics');
  const navMarketPulseTrigger = document.getElementById('nav-market-pulse-trigger');
  const navDailyReview = document.getElementById('nav-daily-review');
  const navTopicDay = document.getElementById('nav-topic-day');
  const navWeeklyHeadliners = document.getElementById('nav-weekly-headliners');
  const navNewCryptoFaces = document.getElementById('nav-new-crypto-faces');
  const navMarketDrivers = document.getElementById('nav-market-drivers');
  const navCheatSheet = document.getElementById('nav-cheatsheet');
  const navScreeners = document.getElementById('nav-screeners');
  const navDailySummary = document.getElementById('nav-daily-summary');
  const navCalculator = document.getElementById('nav-calculator');
  const navAbout = document.getElementById('nav-about');
  if (navAnalytics) navAnalytics.textContent = current.navAnalytics;
  if (navMarketPulseTrigger) navMarketPulseTrigger.textContent = current.navMarketPulse;
  if (navDailyReview) navDailyReview.textContent = current.navDailyReview;
  if (navTopicDay) navTopicDay.textContent = current.navTopicDay;
  if (navWeeklyHeadliners) navWeeklyHeadliners.textContent = current.navWeeklyHeadliners;
  if (navNewCryptoFaces) navNewCryptoFaces.textContent = current.navNewCryptoFaces;
  if (navMarketDrivers) navMarketDrivers.textContent = current.navMarketDrivers;
  if (navCheatSheet) navCheatSheet.textContent = current.navCheatSheet;
  if (navScreeners) navScreeners.textContent = current.navScreeners;
  if (navDailySummary) navDailySummary.textContent = current.navDailySummary || 'Daily Summary';
  if (navCalculator) navCalculator.textContent = current.navCalculator;
  if (navAbout) navAbout.textContent = current.navAbout;

  // Update Subpage Titles & Back Buttons
  const analyticsTitle = document.querySelector('#analytics h2');
  if (analyticsTitle) analyticsTitle.textContent = current.navAnalytics;
  const dailyReviewTitle = document.getElementById('daily-review-title');
  if (dailyReviewTitle) dailyReviewTitle.textContent = current.navDailyReview;
  const topicDayTitle = document.getElementById('topic-day-title');
  if (topicDayTitle) topicDayTitle.textContent = current.navTopicDay;
  const weeklyHeadlinersTitle = document.getElementById('weekly-headliners-title');
  if (weeklyHeadlinersTitle) weeklyHeadlinersTitle.textContent = current.navWeeklyHeadliners;
  const newCryptoFacesTitle = document.getElementById('new-crypto-faces-title');
  if (newCryptoFacesTitle) newCryptoFacesTitle.textContent = current.navNewCryptoFaces;
  const marketDriversTitle = document.getElementById('market-drivers-title');
  if (marketDriversTitle) marketDriversTitle.textContent = current.navMarketDrivers;
  const marketDriversBack = document.getElementById('market-drivers-back');
  if (marketDriversBack) marketDriversBack.textContent = current.marketDriversBack;
  const calculatorTitle = document.getElementById('calculator-title');
  if (calculatorTitle) calculatorTitle.textContent = current.navCalculator;
  const cheatsheetTitle = document.getElementById('cheatsheet-title-text');
  const cheatsheetContent = document.getElementById('cheatsheet-content');
  const activeCategory = cheatsheetContent?.dataset.category;
  const activeCategoryTranslation = {
    rules: 'cheatsheetRules',
    tradingStyles: 'cheatsheetTradingStyles',
    strategies: 'cheatsheetStrategies',
    safety: 'cheatsheetSafety'
  }[activeCategory];
  if (cheatsheetTitle) {
    cheatsheetTitle.textContent = activeCategory
      ? current[activeCategoryTranslation] || current.cheatsheetTitle
      : current.cheatsheetTitle || 'Cheat Sheet';
  }
  const cheatsheetPlaceholder = document.getElementById('cheatsheet-placeholder');
  if (cheatsheetPlaceholder && activeCategory && activeCategory !== 'rules') {
    cheatsheetPlaceholder.textContent = current.cheatsheetSoon || 'Coming soon';
  }
  const cheatsheetSubtitle = document.getElementById('cheatsheet-subtitle');
  if (cheatsheetSubtitle) cheatsheetSubtitle.textContent = current.cheatsheetSubtitle || '';
  const cheatsheetBack = document.getElementById('cheatsheet-back');
  if (cheatsheetBack) cheatsheetBack.textContent = current.cheatsheetBack || 'BACK';
  const cheatsheetRulesLabel = document.getElementById('cheatsheet-rules-label');
  if (cheatsheetRulesLabel) cheatsheetRulesLabel.textContent = current.cheatsheetRules || 'Terminology, indicators, and market mechanics';
  const tradingStylesLabel = document.getElementById('cheatsheet-trading-styles-label');
  if (tradingStylesLabel) tradingStylesLabel.textContent = current.cheatsheetTradingStyles || 'Trading styles';
  const strategiesLabel = document.getElementById('cheatsheet-strategies-label');
  if (strategiesLabel) strategiesLabel.textContent = current.cheatsheetStrategies || 'Popular strategies';
  const safetyLabel = document.getElementById('cheatsheet-safety-label');
  if (safetyLabel) safetyLabel.textContent = current.cheatsheetSafety || 'Safe trading, risk, and discipline';
  const cheatsheetRulesCategory = document.getElementById('cheatsheet-rules-category');
  if (cheatsheetRulesCategory) cheatsheetRulesCategory.setAttribute('aria-label', current.cheatsheetOpenRules || 'Open cheat sheet');
  document.querySelectorAll('.cheatsheet-soon-label').forEach((label) => {
    label.textContent = current.cheatsheetSoon || 'Coming soon';
  });
  document.querySelectorAll('.market-pulse-subtitle').forEach((subtitle) => {
    subtitle.textContent = current.marketPulseSubtitle;
  });
  if (typeof window.renderMarketDriversArticle === 'function') {
    window.renderMarketDriversArticle(langCode);
  }
  const screenersTitle = document.querySelector('#screeners h2');
  if (screenersTitle) screenersTitle.textContent = current.navScreeners;

  // Update Grid Captions
  const analyticsItems = detailConfig.analytics.items;
  const analyticsCaptions = document.querySelectorAll('#analytics .grid-caption');
  analyticsItems.forEach((item, idx) => {
    if (analyticsCaptions[idx]) {
      let title = item.title;
      if (langCode === 'ENG' && item.titleEng) title = item.titleEng;
      if (langCode === 'UKR' && item.titleUkr) title = item.titleUkr;
      if (langCode === 'RUS' && item.titleRus) title = item.titleRus;
      analyticsCaptions[idx].innerText = title;
    }
  });

  const screenersItems = detailConfig.screeners.items;
  const screenersCaptions = document.querySelectorAll('#screeners .grid-caption');
  screenersItems.forEach((item, idx) => {
    if (screenersCaptions[idx]) {
      let title = item.title;
      if (langCode === 'ENG' && item.titleEng) title = item.titleEng;
      if (langCode === 'UKR' && item.titleUkr) title = item.titleUkr;
      if (langCode === 'RUS' && item.titleRus) title = item.titleRus;
      screenersCaptions[idx].innerText = title;
    }
  });

  const aboutTitle = document.querySelector('#about h2');
  if (aboutTitle) aboutTitle.textContent = current.navAbout === 'About us' ? 'About Project' : (current.navAbout === 'О проекте' ? 'О проекте' : 'Про проект');

  const backBtns = document.querySelectorAll('.back-btn');
  backBtns.forEach(btn => {
    if (btn.id === 'cheatsheet-back') {
      btn.textContent = langCode === 'RUS' ? 'НАЗАД' : (langCode === 'UKR' ? 'НАЗАД' : 'BACK');
      return;
    }
    if (btn.id === 'detail-back-btn') {
      btn.textContent = langCode === 'RUS' ? '← НАЗАД' : (langCode === 'UKR' ? '← НАЗАД' : '← BACK');
    } else {
      btn.textContent = langCode === 'RUS' ? 'НА ГЛАВНУЮ' : (langCode === 'UKR' ? 'НА ГОЛОВНУ' : 'TO HOME');
    }
  });

  // Update AI Agent circular text
  const aiAgentText = document.getElementById('ai-agent-text');
  if (aiAgentText && current.aiAgentCircular) {
    aiAgentText.textContent = current.aiAgentCircular;
  }

  // Update hidden SMC scanner template
  const smcTitleEl = document.getElementById('smc-title');
  const smcTimeframeLabel = document.getElementById('smc-label-timeframe');
  const smcVolumeLabel = document.getElementById('smc-label-volume');
  const smcChangeLabel = document.getElementById('smc-label-change');
  const smcWindowLabel = document.getElementById('smc-label-window');
  const smcButton = document.getElementById('btn-run-scan');
  const smcLongHeading = document.getElementById('smc-long-heading');
  const smcShortHeading = document.getElementById('smc-short-heading');
  const smcLongsList = document.getElementById('smc-longs-list');
  const smcShortsList = document.getElementById('smc-shorts-list');

  if (smcTitleEl) smcTitleEl.textContent = current.smcTitle;
  if (smcTimeframeLabel) smcTimeframeLabel.textContent = current.smcTimeframe;
  if (smcVolumeLabel) smcVolumeLabel.textContent = current.smcVolume;
  if (smcChangeLabel) smcChangeLabel.textContent = current.smcChange;
  if (smcWindowLabel) smcWindowLabel.textContent = current.smcWindow;
  if (smcButton) smcButton.textContent = current.smcButton;
  if (smcLongHeading) smcLongHeading.textContent = current.smcLong;
  if (smcShortHeading) smcShortHeading.textContent = current.smcShort;

  // Update Top-15 screener template
  const top15TitleEl = document.getElementById('top15-title');
  const top15VolumeLabel = document.getElementById('top15-label-volume');
  const top15ChangeLabel = document.getElementById('top15-label-change');
  const top15TradesLabel = document.getElementById('top15-label-trades');
  const top15Button = document.getElementById('btn-run-top15');
  const top15InfoBtn = document.getElementById('top15-info-btn');
  const top15InfoTitle = document.getElementById('top15-info-title');
  const top15InfoBody = document.getElementById('top15-info-body');
  const top15HeaderNumber = document.getElementById('top15-header-number');
  const top15HeaderTicker = document.getElementById('top15-header-ticker');
  const top15HeaderVolume = document.getElementById('top15-header-volume');
  const top15HeaderVolumeRank = document.getElementById('top15-header-volume-rank');
  const top15HeaderTrades = document.getElementById('top15-header-trades');
  const top15HeaderTradesRank = document.getElementById('top15-header-trades-rank');
  const top15HeaderChange = document.getElementById('top15-header-change');
  const top15HeaderChangeRank = document.getElementById('top15-header-change-rank');
  const top15HeaderTotalRank = document.getElementById('top15-header-total-rank');
  const top15ResultsBody = document.getElementById('top15-results-body');

  if (top15TitleEl) top15TitleEl.textContent = current.top15Title;
  if (top15VolumeLabel) top15VolumeLabel.textContent = current.top15Volume;
  if (top15ChangeLabel) top15ChangeLabel.textContent = current.top15Change;
  if (top15TradesLabel) top15TradesLabel.textContent = current.top15Trades;
  if (top15Button) { top15Button.textContent = current.top15Button; top15Button.setAttribute('data-default', current.top15Button); }
  if (top15InfoBtn) top15InfoBtn.textContent = current.top15InfoBtn;
  if (top15InfoTitle) top15InfoTitle.textContent = current.top15InfoTitle;
  if (top15InfoBody) top15InfoBody.innerHTML = current.top15InfoBody;
  if (top15HeaderNumber) top15HeaderNumber.textContent = current.top15Number;
  if (top15HeaderTicker) top15HeaderTicker.textContent = current.top15Ticker;
  if (top15HeaderVolume) top15HeaderVolume.textContent = current.top15VolumeCol;
  if (top15HeaderVolumeRank) top15HeaderVolumeRank.textContent = current.top15Rank;
  if (top15HeaderTrades) top15HeaderTrades.textContent = current.top15TradesCol;
  if (top15HeaderTradesRank) top15HeaderTradesRank.textContent = current.top15Rank;
  if (top15HeaderChange) top15HeaderChange.textContent = current.top15ChangeCol;
  if (top15HeaderChangeRank) top15HeaderChangeRank.textContent = current.top15Rank;
  if (top15HeaderTotalRank) top15HeaderTotalRank.textContent = current.top15TotalRank;
  if (top15ResultsBody && (top15ResultsBody.textContent.includes('Ожидание запуска...') || top15ResultsBody.textContent.includes('Waiting for scan...') || top15ResultsBody.textContent.includes('Очікування запуску...'))) {
    top15ResultsBody.innerHTML = `<tr><td colspan="9" style="padding: 18px; text-align: center; color: #94a3b8;">${current.top15Waiting}</td></tr>`;
  }

  // Update hidden RSI scanner template
  const rsiTitleEl = document.getElementById('rsi-title');
  const rsiTimeframeLabel = document.getElementById('rsi-label-timeframe');
  const rsiVolumeLabel = document.getElementById('rsi-label-volume');
  const rsiChangeLabel = document.getElementById('rsi-label-change');
  const rsiOversoldLabel = document.getElementById('rsi-label-oversold');
  const rsiOverboughtLabel = document.getElementById('rsi-label-overbought');
  const rsiButton = document.getElementById('btn-run-rsi');
  const rsiOversoldHeading = document.getElementById('rsi-oversold-heading');
  const rsiOverboughtHeading = document.getElementById('rsi-overbought-heading');

  if (rsiTitleEl) rsiTitleEl.textContent = current.rsiTitle;
  if (rsiTimeframeLabel) rsiTimeframeLabel.textContent = current.rsiTimeframe;
  if (rsiVolumeLabel) rsiVolumeLabel.textContent = current.rsiVolume;
  if (rsiChangeLabel) rsiChangeLabel.textContent = current.rsiChange;
  if (rsiOversoldLabel) rsiOversoldLabel.textContent = current.rsiOversold;
  if (rsiOverboughtLabel) rsiOverboughtLabel.textContent = current.rsiOverbought;
  if (rsiButton) rsiButton.textContent = current.rsiButton;
  if (rsiButton) rsiButton.setAttribute('data-default', current.rsiButton);
  if (rsiOversoldHeading) rsiOversoldHeading.textContent = current.rsiOversoldHeading;
  if (rsiOverboughtHeading) rsiOverboughtHeading.textContent = current.rsiOverboughtHeading;

  const placeholderTexts = ['Ожидание запуска анализа...', 'Waiting for scan...', 'Очікування запуску аналізу...'];
  if (smcLongsList && placeholderTexts.includes(smcLongsList.textContent.trim())) {
    smcLongsList.textContent = current.smcWaiting;
  }
  if (smcShortsList && placeholderTexts.includes(smcShortsList.textContent.trim())) {
    smcShortsList.textContent = current.smcWaiting;
  }

  const rsiPlaceholderTexts = ['Ожидание сканирования...', 'Waiting for scan...', 'Очікування сканування...'];
  const rsiOversoldListEl = document.getElementById('rsi-oversold-list');
  const rsiOverboughtListEl = document.getElementById('rsi-overbought-list');

  if (rsiOversoldListEl && rsiPlaceholderTexts.includes(rsiOversoldListEl.textContent.trim())) {
    rsiOversoldListEl.textContent = current.rsiWaiting;
  }
  if (rsiOverboughtListEl && rsiPlaceholderTexts.includes(rsiOverboughtListEl.textContent.trim())) {
    rsiOverboughtListEl.textContent = current.rsiWaiting;
  }

  // Update About page content
  const ids = {
    'about-title': 'aboutTitle',
    'about-desc': 'aboutDesc',
    'about-what-title': 'aboutWhatTitle',
    'about-what-desc': 'aboutWhatDesc',
    'about-card-1-title': 'aboutCard1Title',
    'about-card-1-desc': 'aboutCard1Desc',
    'about-card-2-title': 'aboutCard2Title',
    'about-card-2-desc': 'aboutCard2Desc',
    'about-card-3-title': 'aboutCard3Title',
    'about-card-3-desc': 'aboutCard3Desc',
    'about-mission-title': 'aboutMissionTitle',
    'about-mission-desc': 'aboutMissionDesc',
    'about-community-title': 'aboutCommunityTitle',
    'about-community-desc': 'aboutCommunityDesc',
    'about-community-item-1': 'aboutItem1',
    'about-community-item-2': 'aboutItem2',
    'about-community-item-3': 'aboutItem3',
    'about-email': 'aboutEmail',
    'about-tg-link': 'aboutTgLink',
    'about-tg-caption': 'aboutTgCaption'
  };

  // Add SMC info modal/button mapping
  ids['smc-info-btn'] = 'smcInfoBtn';
  ids['smc-info-title'] = 'smcInfoTitle';
  ids['smc-info-body'] = 'smcInfoBody';

  // Add Top-15 info modal/button mapping
  ids['top15-info-btn'] = 'top15InfoBtn';
  ids['top15-info-title'] = 'top15InfoTitle';
  ids['top15-info-body'] = 'top15InfoBody';

  // Add RSI info modal/button mapping
  ids['rsi-info-btn'] = 'rsiInfoBtn';
  ids['rsi-info-title'] = 'rsiInfoTitle';
  ids['rsi-info-body'] = 'rsiInfoBody';

  for (const [id, key] of Object.entries(ids)) {
    const el = document.getElementById(id);
    if (el) {
      if (key === 'aboutDesc' || key === 'smcInfoBody' || key === 'top15InfoBody' || key === 'rsiInfoBody') el.innerHTML = current[key];
      else el.textContent = current[key];
    }
  }

  // Update AI Assistant
  const aiWelcome = document.getElementById('ai-welcome-msg');
  const aiInput = document.getElementById('ai-user-input');
  if (aiWelcome) aiWelcome.textContent = current.aiWelcome;
  if (aiInput) aiInput.placeholder = current.aiPlaceholder;

  // Keep Telegram only for English; email remains visible in every language.
  const communitySec = document.getElementById('about-community-section');
  const missionSec = document.getElementById('about-mission-section');
  const tgLink = document.getElementById('about-tg-link');
  const emailLinks = [
    document.getElementById('about-email'),
    document.querySelector('.footer-email')
  ].filter(Boolean);
  const communityDesc = document.getElementById('about-community-desc');
  const communityItems = [
    document.getElementById('about-community-item-1'),
    document.getElementById('about-community-item-2'),
    document.getElementById('about-community-item-3')
  ];

  if (communitySec && missionSec) {
    if (langCode === 'ENG') {
      communitySec.style.display = 'block';
      missionSec.style.flex = '1';
      if (communityDesc) communityDesc.style.display = 'none';
      communityItems.forEach(item => { if (item) item.style.display = 'none'; });
      if (tgLink) tgLink.closest('a').style.display = 'inline-flex';
    } else {
      communitySec.style.display = 'none';
      missionSec.style.flex = '1 1 100%';
    }
  }

  emailLinks.forEach(emailLink => {
    const isFooterEmail = emailLink.classList.contains('footer-email');
    emailLink.title = current.copyEmailLabel;
    emailLink.setAttribute('aria-label', current.copyEmailLabel);
    emailLink.style.display = 'inline-flex';
    emailLink.style.cursor = 'pointer';

    const copyEmailAddress = async () => {
      const address = 'admin@cryptostatix.pp.ua';
      try {
        await navigator.clipboard.writeText(address);
        if (isFooterEmail) {
          const copyStatus = document.getElementById('footer-copy-status');
          if (copyStatus) {
            copyStatus.textContent = current.copySuccess;
            copyStatus.classList.add('is-visible');
            setTimeout(() => {
              copyStatus.textContent = '';
              copyStatus.classList.remove('is-visible');
            }, 1500);
          }

          const previousColor = emailLink.style.color;
          emailLink.title = current.copySuccess;
          emailLink.setAttribute('aria-label', current.copySuccess);
          emailLink.style.color = 'var(--accent)';
          setTimeout(() => {
            emailLink.title = current.copyEmailLabel;
            emailLink.setAttribute('aria-label', current.copyEmailLabel);
            emailLink.style.color = previousColor;
          }, 900);
          return;
        }

        const previousText = emailLink.textContent;
        emailLink.textContent = 'Copied!';
        emailLink.style.color = '#00130b';
        emailLink.style.background = 'rgba(0, 255, 136, 0.9)';
        setTimeout(() => {
          emailLink.textContent = previousText;
          emailLink.style.color = 'var(--accent)';
          emailLink.style.background = 'rgba(0, 255, 136, 0.05)';
        }, 900);
      } catch (error) {
        if (isFooterEmail) {
          const copyStatus = document.getElementById('footer-copy-status');
          if (copyStatus) {
            copyStatus.textContent = current.copyFailed;
            copyStatus.classList.add('is-visible');
            setTimeout(() => {
              copyStatus.textContent = '';
              copyStatus.classList.remove('is-visible');
            }, 1500);
          }
        }
        console.warn('Clipboard copy failed:', error);
      }
    };

    emailLink.onmouseenter = isFooterEmail ? null : copyEmailAddress;
    emailLink.onclick = (event) => {
      event.preventDefault();
      copyEmailAddress();
    };
  });

  // Update labels and selection highlight in the menu
  const langCodes = ['ENG', 'RUS', 'UKR'];
  options.forEach((opt, index) => {
    opt.textContent = current.options[index];

    if (langCodes[index] === langCode) {
      opt.classList.add('selected');
    } else {
      opt.classList.remove('selected');
    }
  });

  // Save to localStorage so iframes can pick it up
  localStorage.setItem('selectedLanguage', langCode);
  if (typeof window.updateCalculatorLanguage === 'function') {
    window.updateCalculatorLanguage(langCode);
  }

  if (typeof window.renderCheatSheetGrid === 'function') {
    window.renderCheatSheetGrid();
  }
  const activeCheatSheetContent = document.getElementById('cheatsheet-content');
  if (activeCheatSheetContent?.dataset.category === 'tradingStyles'
    && typeof window.renderTradingStylesGrid === 'function') {
    window.renderTradingStylesGrid();
  }
  if (activeCheatSheetContent?.dataset.category === 'rules'
    && typeof window.renderRulesSectionsGrid === 'function') {
    window.renderRulesSectionsGrid();
  }
  if (activeCheatSheetContent?.dataset.category === 'strategies'
    && typeof window.renderPopularStrategiesGrid === 'function') {
    window.renderPopularStrategiesGrid();
  }
  if (activeCheatSheetContent?.dataset.category === 'safety'
    && typeof window.renderSafetyTopicsGrid === 'function') {
    window.renderSafetyTopicsGrid();
  }

  if (window.tradingStyleDetailOpen && typeof window.tradingStyleDetailIndex === 'number') {
    window.openTradingStyleDetail(window.tradingStyleDetailIndex);
  }
  if (window.popularStrategyDetailOpen && typeof window.popularStrategyDetailIndex === 'number') {
    window.openPopularStrategyDetail(window.popularStrategyDetailIndex);
  }
  if (window.safetyTopicDetailOpen && typeof window.safetyTopicDetailIndex === 'number') {
    window.openSafetyTopicDetail(window.safetyTopicDetailIndex);
  }
  if (window.rulesSectionDetailOpen && typeof window.rulesSectionDetailIndex === 'number') {
    window.openRulesSectionDetail(window.rulesSectionDetailIndex);
  }

  // Notify any embedded iframes (same-origin pages) about language change
  try {
    const iframes = document.querySelectorAll('iframe');
    iframes.forEach(frame => {
      if (frame && frame.contentWindow) {
        frame.contentWindow.postMessage({ type: 'lang_change', lang: langCode }, '*');
      }
    });
  } catch (e) {
    // silently ignore cross-origin or other issues
    console.warn('iframe language notify failed', e);
  }

  // Refresh detail body if open
  const detailPage = document.getElementById('detail-page');
  if (detailPage && detailPage.classList.contains('active') && detailOrigin && currentDetailIndex) {
    if (window.cheatDetailOpenedFrom) {
      if (window.cheatDetailOpenedFrom === 'market-mechanics') {
        window.openMarketMechanicDetail(currentDetailIndex - 1);
      } else {
        window.openCheatDetail(
          currentDetailIndex - 1,
          window.cheatDetailOpenedFrom,
          window.cheatDetailReturnIndex || 1
        );
      }
    } else {
      const config = detailConfig[detailOrigin];
      const item = config.items[currentDetailIndex - 1];

      // Refresh title
      let label = config.label;
      if (langCode === 'ENG') label = config.labelEng || label;
      if (langCode === 'UKR') label = config.labelUkr || label;

      let itemTitle = item.title;
      if (langCode === 'ENG' && item.titleEng) itemTitle = item.titleEng;
      if (langCode === 'UKR' && item.titleUkr) itemTitle = item.titleUkr;
      if (langCode === 'RUS' && item.titleRus) itemTitle = item.titleRus;

      renderDetailTitle(document.getElementById('detail-title'), label, itemTitle, detailOrigin, currentDetailIndex, langCode);

      // Refresh body
      document.getElementById('detail-body').innerHTML = buildDetailBody(detailOrigin, currentDetailIndex, item, langCode);
    }
  }

  // Close the dropdown after selection
  toggleModal(false);
}

// Global ESC listener for modal & details
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const helpModal = document.getElementById('nts-help-modal');
    const modal = document.getElementById('system-modal');
    const calculatorInfoModal = document.getElementById('calculator-info-modal');
    if (calculatorInfoModal && calculatorInfoModal.classList.contains('active')) {
      toggleCalculatorInfo(false);
    } else if (helpModal && helpModal.style.display === 'flex') {
      document.getElementById('nts-help-close')?.click();
    } else if (modal && modal.classList.contains('active')) {
      toggleModal(false);
    } else if (document.getElementById('detail-page').classList.contains('active')) {
      closeDetail();
    }
  }
});

// Start everything
document.addEventListener('DOMContentLoaded', () => {
  // Initialize language from localStorage
  const savedLang = localStorage.getItem('selectedLanguage') || 'ENG';
  window.selectLanguage(savedLang);
  if (typeof window.renderCheatSheetGrid === 'function') {
    window.renderCheatSheetGrid();
  }

  updatePrices();
  setInterval(updatePrices, 60000);
  initEffects();
});
// --- БЛОК ИИ-АГЕНТА ---

async function askAI(userPrompt) {
  try {
    const endpoint = window.location.hostname === 'localhost' ? 'http://localhost:5174/.netlify/functions/ask-ai' : '/.netlify/functions/ask-ai';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: userPrompt }),
    });

    if (!response.ok) throw new Error(`Server error: ${response.status}`);

    const result = await response.json();
    
    // Пытаемся достать текст из всех возможных мест
    const answer = result.reply || (result.choices && result.choices[0]?.message?.content);
    
    if (answer) return answer;
    return "Ошибка: ИИ прислал пустой ответ.";
  } catch (error) {
    console.error("AI Error:", error);
    return "Не удалось связаться с ИИ-агентом. Проверьте консоль (F12).";
  }
}

// Слушатель для кнопки чата (убедитесь, что ID совпадают с вашим HTML)
document.addEventListener('DOMContentLoaded', () => {
  const aiBtn = document.getElementById('ai-send-btn');
  const aiInput = document.getElementById('ai-input');
  const aiDisplay = document.getElementById('ai-response-area');

  if (aiBtn && aiInput) {
    aiBtn.addEventListener('click', async () => {
      const text = aiInput.value.trim();
      if (!text) return;

      aiBtn.disabled = true;
      const originalBtnText = aiBtn.innerText;
      aiBtn.innerText = '...';

      const answer = await askAI(text);
      
      if (aiDisplay) {
        aiDisplay.innerText = answer;
      } else {
        alert(answer);
      }

 aiBtn.disabled = false;
      aiBtn.innerText = originalBtnText;
      aiInput.value = '';
    });
  }
});

let ntsPools = [];
let ntsChain = 'solana';
let ntsSortBy = 'age';   // 'age' | 'price' | 'liq' | 'vol5' | 'buys'
let ntsSortDir = 'asc';  // 'asc' | 'desc'

const NTS_UI_TRANSLATIONS = {
  ENG: {
    minLiquidity: 'Min. liquidity ($)',
    maxAge: 'Max. age (min)',
    minVolume: 'Min. 5m volume ($)',
    search: 'Search (ticker / address)',
    searchPlaceholder: 'e.g. PEPE or 0x...',
    onlySocials: 'Only with socials',
    moreBuys: 'More buys than sells (1h)',
    refresh: 'Refresh now',
    table: { pair: 'Pair / Token', socials: 'Socials' },
    sort: { age: 'Age', price: 'Price', liq: 'Liquidity', vol5: '5m volume', buys: 'B / S (1h)' },
    initialLoading: 'Loading new pools...',
    loadingData: (chain) => `Loading data (${chain.toUpperCase()})...`,
    noResults: 'No tokens match the selected filters.',
    loadError: 'Failed to load data:',
    htmlResponseError: 'Server returned HTML instead of JSON',
    noDataError: 'Could not retrieve data from the screener function',
    ageSuffix: 'm',
    chartPrompt: 'Click any token row to open its DEXTools chart',
    chartFrameTitle: 'DEXTools chart',
    missingPool: (name) => `Pool address not found for ${name}`,
    chartLabel: 'Chart:',
    openInDexTools: 'Open in DEXTools ↗',
    openInDexScreener: 'DEX Screener ↗'
  },
  RUS: {
    minLiquidity: 'Мин. ликвидность ($)',
    maxAge: 'Макс. возраст (мин)',
    minVolume: 'Мин. объём 5м ($)',
    search: 'Поиск (тикер / адрес)',
    searchPlaceholder: 'PEPE или 0x...',
    onlySocials: 'Только с соцсетями',
    moreBuys: 'Покупок больше, чем продаж (1ч)',
    refresh: 'Обновить сейчас',
    table: { pair: 'Пара / Токен', socials: 'Соцсети' },
    sort: { age: 'Возраст', price: 'Цена', liq: 'Ликвидность', vol5: 'Объём 5м', buys: 'B / S (1ч)' },
    initialLoading: 'Загрузка новых пулов...',
    loadingData: (chain) => `Загрузка данных (${chain.toUpperCase()})...`,
    noResults: 'Под выбранные фильтры монет не найдено',
    loadError: 'Ошибка загрузки:',
    htmlResponseError: 'Сервер вернул HTML вместо JSON',
    noDataError: 'Не удалось получить данные от функции скринера',
    ageSuffix: 'м',
    chartPrompt: 'Нажмите на любую монету в таблице, чтобы открыть график DEXTools',
    chartFrameTitle: 'График DEXTools',
    missingPool: (name) => `Не найден адрес пула для ${name}`,
    chartLabel: 'График:',
    openInDexTools: 'Открыть в DEXTools ↗',
    openInDexScreener: 'DEX Screener ↗'
  },
  UKR: {
    minLiquidity: 'Мін. ліквідність ($)',
    maxAge: 'Макс. вік пулу (хв)',
    minVolume: 'Мін. обсяг за 5 хв ($)',
    search: 'Пошук (тикер / адреса)',
    searchPlaceholder: 'PEPE або 0x...',
    onlySocials: 'Лише із соцмережами',
    moreBuys: 'Покупок більше, ніж продажів (1 год)',
    refresh: 'Оновити зараз',
    table: { pair: 'Пара / Токен', socials: 'Соцмережі' },
    sort: { age: 'Вік', price: 'Ціна', liq: 'Ліквідність', vol5: 'Обсяг 5 хв', buys: 'Покупки / продажі (1 год)' },
    initialLoading: 'Завантаження нових пулів...',
    loadingData: (chain) => `Завантаження даних (${chain.toUpperCase()})...`,
    noResults: 'За вибраними фільтрами монет не знайдено',
    loadError: 'Помилка завантаження:',
    htmlResponseError: 'Сервер повернув HTML замість JSON',
    noDataError: 'Не вдалося отримати дані від функції скрінера',
    ageSuffix: 'хв',
    chartPrompt: 'Натисніть на будь-який рядок токена, щоб відкрити графік DEXTools',
    chartFrameTitle: 'Графік DEXTools',
    missingPool: (name) => `Не знайдено адресу пулу для ${name}`,
    chartLabel: 'Графік:',
    openInDexTools: 'Відкрити в DEXTools ↗',
    openInDexScreener: 'DEX Screener ↗'
  }
};

function getNewTokensScreenerText() {
  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  return NTS_UI_TRANSLATIONS[lang] || NTS_UI_TRANSLATIONS.RUS;
}

function getNewTokensScreenerLanguage() {
  const lang = localStorage.getItem('selectedLanguage') || 'ENG';
  return NTS_HELP_TRANSLATIONS[lang] || NTS_HELP_TRANSLATIONS.RUS;
}

const DEXTOOLS_CHAIN_MAP = {
  solana: 'solana',
  eth: 'ether',
  ethereum: 'ether',
  base: 'base',
  bsc: 'bsc',
  ton: 'ton',
  arbitrum: 'arbitrum'
};

const GECKO_CHAIN_MAP = {
  solana: 'solana',
  eth: 'eth',
  ethereum: 'eth',
  base: 'base',
  bsc: 'bsc',
  ton: 'ton',
  arbitrum: 'arbitrum'
};

const NTS_HELP_TRANSLATIONS = {
  ENG: {
    title: 'How to use the New Token Screener',
    close: 'Close instructions',
    purpose: 'This screener helps you find newly created liquidity pools on supported DEX networks. It brings together pool age, liquidity, 5-minute trading volume, buy/sell activity, and social links so you can quickly shortlist tokens for further research. The results are a screening tool, not a guarantee of quality or an investment recommendation.',
    steps: [
      ['Choose a network.', 'Select Solana, Ethereum, Base, BSC, TON, or Arbitrum. The screener loads pools for the selected network.'],
      ['Set the filters.', 'Specify minimum liquidity, maximum pool age in minutes, and minimum 5-minute volume. Search by token name or ticker, or by token or pool address.'],
      ['Narrow the results.', 'Use “Only with socials” to show tokens with a website or social link. “More buys than sells (1h)” keeps tokens with more buys than sells in the last hour.'],
      ['Sort the table.', 'Click a column heading to sort by age, price, liquidity, 5-minute volume, or buys. Click the same heading again to reverse the order.'],
      ['Open a chart.', 'Select a token row to load its DEXTools chart below the table. Use the links in the Socials column to visit the token’s website or social pages.'],
      ['Refresh the data.', 'Click “Refresh now” to fetch the latest pools for the selected network.']
    ]
  },
  RUS: {
    title: 'Как пользоваться скринером новых токенов',
    close: 'Закрыть инструкцию',
    purpose: 'Этот скринер помогает находить недавно созданные пулы ликвидности на поддерживаемых сетях DEX. Он собирает в одном месте возраст пула, ликвидность, объём торгов за 5 минут, соотношение покупок и продаж, а также ссылки на соцсети. Это позволяет быстрее отобрать токены для дальнейшего исследования. Результаты являются инструментом первичного отбора, а не гарантией качества актива или инвестиционной рекомендацией.',
    steps: [
      ['Выберите сеть.', 'Выберите Solana, Ethereum, Base, BSC, TON или Arbitrum. Скринер загрузит пулы выбранной сети.'],
      ['Настройте фильтры.', 'Укажите минимальную ликвидность, максимальный возраст пула в минутах и минимальный объём за 5 минут. Ищите по названию или тикеру токена, адресу токена или пула.'],
      ['Сузьте результаты.', 'Фильтр «Только с соцсетями» оставляет токены со ссылкой на сайт или соцсети. «Покупок больше, чем продаж (1ч)» оставляет токены, у которых за последний час покупок больше, чем продаж.'],
      ['Отсортируйте таблицу.', 'Нажмите на заголовок столбца, чтобы сортировать по возрасту, цене, ликвидности, объёму за 5 минут или покупкам. Повторное нажатие меняет направление сортировки.'],
      ['Откройте график.', 'Нажмите на строку токена, чтобы загрузить его график DEXTools под таблицей. Ссылки в столбце «Соцсети» ведут на сайт и страницы токена.'],
      ['Обновите данные.', 'Нажмите «Обновить сейчас», чтобы загрузить последние пулы выбранной сети.']
    ]
  },
  UKR: {
    title: 'Як користуватися скрінером нових токенів',
    close: 'Закрити інструкцію',
    purpose: 'Цей скринер допомагає знаходити нещодавно створені пули ліквідності в підтримуваних мережах DEX. Він збирає в одному місці вік пулу, ліквідність, обсяг торгів за 5 хвилин, співвідношення покупок і продажів, а також посилання на соцмережі. Це дає змогу швидше відібрати токени для подальшого дослідження. Результати є інструментом первинного відбору, а не гарантією якості активу чи інвестиційною рекомендацією.',
    steps: [
      ['Оберіть мережу.', 'Оберіть Solana, Ethereum, Base, BSC, TON або Arbitrum. Скрінер завантажить пули вибраної мережі.'],
      ['Налаштуйте фільтри.', 'Задайте мінімальну ліквідність, максимальний вік пулу в хвилинах і мінімальний обсяг за 5 хвилин. Шукайте за назвою чи тикером токена, адресою токена або пулу.'],
      ['Звузьте результати.', 'Фільтр «Лише із соцмережами» залишає токени з посиланням на сайт або соцмережі. «Покупок більше, ніж продажів (1 год)» залишає токени, у яких за останню годину покупок більше, ніж продажів.'],
      ['Відсортуйте таблицю.', 'Натисніть заголовок стовпця, щоб сортувати за віком, ціною, ліквідністю, обсягом за 5 хвилин або покупками. Повторне натискання змінює напрямок сортування.'],
      ['Відкрийте графік.', 'Натисніть рядок токена, щоб завантажити його графік DEXTools під таблицею. Посилання у стовпці «Соцмережі» ведуть на сайт і сторінки токена.'],
      ['Оновіть дані.', 'Натисніть «Оновити зараз», щоб завантажити найновіші пули вибраної мережі.']
    ]
  }
};

function updateSortHeaders() {
  const sortLabels = getNewTokensScreenerText().sort;
  document.querySelectorAll('.nts-sort-th').forEach((th) => {
    const key = th.dataset.sort;
    const baseLabel = sortLabels[key] || th.textContent;
    if (key === ntsSortBy) {
      th.textContent = `${baseLabel} ${ntsSortDir === 'asc' ? '▲' : '▼'}`;
    } else {
      th.textContent = baseLabel;
    }
  });
}

async function initNewTokensScreener() {
  const helpButton = document.getElementById('nts-help-btn');
  const helpModal = document.getElementById('nts-help-modal');
  const helpTitle = document.getElementById('nts-help-title');
  const helpContent = document.getElementById('nts-help-content');
  const helpClose = document.getElementById('nts-help-close');

  const closeHelp = () => {
    if (!helpModal) return;
    helpModal.style.display = 'none';
    helpModal.setAttribute('aria-hidden', 'true');
    helpButton?.focus();
  };

  if (helpButton && helpModal && helpTitle && helpContent && helpClose) {
    helpButton.addEventListener('click', () => {
      const copy = getNewTokensScreenerLanguage();
      helpButton.title = copy.title;
      helpButton.setAttribute('aria-label', copy.title);
      helpTitle.textContent = copy.title;
      helpClose.setAttribute('aria-label', copy.close);

      const purpose = document.createElement('p');
      purpose.className = 'nts-help-purpose';
      purpose.textContent = copy.purpose;

      const steps = document.createElement('ol');
      copy.steps.forEach(([heading, description]) => {
        const item = document.createElement('li');
        const itemHeading = document.createElement('strong');
        itemHeading.textContent = heading;
        item.append(itemHeading, ` ${description}`);
        steps.append(item);
      });
      helpContent.replaceChildren(purpose, steps);
      helpModal.style.display = 'flex';
      helpModal.setAttribute('aria-hidden', 'false');
      helpClose.focus();
    });

    helpClose.addEventListener('click', closeHelp);
    helpModal.addEventListener('click', (event) => {
      if (event.target === helpModal) closeHelp();
    });
  }

  const chainButtons = document.querySelectorAll('#nts-chains .nts-chain-btn');
  chainButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      chainButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      ntsChain = btn.dataset.chain;
      fetchNewTokens();
    });
  });

  document.querySelectorAll('.nts-sort-th').forEach((th) => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (!key) return;
      if (ntsSortBy === key) {
        ntsSortDir = ntsSortDir === 'asc' ? 'desc' : 'asc';
      } else {
        ntsSortBy = key;
        ntsSortDir = key === 'age' ? 'asc' : 'desc';
      }
      updateSortHeaders();
      renderNewTokensTable();
    });
  });

  ['nts-min-liq', 'nts-max-age', 'nts-min-vol5', 'nts-search', 'nts-only-socials', 'nts-more-buys']
    .forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', renderNewTokensTable);
        el.addEventListener('change', renderNewTokensTable);
      }
    });

  const refreshBtn = document.getElementById('nts-refresh');
  if (refreshBtn) refreshBtn.addEventListener('click', fetchNewTokens);

  updateSortHeaders();
  await fetchNewTokens();
}
let drvSearchTimer = null;
const drvLoadedSymbols = new Set();
let drvItems = [];
let drvPinnedSymbol = null;

const drvApiBase = import.meta.env.DEV ? 'http://localhost:5174' : '';
const DRV_DEFAULT_SYMBOLS = [
  'BTCUSDT',
  'ETHUSDT',
  'SOLUSDT',
  'BNBUSDT',
  'XRPUSDT',
  'DOGEUSDT',
  'ADAUSDT',
  'AVAXUSDT',
  'LINKUSDT',
  'TONUSDT'
];
const DRV_BINANCE_FAPI = 'https://fapi.binance.com';

function getDerivativesApiUrls(query = '') {
  const suffix = query ? `?${query}` : '';
  return [
    `${drvApiBase}/api/derivatives${suffix}`,
    `${drvApiBase}/.netlify/functions/derivatives${suffix}`
  ];
}

async function fetchBinanceJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Binance HTTP ${response.status}`);
  return response.json();
}

async function fetchDerivativesFromBinance(symbols) {
  const [premiumAll, tickersAll] = await Promise.all([
    fetchBinanceJson(`${DRV_BINANCE_FAPI}/fapi/v1/premiumIndex`),
    fetchBinanceJson(`${DRV_BINANCE_FAPI}/fapi/v1/ticker/24hr`)
  ]);
  if (!Array.isArray(premiumAll) || !Array.isArray(tickersAll)) {
    throw new Error('Binance вернул некорректные данные деривативов');
  }

  const premiumMap = new Map(premiumAll.map((item) => [item.symbol, item]));
  const tickerMap = new Map(tickersAll.map((item) => [item.symbol, item]));
  const items = await Promise.all(symbols.map(async (symbol) => {
    const premium = premiumMap.get(symbol) || {};
    const ticker = tickerMap.get(symbol) || {};
    const markPrice = Number.parseFloat(premium.markPrice || ticker.lastPrice || 0);
    const indexPrice = Number.parseFloat(premium.indexPrice || markPrice || 0);
    const fundingRate = Number.parseFloat(premium.lastFundingRate || 0);
    const fundingPercent = fundingRate * 100;
    const priceChangePercent24h = Number.parseFloat(ticker.priceChangePercent || 0);
    const volume24hUsd = Number.parseFloat(ticker.quoteVolume || 0);
    const [oiResult, longShortResult] = await Promise.allSettled([
      fetchBinanceJson(`${DRV_BINANCE_FAPI}/fapi/v1/openInterest?symbol=${encodeURIComponent(symbol)}`),
      fetchBinanceJson(`${DRV_BINANCE_FAPI}/futures/data/globalLongShortAccountRatio?symbol=${encodeURIComponent(symbol)}&period=1h&limit=1`)
    ]);

    const openInterestContracts = oiResult.status === 'fulfilled'
      ? Number.parseFloat(oiResult.value.openInterest || 0)
      : 0;
    const openInterestUsd = openInterestContracts * markPrice;
    const longShortItem = longShortResult.status === 'fulfilled' && Array.isArray(longShortResult.value)
      ? longShortResult.value[0]
      : null;
    const longRatio = longShortItem ? Number.parseFloat(longShortItem.longAccount || 0.5) * 100 : 50;
    const shortRatio = longShortItem ? Number.parseFloat(longShortItem.shortAccount || 0.5) * 100 : 50;
    const ratio = longShortItem ? Number.parseFloat(longShortItem.longShortRatio || 1) : 1;
    const baseTicker = symbol.replace(/USDT$/, '');

    return {
      symbol,
      ticker: baseTicker,
      markPrice,
      indexPrice,
      priceChangePercent24h,
      fundingRate,
      fundingPercent,
      annualizedFundingPercent: fundingPercent * 3 * 365,
      nextFundingTime: Number(premium.nextFundingTime || 0),
      openInterestContracts,
      openInterestUsd: Number.isFinite(openInterestUsd) ? openInterestUsd : 0,
      volume24hUsd,
      oiToVolRatio: volume24hUsd > 0 ? openInterestUsd / volume24hUsd : 0,
      longRatio: Number(longRatio.toFixed(2)),
      shortRatio: Number(shortRatio.toFixed(2)),
      longShortRatio: Number(ratio.toFixed(3)),
      coinglassUrl: `https://www.coinglass.com/currencies/${baseTicker}`,
      binanceUrl: `https://www.binance.com/en/futures/${symbol}`
    };
  }));
  const totalOpenInterestUsd = items.reduce((total, item) => total + item.openInterestUsd, 0);
  const totalVolume24hUsd = items.reduce((total, item) => total + item.volume24hUsd, 0);
  const avgFundingPercent = items.length
    ? items.reduce((total, item) => total + item.fundingPercent, 0) / items.length
    : 0;
  const avgLongRatio = items.length
    ? items.reduce((total, item) => total + item.longRatio, 0) / items.length
    : 50;

  return {
    source: 'browser',
    updatedAt: new Date().toISOString(),
    items,
    summary: {
      count: items.length,
      totalOpenInterestUsd,
      totalVolume24hUsd,
      avgFundingPercent,
      avgLongRatio,
      avgShortRatio: Number((100 - avgLongRatio).toFixed(2))
    }
  };
}

function normalizeFuturesSymbol(rawInput) {
  const cleaned = String(rawInput || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  if (!cleaned || cleaned.length < 2) return null;
  if (/^[A-Z0-9]{2,15}USDT$/.test(cleaned)) return cleaned;
  if (/^[A-Z0-9]{2,12}$/.test(cleaned)) return `${cleaned}USDT`;
  return null;
}

async function ensureTickerLoaded(rawInput) {
  const symbol = normalizeFuturesSymbol(rawInput);
  if (!symbol) return;

  if (drvItems.some((item) => item.symbol === symbol)) {
    return;
  }

  if (drvLoadedSymbols.has(symbol)) {
    return;
  }
  drvLoadedSymbols.add(symbol);

  const query = `symbols=${encodeURIComponent(symbol)}`;
  let data = null;

  for (const url of getDerivativesApiUrls(query)) {
    try {
      const res = await fetch(url);
      const text = await res.text();
      if (!res.ok || text.trim().startsWith('<')) continue;

      const responseData = JSON.parse(text);
      const fetched = Array.isArray(responseData.items) ? responseData.items : [];
      if (fetched.length > 0) {
        data = responseData;
        break;
      }
    } catch (error) {
      console.warn(`Derivatives API request failed for ${symbol}`, error);
    }
  }

  if (!data) {
    try {
      data = await fetchDerivativesFromBinance([symbol]);
    } catch (error) {
      console.warn(`Unable to load ${symbol} from Binance Futures`, error);
    }
  }

  const fetched = Array.isArray(data?.items) ? data.items : [];
  if (fetched.length > 0) {
    const existingMap = new Map(drvItems.map((item) => [item.symbol, item]));
    for (const item of fetched) {
      existingMap.set(item.symbol, item);
    }
    drvItems = Array.from(existingMap.values());

    const targetItem = fetched[0];
    drvPinnedSymbol = targetItem.symbol;
    drvSelectedSymbol = targetItem.symbol;

    if (data.summary) {
      drvSummary = data.summary;
      renderDerivativesSummary();
    }
    renderDerivativesTable();
    renderDerivativesDetail();
  }

  drvLoadedSymbols.delete(symbol);
}

let drvSummary = null;
let drvSelectedSymbol = null;
let drvSortBy = 'oi';     // 'ticker' | 'price' | 'funding' | 'oi' | 'vol' | 'long'
let drvSortDir = 'desc';  // 'asc' | 'desc'

const DRV_UI_TRANSLATIONS = {
  ENG: {
    searchPlaceholder: 'Search or load a ticker (BTC, HBAR, PEPE...)',
    filterAll: 'All funding rates',
    filterPositive: 'Positive (> 0%)',
    filterNegative: 'Negative (< 0%)',
    refresh: 'Refresh now',
    helpTitle: 'Derivatives metrics guide',
    summaryOi: 'Total Open Interest',
    summaryVolume: 'Futures volume (24h)',
    summaryFunding: 'Average Funding Rate',
    summaryLongShort: 'Average Long / Short',
    sort: { ticker: 'Asset', price: 'Price / 24h', funding: 'Funding Rate', oi: 'Open Interest', vol: '24h Volume', long: 'Long / Short' },
    loading: 'Loading derivatives data...',
    selectAsset: 'Select an asset in the table for details',
    updated: (time) => `Updated: ${time}`,
    noResults: 'No assets match the selected filter',
    noData: 'No data for the selected asset',
    error: 'Error:',
    indexPrice: 'Index Price',
    nextFunding: 'Next funding',
    fundingApr: 'Funding APR (est.)',
    oiVolume: 'OI / 24h Volume',
    overview: 'Overview',
    coinglassLink: 'Open on CoinGlass ↗',
    binanceLink: 'Open Binance Futures ↗',
    soon: 'soon',
    timeLeft: (hours, mins) => `${hours}h ${mins}m`,
    close: 'Close',
    understood: 'Got it',
    helpItems: [
      ['Open Interest (OI)', 'The total value of open futures contracts in USD. Rising OI together with price can confirm that capital is entering the trend.'],
      ['Funding Rate', 'A periodic payment between long and short positions. Positive funding indicates a long bias; negative funding indicates a short bias.'],
      ['Long / Short Ratio', 'The ratio of long to short accounts, used to assess market positioning.'],
      ['OI / 24h Volume', 'Shows the size of open interest relative to the daily trading volume.'],
      ['Funding filter', 'Filters the table to show all, only positive (> 0%), or only negative (< 0%) funding rates without another network request.'],
      ['Ticker search', 'Filters loaded assets first. Enter a new ticker, such as HBAR or PEPEUSDT, and pause briefly to load its Binance Futures pair.']
    ]
  },
  RUS: {
    searchPlaceholder: 'Поиск или загрузка тикера (BTC, HBAR, PEPE...)',
    filterAll: 'Все ставки финансирования',
    filterPositive: 'Положительная (> 0%)',
    filterNegative: 'Отрицательная (< 0%)',
    refresh: 'Обновить сейчас',
    helpTitle: 'Справка по метрикам деривативов',
    summaryOi: 'Суммарный открытый интерес (OI)',
    summaryVolume: 'Объём фьючерсов (24ч)',
    summaryFunding: 'Средняя ставка финансирования',
    summaryLongShort: 'Среднее Long / Short',
    sort: { ticker: 'Актив', price: 'Цена / 24ч', funding: 'Ставка финансирования', oi: 'Открытый интерес', vol: 'Объём 24ч', long: 'Long / Short' },
    loading: 'Загрузка данных деривативов...',
    selectAsset: 'Выберите актив в таблице для подробной информации',
    updated: (time) => `Обновлено: ${time}`,
    noResults: 'Нет активов, подходящих под выбранный фильтр',
    noData: 'Нет данных по выбранному активу',
    error: 'Ошибка:',
    indexPrice: 'Индексная цена',
    nextFunding: 'До следующего фандинга',
    fundingApr: 'Годовая ставка финансирования (оценка)',
    oiVolume: 'Открытый интерес / объём 24ч',
    overview: 'Обзор',
    coinglassLink: 'Открыть на CoinGlass ↗',
    binanceLink: 'Фьючерсы на Binance ↗',
    soon: 'скоро',
    timeLeft: (hours, mins) => `${hours}ч ${mins}м`,
    close: 'Закрыть',
    understood: 'Понятно',
    helpItems: [
      ['Открытый интерес (OI)', 'Суммарная стоимость открытых фьючерсных контрактов в USD. Рост OI вместе с ценой может подтверждать приток капитала в тренд.'],
      ['Ставка финансирования (Funding Rate)', 'Периодический платёж между лонгами и шортами. Положительная ставка указывает на перевес лонгов, отрицательная — на перевес шортов.'],
      ['Соотношение Long / Short', 'Соотношение счетов с длинными и короткими позициями для оценки рыночного перекоса.'],
      ['Открытый интерес / объём 24ч', 'Показывает размер открытого интереса относительно суточного торгового объёма.'],
      ['Фильтр ставки финансирования', 'Оставляет в таблице все активы, только с положительной (> 0%) или только с отрицательной (< 0%) ставкой без дополнительных сетевых запросов.'],
      ['Поиск тикера', 'Сначала фильтрует уже загруженные активы. Введите новый тикер, например HBAR или PEPEUSDT, и немного подождите — пара загрузится с Binance Futures.']
    ]
  },
  UKR: {
    searchPlaceholder: 'Пошук або завантаження тікера (BTC, HBAR, PEPE...)',
    filterAll: 'Усі ставки фінансування',
    filterPositive: 'Додатна (> 0%)',
    filterNegative: 'Від’ємна (< 0%)',
    refresh: 'Оновити зараз',
    helpTitle: 'Довідка щодо метрик деривативів',
    summaryOi: 'Сумарний відкритий інтерес (OI)',
    summaryVolume: 'Обсяг ф’ючерсів (24 год)',
    summaryFunding: 'Середня ставка фінансування',
    summaryLongShort: 'Середнє Long / Short',
    sort: { ticker: 'Актив', price: 'Ціна / 24 год', funding: 'Ставка фінансування', oi: 'Відкритий інтерес', vol: 'Обсяг 24 год', long: 'Long / Short' },
    loading: 'Завантаження даних деривативів...',
    selectAsset: 'Виберіть актив у таблиці для докладної інформації',
    updated: (time) => `Оновлено: ${time}`,
    noResults: 'Активів за вибраним фільтром не знайдено',
    noData: 'Немає даних щодо вибраного активу',
    error: 'Помилка:',
    indexPrice: 'Індексна ціна',
    nextFunding: 'До наступного фандингу',
    fundingApr: 'Річна ставка фінансування (оцінка)',
    oiVolume: 'Відкритий інтерес / обсяг 24 год',
    overview: 'Огляд',
    coinglassLink: 'Відкрити на CoinGlass ↗',
    binanceLink: 'Ф’ючерси на Binance ↗',
    soon: 'незабаром',
    timeLeft: (hours, mins) => `${hours} год ${mins} хв`,
    close: 'Закрити',
    understood: 'Зрозуміло',
    helpItems: [
      ['Відкритий інтерес (OI)', 'Сумарна вартість відкритих ф’ючерсних контрактів у USD. Зростання OI разом із ціною може підтверджувати приплив капіталу в тренд.'],
      ['Ставка фінансування (Funding Rate)', 'Періодичний платіж між лонгами та шортами. Додатна ставка вказує на перевагу лонгів, від’ємна — на перевагу шортів.'],
      ['Співвідношення Long / Short', 'Співвідношення рахунків із довгими та короткими позиціями для оцінювання ринкового перекосу.'],
      ['Відкритий інтерес / обсяг 24 год', 'Показує розмір відкритого інтересу відносно добового торгового обсягу.'],
      ['Фільтр ставки фінансування', 'Залишає в таблиці всі активи, лише з додатною (> 0%) або лише з від’ємною (< 0%) ставкою без додаткових мережевих запитів.'],
      ['Пошук тікера', 'Спочатку фільтрує вже завантажені активи. Введіть новий тікер, наприклад HBAR або PEPEUSDT, і зачекайте — пару буде завантажено з Binance Futures.']
    ]
  }
};

function getDerivativesText(lang = localStorage.getItem('selectedLanguage') || 'ENG') {
  return DRV_UI_TRANSLATIONS[lang] || DRV_UI_TRANSLATIONS.RUS;
}

function formatCompactUsd(val) {
  const num = Number(val) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

function formatPriceUsd(val) {
  const num = Number(val) || 0;
  if (num >= 1000) return `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (num >= 1) return `$${num.toFixed(4)}`;
  if (num > 0) return `$${num.toFixed(6)}`;
  return '$0.00';
}

function formatFunding(rate) {
  const percent = Number(rate || 0) * 100;
  return `${percent >= 0 ? '+' : ''}${percent.toFixed(4)}%`;
}

function formatSignedPercent(value) {
  const percent = Number(value || 0);
  return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
}

function getDrvSortValue(item, key) {
  switch (key) {
    case 'ticker': return item.ticker || item.symbol;
    case 'price': return item.markPrice;
    case 'funding': return item.fundingRate;
    case 'oi': return item.openInterestUsd;
    case 'vol': return item.volume24hUsd;
    case 'long': return item.longShortRatio;
    default: return 0;
  }
}

function formatNextFunding(timestampMs) {
  const text = getDerivativesText();
  if (!timestampMs) return '—';
  const diffMs = timestampMs - Date.now();
  if (diffMs <= 0) return text.soon;
  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return text.timeLeft(hours, mins);
}

function updateDrvSortHeaders() {
  const sortLabels = getDerivativesText().sort;
  document.querySelectorAll('.drv-sort-th').forEach((th) => {
    const key = th.dataset.sort;
    const base = sortLabels[key] || th.textContent;
    th.textContent = key === drvSortBy ? `${base} ${drvSortDir === 'asc' ? '▲' : '▼'}` : base;
  });
}

function syncDrvHelpButtonSize() {
  const helpBtn = document.getElementById('drv-help-btn');
  const refreshBtn = document.getElementById('drv-refresh');
  if (!helpBtn || !refreshBtn) return;

  requestAnimationFrame(() => {
    const h = Math.round(refreshBtn.getBoundingClientRect().height || refreshBtn.offsetHeight);
    if (h > 0) {
      helpBtn.style.boxSizing = 'border-box';
      helpBtn.style.width = `${h}px`;
      helpBtn.style.height = `${h}px`;
      helpBtn.style.flex = `0 0 ${h}px`;
    }
  });
}

function openDerivativesHelpModal() {
  const text = getDerivativesText();
  document.getElementById('drv-help-modal')?.remove();

  const modal = document.createElement('div');
  modal.id = 'drv-help-modal';
  modal.className = 'drv-modal-backdrop';
  modal.innerHTML = `
    <div class="drv-modal-card" role="dialog" aria-modal="true">
      <div class="drv-modal-head">
        <h3>${text.helpTitle}</h3>
        <button id="drv-help-close" type="button" aria-label="${text.close}">×</button>
      </div>
      <ul class="drv-modal-list">
        ${text.helpItems.map(([title, description]) => `<li><b>${escapeHtml(title)}</b> — ${escapeHtml(description)}</li>`).join('')}
      </ul>
      <div class="drv-modal-foot">
        <button id="drv-help-ok" type="button">${text.understood}</button>
      </div>
    </div>
  `;

  const closeModal = () => {
    modal.remove();
    document.removeEventListener('keydown', onEsc);
  };
  const onEsc = (e) => {
    if (e.key === 'Escape') closeModal();
  };

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.body.appendChild(modal);
  document.addEventListener('keydown', onEsc);
  document.getElementById('drv-help-close')?.addEventListener('click', closeModal);
  document.getElementById('drv-help-ok')?.addEventListener('click', closeModal);
}

async function initDerivativesBoard() {
  document.querySelectorAll('.drv-sort-th').forEach((th) => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (!key) return;
      if (drvSortBy === key) {
        drvSortDir = drvSortDir === 'asc' ? 'desc' : 'asc';
      } else {
        drvSortBy = key;
        drvSortDir = key === 'ticker' ? 'asc' : 'desc';
      }
      updateDrvSortHeaders();
      renderDerivativesTable();
    });
  });

const searchInput = document.getElementById('drv-search');
if (searchInput) {
  searchInput.addEventListener('input', () => {
    renderDerivativesTable();
    clearTimeout(drvSearchTimer);
    const val = searchInput.value.trim();
    if (val.length >= 2) {
      drvSearchTimer = setTimeout(() => {
        ensureTickerLoaded(val);
      }, 450);
    }
  });
}

const fundingFilter = document.getElementById('drv-funding-filter');
if (fundingFilter) {
  fundingFilter.addEventListener('change', renderDerivativesTable);
}

  document.getElementById('drv-refresh')?.addEventListener('click', fetchDerivatives);
  document.getElementById('drv-help-btn')?.addEventListener('click', openDerivativesHelpModal);

  syncDrvHelpButtonSize();
  window.addEventListener('resize', syncDrvHelpButtonSize);
  updateDrvSortHeaders();
  await fetchDerivatives();
}

async function fetchDerivatives() {
  const text = getDerivativesText();
  const tbody = document.getElementById('drv-tbody');
  if (tbody) {
    tbody.innerHTML = `<tr><td colspan="6" class="drv-empty">${text.loading}</td></tr>`;
  }

  try {
    let data = null;
    let lastErr = null;

    for (const url of getDerivativesApiUrls()) {
      try {
        const res = await fetch(url);
        const text = await res.text();
        if (!res.ok) {
          lastErr = new Error(`HTTP ${res.status}`);
          continue;
        }
        if (text.trim().startsWith('<')) {
          lastErr = new Error('Сервер вернул HTML вместо JSON');
          continue;
        }
        data = JSON.parse(text);
        break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (!data) {
      try {
        data = await fetchDerivativesFromBinance(DRV_DEFAULT_SYMBOLS);
      } catch (error) {
        const apiError = lastErr?.message || 'функция хостинга недоступна';
        throw new Error(`${apiError}; прямой запрос к Binance: ${error.message}`);
      }
    }

    drvItems = Array.isArray(data.items) ? data.items : [];
    drvSummary = data.summary || null;
    drvItems.forEach((item) => drvLoadedSymbols.add(item.symbol));

    const updatedEl = document.getElementById('drv-updated-at');
    if (updatedEl && data.updatedAt) {
      const dt = new Date(data.updatedAt);
      updatedEl.textContent = text.updated(dt.toLocaleTimeString());
    }

    if (!drvSelectedSymbol && drvItems.length > 0) {
      drvSelectedSymbol = drvItems[0].symbol;
    }

    renderDerivativesSummary();
    renderDerivativesTable();
    renderDerivativesDetail();
  } catch (error) {
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="6" class="drv-empty drv-error">${text.error} ${escapeHtml(error.message)}</td></tr>`;
    }
  }
}
function renderDerivativesSummary() {
  const oiEl = document.getElementById('drv-sum-oi');
  const volEl = document.getElementById('drv-sum-vol');
  const fundEl = document.getElementById('drv-sum-funding');
  const lsEl = document.getElementById('drv-sum-ls');

  if (!drvSummary) return;

  if (oiEl) oiEl.textContent = formatCompactUsd(drvSummary.totalOpenInterestUsd);
  if (volEl) volEl.textContent = formatCompactUsd(drvSummary.totalVolume24hUsd);

  if (fundEl) {
    const f = Number(drvSummary.avgFundingPercent || 0);
    fundEl.textContent = `${f >= 0 ? '+' : ''}${f.toFixed(4)}%`;
    fundEl.className = `drv-stat-value ${f > 0 ? 'pos' : f < 0 ? 'neg' : ''}`;
  }

if (lsEl) {
    const l = Number(drvSummary.avgLongRatio || 50).toFixed(1);
    const s = Number(drvSummary.avgShortRatio || 50).toFixed(1);
    lsEl.textContent = `${l}% / ${s}%`;
  }
}

function renderDerivativesTable() {
  const tbody = document.getElementById('drv-tbody');
  if (!tbody) return;
  const text = getDerivativesText();

  const query = (document.getElementById('drv-search')?.value || '')
    .trim()
    .toLowerCase();
  const fundingFilter = document.getElementById('drv-funding-filter')?.value || 'all';

  const filtered = drvItems.filter((item) => {
    const funding = Number(item.fundingRate ?? 0);
    if (fundingFilter === 'positive' && !(funding > 0)) return false;
    if (fundingFilter === 'negative' && !(funding < 0)) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (drvPinnedSymbol) {
      if (a.symbol === drvPinnedSymbol && b.symbol !== drvPinnedSymbol) return -1;
      if (b.symbol === drvPinnedSymbol && a.symbol !== drvPinnedSymbol) return 1;
    }

    if (query) {
      const aMatch =
        String(a.ticker || '').toLowerCase().includes(query) ||
        String(a.symbol || '').toLowerCase().includes(query);
      const bMatch =
        String(b.ticker || '').toLowerCase().includes(query) ||
        String(b.symbol || '').toLowerCase().includes(query);
      if (aMatch && !bMatch) return -1;
      if (bMatch && !aMatch) return 1;
    }

    const dir = drvSortDir === 'asc' ? 1 : -1;
    const valA = getDrvSortValue(a, drvSortBy);
    const valB = getDrvSortValue(b, drvSortBy);

    if (typeof valA === 'string' || typeof valB === 'string') {
      return String(valA).localeCompare(String(valB)) * dir;
    }
    return (Number(valA) - Number(valB)) * dir;
  });

  if (sorted.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="drv-empty">${text.noResults}</td></tr>`;
    return;
  }

  tbody.innerHTML = sorted
    .map((item) => {
      const isSelected = item.symbol === drvSelectedSymbol;
      const isPinned = item.symbol === drvPinnedSymbol;
      const funding = Number(item.fundingRate ?? 0);
      const change24h = Number(item.priceChangePercent24h ?? 0);
      const longRatio = Number(item.longRatio ?? 50);
      const shortRatio = Number(item.shortRatio ?? 50);

      return `
        <tr class="drv-row ${isSelected ? 'selected' : ''} ${isPinned ? 'pinned' : ''}" data-symbol="${item.symbol}">
          <td>
            <div class="drv-asset-cell">
              <strong>${item.ticker}${isPinned ? ' ★' : ''}</strong>
              <span>${item.symbol}</span>
            </div>
          </td>
          <td>
            <div>${formatPriceUsd(item.markPrice)}</div>
            <div class="${change24h >= 0 ? 'pos' : 'neg'}">${formatSignedPercent(change24h)}</div>
          </td>
          <td class="${funding >= 0 ? 'pos' : 'neg'}">${formatFunding(funding)}</td>
          <td>${formatCompactUsd(item.openInterestUsd)}</td>
          <td>${formatCompactUsd(item.volume24hUsd)}</td>
          <td>
            <div class="drv-ls-text">
              <span class="pos">${longRatio.toFixed(1)}%</span> /
              <span class="neg">${shortRatio.toFixed(1)}%</span>
            </div>
            <div class="drv-ls-bar">
              <div class="drv-ls-long" style="width:${Math.max(0, Math.min(100, longRatio))}%"></div>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('.drv-row').forEach((row) => {
    row.addEventListener('click', () => {
      drvSelectedSymbol = row.dataset.symbol;
      renderDerivativesTable();
      renderDerivativesDetail();
    });
  });
}

function renderDerivativesDetail() {
  const titleEl = document.getElementById('drv-detail-title');
  const contentEl = document.getElementById('drv-detail-content');
  if (!titleEl || !contentEl) return;
  const text = getDerivativesText();

  const item = drvItems.find((x) => x.symbol === drvSelectedSymbol) || drvItems[0];
  if (!item) {
    titleEl.textContent = text.noData;
    contentEl.innerHTML = '';
    return;
  }

  const apr = Number(item.annualizedFundingPercent || 0);
  const oiRatio = Number(item.oiToVolRatio || 0);

  titleEl.innerHTML = `${text.overview}: <b>${escapeHtml(item.ticker)}</b> (${escapeHtml(item.symbol)})`;
  contentEl.innerHTML = `
    <div class="drv-detail-grid">
      <div><span>${text.indexPrice}:</span> <strong>${formatPriceUsd(item.indexPrice)}</strong></div>
      <div><span>${text.nextFunding}:</span> <strong>${formatNextFunding(item.nextFundingTime)}</strong></div>
      <div><span>${text.fundingApr}:</span> <strong class="${apr >= 0 ? 'pos' : 'neg'}">${apr >= 0 ? '+' : ''}${apr.toFixed(1)}%</strong></div>
      <div><span>${text.oiVolume}:</span> <strong>${oiRatio.toFixed(2)}x</strong></div>
    </div>
    <div class="drv-detail-links">
      <a href="${escapeHtml(item.coinglassUrl)}" target="_blank" rel="noopener noreferrer">${text.coinglassLink}</a>
      <a href="${escapeHtml(item.binanceUrl)}" target="_blank" rel="noopener noreferrer">${text.binanceLink}</a>
    </div>
  `;
}
async function fetchNewTokens() {
  const tbody = document.getElementById('nts-tbody');
  const uiText = getNewTokensScreenerText();
  if (tbody) {
    tbody.innerHTML = `<tr><td colspan="7" style="padding:16px; text-align:center;">${uiText.loadingData(ntsChain)}</td></tr>`;
  }

  const urls = [
    `/api/screener?chain=${encodeURIComponent(ntsChain)}`,
    `/.netlify/functions/screener?chain=${encodeURIComponent(ntsChain)}`
  ];

  try {
    let data = null;
    let lastError = null;

    for (const url of urls) {
      try {
        const res = await fetch(url);
        const text = await res.text();
        if (!res.ok) {
          lastError = new Error(`HTTP ${res.status}`);
          continue;
        }
        if (text.trim().startsWith('<')) {
          lastError = new Error(uiText.htmlResponseError);
          continue;
        }
        data = JSON.parse(text);
        break;
      } catch (e) {
        lastError = e;
      }
    }

    if (!data) {
      throw lastError || new Error(uiText.noDataError);
    }

    ntsPools = Array.isArray(data.pools) ? data.pools : [];
    renderNewTokensTable();
  } catch (err) {
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="7" style="padding:16px; text-align:center; color:#ff6b6b;">${uiText.loadError} ${escapeHtml(err.message)}</td></tr>`;
    }
  }
}

function buildSocialsHtml(p) {
  const links = [];
  const seen = new Set();

  const normalizeLabel = (rawType, url) => {
    const t = String(rawType || '').trim().toLowerCase();
    const u = String(url || '').trim().toLowerCase();

    if (t === 'twitter' || t === 'x' || u.includes('x.com') || u.includes('twitter.com')) {
      return 'X';
    }
    if (t === 'telegram' || t === 'tg' || u.includes('t.me') || u.includes('telegram')) {
      return 'TG';
    }
    if (t === 'website' || t === 'web' || t === 'site') {
      return 'WEB';
    }
    return t ? t.toUpperCase().slice(0, 5) : 'WEB';
  };

  const addLink = (rawUrl, rawType, color) => {
    if (!rawUrl) return;
    let url = String(rawUrl).trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    if (seen.has(url)) return;
    seen.add(url);

    const label = normalizeLabel(rawType, url);
    links.push(
      `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" style="color:${color}; text-decoration:underline; margin-right:6px; font-size:12px;">${escapeHtml(label)}</a>`
    );
  };

  const candidatesSocials = [
    ...(Array.isArray(p.socials) ? p.socials : []),
    ...(Array.isArray(p.info?.socials) ? p.info.socials : []),
    ...(Array.isArray(p.links) ? p.links : [])
  ];

  candidatesSocials.forEach((s) => {
    const url = typeof s === 'string' ? s : (s?.url || s?.link || s?.href);
    const type = typeof s === 'object' ? (s?.type || s?.platform || s?.name) : '';
    addLink(url, type, '#00ff88');
  });

  const candidatesWebsites = [
    ...(Array.isArray(p.websites) ? p.websites : []),
    ...(Array.isArray(p.info?.websites) ? p.info.websites : [])
  ];

  candidatesWebsites.forEach((w) => {
    const url = typeof w === 'string' ? w : (w?.url || w?.link || w?.href);
    addLink(url, 'web', '#7dd3fc');
  });

  addLink(p.twitter || p.x || p.twitterUrl, 'twitter', '#00ff88');
  addLink(p.telegram || p.tg || p.telegramUrl, 'telegram', '#00ff88');
  addLink(p.website || p.web || p.websiteUrl, 'web', '#7dd3fc');

  return links.length > 0 ? links.join('') : '—';
}
function renderNewTokensTable() {
  const tbody = document.getElementById('nts-tbody');
  if (!tbody) return;
  const text = getNewTokensScreenerText();

  const minLiq = Number(document.getElementById('nts-min-liq')?.value) || 0;
  const maxAge = Number(document.getElementById('nts-max-age')?.value) || Infinity;
  const minVol5 = Number(document.getElementById('nts-min-vol5')?.value) || 0;
  const search = (document.getElementById('nts-search')?.value || '').trim().toLowerCase();
  const onlySocials = Boolean(document.getElementById('nts-only-socials')?.checked);
  const moreBuys = Boolean(document.getElementById('nts-more-buys')?.checked);

  const filtered = ntsPools.filter((p) => {
    if ((p.liquidityUsd || 0) < minLiq) return false;
    if ((p.ageMinutes ?? Infinity) > maxAge) return false;
    if ((p.volume?.m5 || 0) < minVol5) return false;
    if (moreBuys && (p.txnsH1?.buys || 0) <= (p.txnsH1?.sells || 0)) return false;

    const hasSocials = (Array.isArray(p.socials) && p.socials.length > 0) ||
      (Array.isArray(p.websites) && p.websites.length > 0);
    if (onlySocials && !hasSocials) return false;

    if (search) {
      const matchName = (p.name || '').toLowerCase().includes(search);
      const matchAddr = (p.tokenAddress || '').toLowerCase().includes(search) ||
        (p.poolAddress || '').toLowerCase().includes(search);
      if (!matchName && !matchAddr) return false;
    }

    return true;
  });

  const getSortVal = (p) => {
    switch (ntsSortBy) {
      case 'age': return p.ageMinutes ?? Infinity;
      case 'price': return p.priceUsd || 0;
      case 'liq': return p.liquidityUsd || 0;
      case 'vol5': return p.volume?.m5 || 0;
      case 'buys': return p.txnsH1?.buys || 0;
      default: return 0;
    }
  };

  filtered.sort((a, b) => {
    const valA = getSortVal(a);
    const valB = getSortVal(b);
    return ntsSortDir === 'asc' ? valA - valB : valB - valA;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="padding:16px; text-align:center; opacity:0.75;">${text.noResults}</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((p) => {
    const priceNum = Number(p.priceUsd) || 0;
    const priceStr = priceNum < 0.01 ? `$${priceNum.toExponential(2)}` : `$${priceNum.toFixed(4)}`;
    const dexChain = p.dextoolsChain || DEXTOOLS_CHAIN_MAP[ntsChain] || ntsChain;
    const poolAddr = p.poolAddress || p.address || p.id || '';
    const socialsHtml = buildSocialsHtml(p);

    return `
      <tr class="nts-row"
          data-chain="${escapeHtml(dexChain)}"
          data-raw-chain="${escapeHtml(ntsChain)}"
          data-pool="${escapeHtml(poolAddr)}"
          data-name="${escapeHtml(p.name)}"
          style="border-top:1px solid rgba(255,255,255,0.06); cursor:pointer;">
        <td style="padding:8px 10px; font-weight:600;">${escapeHtml(p.name)}</td>
        <td style="padding:8px 10px;">${p.ageMinutes ?? '?'} ${text.ageSuffix}</td>
        <td style="padding:8px 10px;">${priceStr}</td>
        <td style="padding:8px 10px;">$${Math.round(p.liquidityUsd || 0).toLocaleString()}</td>
        <td style="padding:8px 10px;">$${Math.round(p.volume?.m5 || 0).toLocaleString()}</td>
        <td style="padding:8px 10px;">
          <span style="color:#00ff88;">${p.txnsH1?.buys || 0}</span> /
          <span style="color:#ff6b6b;">${p.txnsH1?.sells || 0}</span>
        </td>
        <td style="padding:8px 10px;">${socialsHtml}</td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('.nts-row').forEach((row) => {
    row.addEventListener('click', () => {
      tbody.querySelectorAll('.nts-row').forEach((r) => (r.style.background = ''));
      row.style.background = 'rgba(0, 255, 136, 0.14)';

      const chain = row.dataset.chain;
      const rawChain = row.dataset.rawChain;
      const pool = row.dataset.pool;
      const name = row.dataset.name;
      const frame = document.getElementById('nts-dextools-frame');
      const title = document.getElementById('nts-chart-title');
      const chartBox = document.getElementById('nts-chart-box');

      if (!pool) {
        if (title) title.textContent = text.missingPool(name);
        return;
      }

      const geckoNetwork = GECKO_CHAIN_MAP[rawChain] || rawChain;
      const dextoolsPageUrl = `https://www.dextools.io/app/en/${chain}/pair-explorer/${pool}`;
      const dexscreenerUrl = `https://dexscreener.com/${rawChain === 'eth' ? 'ethereum' : rawChain}/${pool}`;

      if (title) {
        title.innerHTML = `
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
            <span>${text.chartLabel} <b>${escapeHtml(name)}</b> (${rawChain.toUpperCase()})</span>
            <span style="display:flex; gap:10px;">
              <a href="${dextoolsPageUrl}" target="_blank" rel="noopener noreferrer" style="color:#00ff88; text-decoration:underline; font-size:12px;">${text.openInDexTools}</a>
              <a href="${dexscreenerUrl}" target="_blank" rel="noopener noreferrer" style="color:#7dd3fc; text-decoration:underline; font-size:12px;">${text.openInDexScreener}</a>
            </span>
          </div>
        `;
      }

      if (frame) {
        frame.src = `https://www.geckoterminal.com/${geckoNetwork}/pools/${pool}?embed=1&info=0&swaps=0&grayscale=0&light_chart=0`;
      }

      if (chartBox) {
        chartBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  });
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}