const { ipcRenderer } = require('electron');

// Get the anime ID from URL
const urlParams = new URLSearchParams(window.location.search);
const animeId = urlParams.get('id');

// Load anime details when page loads
document.addEventListener('DOMContentLoaded', () => {
    if (animeId) {
        loadAnimeDetails(animeId);
    } else {
        // Show landing page message
        document.getElementById('animeDetail').innerHTML = `
            <div class="details-landing">
                <p>Search for an anime first, then click "View Details" to see detailed information here.</p>
                <a href="search.html" class="btn">Search Anime</a>
            </div>
        `;
    }
});

async function loadAnimeDetails(id) {
    try {
        console.log('Loading anime details for ID:', id);
        
        const response = await fetch(`https://api.jikan.moe/v4/anime/${id}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Anime data received:', data);
        
        const anime = data.data;
        
        if (anime) {
            renderAnimeDetails(anime);
        } else {
            throw new Error('No anime data found');
        }
        
    } catch (error) {
        console.error('Error loading anime details:', error);
        document.getElementById('animeDetail').innerHTML = `
            <div class="error-message">
                <p>Error loading anime details: ${error.message}</p>
                <a href="search.html" class="btn">Back to Search</a>
            </div>
        `;
    }
}

function renderAnimeDetails(anime) {
    const animeDetail = document.getElementById('animeDetail');
    const addForm = document.getElementById('addToWatchlistForm');
    
    console.log('Rendering anime:', anime.title);

    animeDetail.innerHTML = `
        <div class="anime-detail-content">
            <img src="${anime.images?.jpg?.image_url || ''}" 
                 alt="${anime.title}" 
                 class="anime-detail-image">
            <div class="anime-detail-info">
                <h2>${anime.title}</h2>
                
                <div class="detail-meta">
                    <span class="meta-item">⭐ ${anime.score || 'N/A'}</span>
                    <span class="meta-item">📺 ${anime.episodes || 'N/A'} episodes</span>
                    <span class="meta-item">📊 ${anime.rating || 'N/A'}</span>
                    <span class="meta-item">📅 ${anime.year || 'N/A'}</span>
                    <span class="meta-item">🔄 ${anime.status || 'N/A'}</span>
                </div>

                <div class="genres">
                    ${anime.genres?.map(genre => 
                        `<span class="genre-tag">${genre.name}</span>`
                    ).join('') || '<span class="genre-tag">No genres</span>'}
                </div>

                <div class="synopsis">
                    <h4>Synopsis</h4>
                    <p>${anime.synopsis || 'No synopsis available.'}</p>
                </div>

                ${anime.url ? `
                    <div class="actions">
                        <a href="${anime.url}" target="_blank" class="btn" style="background:linear-gradient(90deg, #ff4d9a, #ff76b3); margin-top: 15px;">
                            View on MyAnimeList
                        </a>
                    </div>
                ` : ''}
            </div>
        </div>
    `;

    // Show the add to watchlist form
    addForm.style.display = 'block';

    // Set max episodes if available
    const episodesInput = document.getElementById('watchedEpisodes');
    if (anime.episodes) {
        episodesInput.max = anime.episodes;
    }

    // Add to Watchlist button functionality
    const addBtn = document.getElementById('addToWatchlistBtn');
    addBtn.addEventListener('click', () => {
        const watchedEpisodes = parseInt(document.getElementById('watchedEpisodes').value) || 0;
        const notes = document.getElementById('animeNotes').value.trim();

        const animeData = {
            id: anime.mal_id,
            title: anime.title,
            image: anime.images?.jpg?.image_url || '',
            score: anime.score,
            episodesTotal: anime.episodes,
            genres: anime.genres?.map(g => g.name) || [],
            synopsis: anime.synopsis || '',
            link: anime.url,
            watchedEpisodes: watchedEpisodes,
            review: notes, // This is the note/review
            addedAt: new Date().toISOString()
        };

        ipcRenderer.send('save-itinerary', animeData);
        alert(`"${anime.title}" added to your Watchlist with your notes!`);
        
        // Clear form
        document.getElementById('watchedEpisodes').value = 0;
        document.getElementById('animeNotes').value = '';
    });
}