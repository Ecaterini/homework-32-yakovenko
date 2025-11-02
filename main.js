// OMDb config
const API_URL = 'https://www.omdbapi.com/';
const API_KEY = '18b8609f';

//  DOM
const moviesListElement = document.getElementById('movies-list');
const searchInput = document.getElementById('search');
const statusElement = document.getElementById('status');

// Дополнительные секции(домашняя страница)
const popularChipsEl = document.getElementById('popular-chips');
const quickGridEl    = document.getElementById('quick-grid');
const popularEl      = document.getElementById('popular');
const quickEl        = document.getElementById('quick');
const recentEl       = document.getElementById('recent');
const recentChipsEl  = document.getElementById('recent-chips');

//  State
let controller = null;   // отмена предыдущего запроса
let debounceTimer = null;

// Utils
const placeholder = (src) =>
  !src || src === 'N/A'
    ? 'https://via.placeholder.com/300x450?text=No+Poster'
    : src;

const clearMovies = () => { moviesListElement.innerHTML = ''; };
const showStatus  = (msg) => { statusElement.textContent = msg; };

//  Data (search)
async function fetchMovies(query) {
  if (!query.trim()) return [];

  if (controller) controller.abort();
  controller = new AbortController();

  const url = `${API_URL}?apikey=${API_KEY}&s=${encodeURIComponent(query)}`;
  const response = await fetch(url, { signal: controller.signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const data = await response.json();
  if (data.Response === 'False') throw new Error(data.Error);

  return data.Search || [];
}

//Render (search results)
function renderMovies(movies) {
  clearMovies();

  movies.forEach(({ Title, Year, Type, Poster }) => {
    const item = document.createElement('div');
    item.className = 'movie';

    item.innerHTML = `
      <img class="movie__image" src="${placeholder(Poster)}" alt="${Title} ${Year}" />
      <div class="movie__info">
        <h3 class="movie__title">${Title}</h3>
        <p class="movie__meta">${Year} • ${Type}</p>
      </div>
    `;

    moviesListElement.append(item);
  });
}

// Live search
searchInput.addEventListener('input', () => {
  const query = searchInput.value.trim();

  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(async () => {
    if (!query) {
      clearMovies();
      showStatus('Start typing to search movies...');
      toggleHomeSections('');
      return;
    }

    showStatus('Searching...');
    try {
      const movies = await fetchMovies(query);
      renderMovies(movies);
      showStatus(`Found: ${movies.length}`);

      saveRecent(query);
      renderRecent();
      toggleHomeSections(query);
    } catch (error) {
      clearMovies();
      showStatus(error.message || 'Error');
      console.error(error);
    }
  }, 400);
});

showStatus('Start typing to search movies...');


// Популярные запросы
const POPULAR_QUERIES = [
  'superman','batman','matrix','harry potter','spider-man',
  'star wars','lord of the rings','avatar','inception','interstellar'
];

// Рекомендованные фильмы (quick picks)
const QUICK_TITLES = [
  'Inception','Interstellar','The Dark Knight','The Matrix',
  'Avatar','The Lord of the Rings: The Fellowship of the Ring',
  'Gladiator','Fight Club'
];

function makeChip(text, onclick){
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  b.textContent = text;
  b.addEventListener('click', onclick);
  return b;
}

// рендер популярных фильмов
function renderPopular() {
  if (!popularChipsEl) return;
  popularChipsEl.innerHTML = '';
  POPULAR_QUERIES.forEach(q => {
    popularChipsEl.append(
      makeChip(q, () => {
        searchInput.value = q;
        searchInput.dispatchEvent(new Event('input', { bubbles:true }));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      })
    );
  });
}

// recent searches
function loadRecent() {
  try { return JSON.parse(localStorage.getItem('recent_searches') || '[]'); }
  catch { return []; }
}
function saveRecent(query) {
  const list = loadRecent();
  const q = query.trim();
  if(!q) return;
  const existIdx = list.findIndex(x => x.toLowerCase() === q.toLowerCase());
  if (existIdx !== -1) list.splice(existIdx,1);
  list.unshift(q);
  localStorage.setItem('recent_searches', JSON.stringify(list.slice(0, 8)));
}
function renderRecent() {
  if (!recentChipsEl || !recentEl) return;
  const arr = loadRecent();
  recentChipsEl.innerHTML = '';
  if (!arr.length) { recentEl.classList.add('hidden'); return; }
  recentEl.classList.remove('hidden');
  arr.forEach(q => {
    recentChipsEl.append(
      makeChip(q, () => {
        searchInput.value = q;
        searchInput.dispatchEvent(new Event('input', { bubbles:true }));
      })
    );
  });
}

// получить данные по точному названию (для quick picks)
async function fetchByTitle(title) {
  const url = `${API_URL}?apikey=${API_KEY}&t=${encodeURIComponent(title)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.Response === 'False') throw new Error(data.Error);
  return data;
}

// отрисовать карточку фильма
function appendMovieCard(container, { Title, Year, Type, Poster }) {
  const item = document.createElement('div');
  item.className = 'movie';
  item.innerHTML = `
    <img class="movie__image" src="${placeholder(Poster)}" alt="${Title} ${Year}">
    <div class="movie__info">
      <h3 class="movie__title">${Title}</h3>
      <p class="movie__meta">${Year} • ${Type || 'movie'}</p>
    </div>
  `;
  container.append(item);
}

// загрузить и показать quick picks
async function renderQuickPicks() {
  if (!quickGridEl) return;
  quickGridEl.innerHTML = '';
  for (const t of QUICK_TITLES) {
    try {
      const m = await fetchByTitle(t);
      appendMovieCard(quickGridEl, m);
    } catch (e) {
    }
  }
}

// показать/скрыть домашние секции при вводе
function toggleHomeSections(activeQuery) {
  const showHome = !activeQuery.trim();
  [popularEl, quickEl, recentEl].forEach(el => {
    if (!el) return;
    if (showHome) el.classList.remove('hidden'); else el.classList.add('hidden');
  });
}

renderPopular();
renderQuickPicks();
renderRecent();
toggleHomeSections('');
