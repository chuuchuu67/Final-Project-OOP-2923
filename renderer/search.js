const { ipcRenderer } = require('electron');

const inputEl = document.getElementById('animeInput');
const searchBtn = document.getElementById('searchBtn');
const resultDiv = document.getElementById('result');

let currentResults = [];

// Function to scroll to results
function scrollToResults() {
  resultDiv.scrollIntoView({ behavior: 'smooth' });
}

// Search function
searchBtn.addEventListener('click', async () => {
  const query = inputEl.value.trim();

  if (!query) {
    resultDiv.innerHTML = '<p class="meta">Please enter an anime name.</p>';
    return;
  }

  const url = `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&sfw`;

  try {
    resultDiv.innerHTML = '<p class="meta">Loading…</p>';

    const res = await fetch(url);
    const data = await res.json();
    const animeResults = data.data;

    if (!animeResults || !animeResults.length) {
      resultDiv.innerHTML = '<p class="meta">No results found.</p>';
      return;
    }

    currentResults = animeResults;

    // In the search results mapping, change this part:
resultDiv.innerHTML = animeResults
  .map(
    (anime) => `
    <div class="anime-card" data-id="${anime.mal_id}">
      <img src="${anime.images?.jpg?.image_url || ''}" alt="${anime.title}">
      <h3>${anime.title}</h3>
      <p class="meta">⭐ ${anime.score || 'N/A'} • 📺 ${anime.episodes || 'N/A'} eps</p>
      <div class="actions">
        <button class="btn view-btn" data-id="${anime.mal_id}">View Details</button>
        <!-- REMOVE the "Add to Watchlist" button from here -->
      </div>
    </div>
  `
  )
  .join('');

    // Auto-scroll to results
    scrollToResults();

  } catch (error) {
    console.error('Search error:', error);
    resultDiv.innerHTML = '<p class="meta" style="color:#ff6b6b">Error fetching data. Try again.</p>';
  }
});

// Handle button clicks
document.addEventListener('click', (e) => {
  // View Details button
  if (e.target.classList.contains('view-btn')) {
    const animeId = e.target.getAttribute('data-id');
    const anime = currentResults.find(a => a.mal_id == animeId);
    
    if (anime) {
      window.location.href = `details.html?id=${animeId}`;
    }
  }

  // Add to Watchlist button
  if (e.target.classList.contains('add-btn')) {
    const animeId = e.target.getAttribute('data-id');
    const anime = currentResults.find(a => a.mal_id == animeId);
    
    if (anime) {
      const animeData = {
        id: anime.mal_id,
        title: anime.title,
        image: anime.images?.jpg?.image_url || '',
        score: anime.score,
        episodesTotal: anime.episodes,
        genres: anime.genres?.map(g => g.name) || [],
        synopsis: anime.synopsis || '',
        link: anime.url,
        watchedEpisodes: 0,
        review: '',
        addedAt: new Date().toISOString()
      };

      ipcRenderer.send('save-itinerary', animeData);
      alert(`"${anime.title}" added to your Watchlist!`);
    }
  }
});

// Also allow Enter key to search
inputEl.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    searchBtn.click();
  }
});