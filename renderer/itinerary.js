const { ipcRenderer } = require('electron');

let selectedAnime = null;

// Receive anime object from main and render details
ipcRenderer.on('country-selected', (event, anime) => {
  selectedAnime = anime;

  document.getElementById('title').textContent = `Details: ${anime.title}`;

  const d = document.getElementById('animeDetail');
  const genres = (anime.genres || []).map(g => `<span class="badge">${g.name}</span>`).join('');
  d.innerHTML = `
    <div style="display:flex;gap:16px;align-items:flex-start;background:rgba(16,26,51,.85);border:1px solid #1c2a44;border-radius:14px;padding:14px;">
      <img src="${anime?.images?.jpg?.image_url || ''}" alt="${anime.title}" width="220" height="320" style="object-fit:cover;border-radius:10px;">
      <div style="flex:1;">
        <h2 style="margin:0 0 6px;">${anime.title}</h2>
        <div class="meta"><b>Score:</b> ${anime.score ?? 'N/A'} • <b>Episodes:</b> ${anime.episodes ?? '—'} • <b>Rating:</b> ${anime.rating ?? '—'}</div>
        <div class="badges" style="margin:8px 0 10px">${genres}</div>
        <p>${anime.synopsis || 'No synopsis available.'}</p>
        <div class="actions" style="margin-top:10px;">
          <a href="${anime.url}" target="_blank">View on MyAnimeList</a>
        </div>
      </div>
    </div>
  `;

  const epInput = document.getElementById('dateInput');
  epInput.value = 0;
  if (typeof anime.episodes === 'number' && anime.episodes > 0) epInput.max = anime.episodes;
});

// ---------- CREATE ----------
document.getElementById('saveBtn').addEventListener('click', async () => {
  if (!selectedAnime) return alert('No anime selected.');

  const watched = Number(document.getElementById('dateInput').value || 0);
  const review = document.getElementById('planInput').value.trim();
  if (Number.isNaN(watched) || watched < 0) return alert('Enter a valid episode count.');

  const payload = {
    id: selectedAnime.mal_id,
    title: selectedAnime.title,
    image: selectedAnime?.images?.jpg?.image_url || '',
    score: selectedAnime.score ?? null,
    episodesTotal: selectedAnime.episodes ?? null,
    genres: (selectedAnime.genres || []).map(g => g.name),
    synopsis: selectedAnime.synopsis || '',
    link: selectedAnime.url,
    watchedEpisodes: watched,
    review: review,
    addedAt: new Date().toISOString()
  };

  ipcRenderer.send('save-itinerary', payload);
  alert('Added to your list!');
  await renderList();
});

// ---------- READ ----------
async function loadAll() {
  const list = await ipcRenderer.invoke('load-itineraries');
  return Array.isArray(list) ? list : [];
}

function cardHTML(item) {
  const id = String(item.id);
  const chips = (item.genres || []).map(g => `<span class="badge">${g}</span>`).join('');
  return `
    <div class="anime-item" style="background:rgba(16,26,51,.85);border:1px solid #1c2a44;border-radius:14px;padding:12px;margin:10px 0;">
      <div style="display:flex;gap:14px;align-items:flex-start;">
        <img src="${item.image}" alt="${item.title}" width="90" height="120" style="object-fit:cover;border-radius:10px;">
        <div style="flex:1;">
          <h3 style="margin:0 0 6px;">${item.title}</h3>
          <div class="meta" style="margin-bottom:6px;"><b>Score:</b> ${item.score ?? 'N/A'} • <b>Ep:</b> ${item.episodesTotal ?? '—'}</div>
          <div class="badges">${chips}</div>
          <a href="${item.link}" target="_blank" style="color:#64ffda;">MyAnimeList</a>

          <div style="margin-top:10px;">
            <label><b>Episodes Watched:</b></label><br>
            <input type="number" id="ep-${id}" min="0" value="${item.watchedEpisodes ?? 0}" style="width:120px;">
          </div>
          <div style="margin-top:10px;">
            <label><b>Your Review:</b></label><br>
            <textarea id="rv-${id}" rows="3" style="width:100%;">${item.review || ''}</textarea>
          </div>

          <div style="margin-top:10px;display:flex;gap:8px;">
            <button onclick="updateItem('${id}')" class="btn" style="background:linear-gradient(90deg,#00d4ff,#05b6f0);color:#001018;">Save Update</button>
            <button onclick="deleteItem('${id}')" class="btn" style="background:linear-gradient(90deg,#ff4d66,#ff6f86);color:#fff;">Delete</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function renderList() {
  const list = await loadAll();
  const root = document.getElementById('listContainer');
  root.innerHTML = list.length ? list.map(cardHTML).join('') : '<p class="meta">Your list is empty.</p>';
}

// ---------- UPDATE ----------
window.updateItem = async (id) => {
  const ep = document.getElementById(`ep-${id}`);
  const rv = document.getElementById(`rv-${id}`);
  const watchedEpisodes = Number(ep.value || 0);
  const review = rv.value.trim();

  if (Number.isNaN(watchedEpisodes) || watchedEpisodes < 0) {
    alert('Enter a valid episode count.');
    return;
  }

  await ipcRenderer.invoke('update-itinerary', { id, watchedEpisodes, review });
  alert('Updated!');
  await renderList();
};

// ---------- DELETE ----------
window.deleteItem = async (id) => {
  if (!confirm('Delete this from your list?')) return;
  await ipcRenderer.invoke('delete-itinerary', id);
  await renderList();
};

// initial load
renderList();
