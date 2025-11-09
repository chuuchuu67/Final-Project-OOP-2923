const { ipcRenderer } = require('electron');

// Get carousel elements
const carousel = document.querySelector('.carousel');
const prevButton = document.querySelector('.prev');
const nextButton = document.querySelector('.next');
let currentIndex = 0;
let currentAnimeList = [];

// Function to update the carousel
function updateCarousel() {
  if (carousel && carousel.children.length > 0) {
    const itemWidth = carousel.children[0].offsetWidth;
    carousel.style.transform = `translateX(-${currentIndex * itemWidth}px)`;
  }
}

// Show the next item
if (nextButton) {
  nextButton.addEventListener('click', () => {
    if (currentIndex < currentAnimeList.length - 1) {
      currentIndex++;
    } else {
      currentIndex = 0;
    }
    updateCarousel();
  });
}

// Show the previous item
if (prevButton) {
  prevButton.addEventListener('click', () => {
    if (currentIndex > 0) {
      currentIndex--;
    } else {
      currentIndex = currentAnimeList.length - 1;
    }
    updateCarousel();
  });
}

// Fetch popular anime data from Jikan API
async function fetchRecommendations() {
  const url = 'https://api.jikan.moe/v4/top/anime?limit=10';

  try {
    console.log('Fetching recommendations...');
    const res = await fetch(url);
    
    if (!res.ok) {
      throw new Error(`API error: ${res.status}`);
    }
    
    const data = await res.json();
    console.log('API response:', data);

    if (data.data && data.data.length > 0) {
      currentAnimeList = data.data;
      
      // Create carousel items
      carousel.innerHTML = data.data.map(anime => `
        <div class="carousel-item">
          <img src="${anime.images?.jpg?.image_url || ''}" 
               alt="${anime.title}"
               onerror="this.src='https://via.placeholder.com/300x400/1a1f2c/ffffff?text=No+Image'">
          <h3>${anime.title}</h3>
          <p class="meta">⭐ ${anime.score || 'N/A'} • 📺 ${anime.episodes || 'N/A'} eps</p>
          <button class="btn" onclick="addAnimeToWatchlist(${anime.mal_id})">Add to Watchlist</button>
        </div>
      `).join('');

      // Update carousel after items are loaded
      setTimeout(updateCarousel, 100);
    } else {
      carousel.innerHTML = '<div class="carousel-item"><p>No recommendations available</p></div>';
    }
  } catch (error) {
    console.error('Error fetching recommendations:', error);
    carousel.innerHTML = '<div class="carousel-item"><p>Error loading recommendations. Try again later.</p></div>';
  }
}

// Add anime to watchlist
window.addAnimeToWatchlist = function(animeId) {
  const anime = currentAnimeList.find(a => a.mal_id === animeId);
  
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

// Initialize when page loads
document.addEventListener('DOMContentLoaded', fetchRecommendations);