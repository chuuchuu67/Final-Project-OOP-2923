const { ipcRenderer } = require('electron');

async function renderWatchlist() {
  const list = await ipcRenderer.invoke('load-itineraries');
  const container = document.getElementById('watchlistContainer');

  if (!list || !list.length) {
    container.innerHTML = '<p style="text-align: center; color: var(--muted);">Your watchlist is empty. Start adding anime!</p>';
    return;
  }

  container.innerHTML = list.map(anime => `
    <div class="anime-card" style="display: flex; gap: 16px; background: rgba(16,26,51,.85); border: 1px solid #1c2a44; border-radius: 14px; padding: 16px; margin-bottom: 16px;">
      <img src="${anime.image}" alt="${anime.title}" width="120" height="170" style="object-fit:cover;border-radius:10px;">
      <div style="flex: 1;">
        <h3 style="margin: 0 0 8px;">${anime.title}</h3>
        <p style="margin: 4px 0;"><b>Score:</b> ${anime.score ?? 'N/A'} • <b>Episodes Watched:</b> ${anime.watchedEpisodes || 0}/${anime.episodesTotal ?? '—'}</p>
        <p style="margin: 4px 0;"><b>Genres:</b> ${Array.isArray(anime.genres) ? anime.genres.join(', ') : 'N/A'}</p>
        <p style="margin: 8px 0; color: var(--muted);">${anime.synopsis ? anime.synopsis.slice(0, 120) + '...' : 'No synopsis available.'}</p>
        
        ${anime.review ? `<p style="margin: 8px 0;"><b>Your Review:</b> ${anime.review}</p>` : ''}
        
        <!-- EDITABLE FIELDS (HIDDEN BY DEFAULT) -->
        <div id="edit-${anime.id}" style="display: none; margin-top: 12px;">
          <div style="margin-bottom: 12px;">
            <label><b>Episodes Watched:</b></label><br>
            <input type="number" id="ep-${anime.id}" min="0" value="${anime.watchedEpisodes || 0}" style="width: 120px; padding: 5px; margin: 5px 0;">
          </div>
          
          <div style="margin-bottom: 12px;">
            <label><b>Your Review:</b></label><br>
            <textarea id="rv-${anime.id}" rows="3" style="width: 100%; padding: 8px; margin: 5px 0;">${anime.review || ''}</textarea>
          </div>

          <div style="display: flex; gap: 8px;">
            <button onclick="saveUpdate('${anime.id}')" class="btn" style="padding: 8px 16px;">Save Changes</button>
            <button onclick="cancelUpdate('${anime.id}')" class="btn" style="background: var(--muted); padding: 8px 16px;">Cancel</button>
          </div>
        </div>

        <!-- ACTION BUTTONS (VISIBLE BY DEFAULT) -->
        <div id="actions-${anime.id}" style="margin-top: 12px; display: flex; gap: 8px;">
          <button onclick="showEditForm('${anime.id}')" class="btn" style="padding: 8px 16px;">Update</button>
          <button onclick="deleteFromWatchlist('${anime.id}')" class="btn" style="background: linear-gradient(90deg, #ff4d66, #ff6f86); padding: 8px 16px;">Delete</button>
        </div>
      </div>
    </div>
  `).join('');
}

// Show edit form
window.showEditForm = function(id) {
  document.getElementById(`edit-${id}`).style.display = 'block';
  document.getElementById(`actions-${id}`).style.display = 'none';
}

// Save update
window.saveUpdate = async function(id) {
  const episodesInput = document.getElementById(`ep-${id}`);
  const reviewInput = document.getElementById(`rv-${id}`);
  
  const watchedEpisodes = parseInt(episodesInput.value) || 0;
  const review = reviewInput.value.trim();

  if (watchedEpisodes < 0) {
    alert('Please enter a valid episode count (0 or higher).');
    return;
  }

  try {
    await ipcRenderer.invoke('update-itinerary', { 
      id: id, 
      watchedEpisodes: watchedEpisodes, 
      review: review 
    });
    
    alert('Updated successfully!');
    await renderWatchlist();
    
  } catch (error) {
    console.error('Update error:', error);
    alert('Error updating. Please try again.');
  }
}

// Cancel update
window.cancelUpdate = function(id) {
  document.getElementById(`edit-${id}`).style.display = 'none';
  document.getElementById(`actions-${id}`).style.display = 'flex';
}

// Delete function
window.deleteFromWatchlist = async function(id) {
  if (confirm('Are you sure you want to delete this anime from your watchlist?')) {
    try {
      await ipcRenderer.invoke('delete-itinerary', id);
      await renderWatchlist();
      alert('Deleted successfully!');
    } catch (error) {
      console.error('Delete error:', error);
      alert('Error deleting. Please try again.');
    }
  }
}

// Initial render
renderWatchlist();