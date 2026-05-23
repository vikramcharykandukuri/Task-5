// CosmoVoyage: Flight Logs & Space Captains' Blog module

const mockLogs = [
  {
    id: 1,
    title: 'Sub-ice Ocean Scopes on Europa',
    author: 'Commander Kira',
    destination: 'Europa',
    sector: 'Orion Arm Sector',
    date: 'Stardate 52932.1',
    content: 'Discovered three active hydrothermal vents heating the sub-crustal ocean. Bioluminescent flora spotted along the cavern floor edges. Water salinity matches earth ocean basins perfectly.'
  },
  {
    id: 2,
    title: 'Methane Lake Surfing at Kraken Mare',
    author: 'Captain Vance',
    destination: 'Titan',
    sector: 'Cygnus X Void',
    date: 'Stardate 52890.4',
    content: 'The low surface gravity allows wingsuit glides for miles under the golden haze. Liquid methane surfing is highly thrilling, but thermal shielding suit controls must be watched closely.'
  },
  {
    id: 3,
    title: 'Kepler Habitation Calibrations',
    author: 'Commander Kira',
    destination: 'Kepler-186f',
    sector: 'Sagittarius A* Core',
    date: 'Stardate 52802.7',
    content: 'The red dwarf sun creates beautiful deep crimson shadows in the leaf forests. Atmospheric oxygen generator modules are operating at 92% efficiency. Highly suitable for colonial pods.'
  },
  {
    id: 4,
    title: 'Olympus Mons Caldera Survey',
    author: 'Officer Chen',
    destination: 'Mars',
    sector: 'Centauri Alpha cluster',
    date: 'Stardate 52755.9',
    content: 'Completed the ridge survey of the solar system\'s highest peak. Sandstorms are kicking up iron oxide particles in the low ravines. Recommend biodome filtration cleaning.'
  }
];

export function initFlightLogs(showToast) {
  const logsList = document.getElementById('logs-list');
  const searchInput = document.getElementById('logs-search');
  const sectorFilter = document.getElementById('logs-filter');
  const form = document.getElementById('write-log-form');
  
  const authorInput = document.getElementById('log-author');
  const titleInput = document.getElementById('log-title');
  const planetSelect = document.getElementById('log-planet');
  const sectorSelect = document.getElementById('log-sector-select');
  const contentTextarea = document.getElementById('log-content');

  if (!logsList || !form) return;

  let logs = [...mockLogs];

  // 1. Render Log Timeline
  function renderLogs() {
    const searchVal = searchInput ? searchInput.value.toLowerCase().trim() : '';
    const filterVal = sectorFilter ? sectorFilter.value : '';

    const filtered = logs.filter(log => {
      const matchesSearch = 
        log.title.toLowerCase().includes(searchVal) ||
        log.author.toLowerCase().includes(searchVal) ||
        log.content.toLowerCase().includes(searchVal) ||
        log.destination.toLowerCase().includes(searchVal);
      
      const matchesFilter = filterVal === '' || log.sector === filterVal || log.destination === filterVal;

      return matchesSearch && matchesFilter;
    });

    if (filtered.length === 0) {
      logsList.innerHTML = `<p class="logs-empty-state">No matching flight logs discovered in subspace files.</p>`;
      return;
    }

    logsList.innerHTML = filtered.map(log => `
      <article class="log-card glass-panel animate-entrance" style="animation-delay: 0.1s;">
        <div class="log-card-header">
          <span class="log-card-meta">${log.date} &bull; ${log.destination} &bull; ${log.sector}</span>
          <h3 class="log-card-title">${log.title}</h3>
        </div>
        <div class="log-card-body">
          <p>${log.content}</p>
        </div>
        <div class="log-card-footer">
          <span class="log-card-author">Logged by ${log.author}</span>
        </div>
      </article>
    `).join('');
  }

  // 2. Search & Filter Listeners
  if (searchInput) {
    searchInput.addEventListener('input', renderLogs);
  }
  if (sectorFilter) {
    sectorFilter.addEventListener('change', renderLogs);
  }

  // 3. User Form Submission
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const inputs = [authorInput, titleInput, planetSelect, sectorSelect, contentTextarea];
    let isFormValid = true;

    inputs.forEach(input => {
      if (!input.checkValidity()) {
        isFormValid = false;
        input.classList.add('touched');
        input.setAttribute('aria-invalid', 'true');
      } else {
        input.removeAttribute('aria-invalid');
      }
    });

    if (!isFormValid || !form.checkValidity()) {
      showToast("Could not submit log. Verify all fields are completed.", "error");
      return;
    }

    // Add new log to array
    const dateObj = new Date();
    const stardate = `Stardate ${(52000 + (dateObj.getMonth() * 100) + dateObj.getDate() + (dateObj.getHours() / 10)).toFixed(1)}`;
    
    const newLog = {
      id: Date.now(),
      title: titleInput.value.trim(),
      author: authorInput.value.trim(),
      destination: planetSelect.value,
      sector: sectorSelect.value,
      date: stardate,
      content: contentTextarea.value.trim()
    };

    // Prepend to array
    logs.unshift(newLog);
    
    // Clear and re-render
    form.reset();
    inputs.forEach(input => {
      input.classList.remove('touched');
      input.removeAttribute('aria-invalid');
    });

    showToast("Flight log submitted and broadcast to orbital communications grid.", "success");
    renderLogs();

    // Scroll to the new log with smooth behavior
    const firstCard = logsList.firstElementChild;
    if (firstCard) {
      firstCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      firstCard.classList.add('log-card-pulse');
      setTimeout(() => {
        firstCard.classList.remove('log-card-pulse');
      }, 1500);
    }
  });

  // Highlight input fields on blur
  form.addEventListener('focusout', (e) => {
    if (e.target.matches('.form-input') || e.target.matches('.form-select') || e.target.matches('.form-textarea')) {
      e.target.classList.add('touched');
      const isVal = e.target.checkValidity();
      if (!isVal) {
        e.target.setAttribute('aria-invalid', 'true');
      } else {
        e.target.removeAttribute('aria-invalid');
      }
    }
  }, true);

  // Initial render
  renderLogs();
}
