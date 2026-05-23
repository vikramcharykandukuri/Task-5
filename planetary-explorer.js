// CosmoVoyage: Planetary Voyage Explorer module

const exoplanets = [
  {
    id: 'mars',
    name: 'Mars',
    subtitle: 'The Rust Planet',
    sector: 'Centauri Alpha cluster',
    basePrice: 150000,
    baseDuration: 180,
    image: '/assets/planet_mars.png',
    description: 'Embark on an expedition to the red deserts of Mars. Explore ancient dry riverbeds, scale Olympus Mons (the solar system\'s tallest volcano), and reside in luxurious pressurized biodomes.'
  },
  {
    id: 'europa',
    name: 'Europa',
    subtitle: 'The Ocean Moon',
    sector: 'Orion Arm Sector',
    basePrice: 450000,
    baseDuration: 620,
    image: '/assets/planet_europa.png',
    description: 'Descend below the thick icy outer crust of Jupiter\'s ocean moon. Witness majestic bioluminescent aquatic ecosystems inside customized deep-sea observatories heated by hydrothermal vents.'
  },
  {
    id: 'titan',
    name: 'Titan',
    subtitle: 'The Golden Atmosphere',
    sector: 'Cygnus X Void',
    basePrice: 750000,
    baseDuration: 980,
    image: '/assets/planet_titan.png',
    description: 'Sail across liquid methane lakes under a thick golden orange nitrogen atmosphere. Skydive under Titan\'s low gravity and high atmospheric density with lightweight mechanical wing suits.'
  },
  {
    id: 'kepler',
    name: 'Kepler-186f',
    subtitle: 'The Exotic Twin',
    sector: 'Sagittarius A* Core',
    basePrice: 2500000,
    baseDuration: 14200,
    image: '/assets/planet_kepler.png',
    description: 'Journey to the first validated Earth-sized exoplanet in the habitable zone. Marvel at exotic crimson photosynthetic forests illuminated by a dim red dwarf sun in a twin-star planetary system.'
  }
];

export function initPlanetaryExplorer(showToast) {
  const gridContainer = document.getElementById('planet-grid-container');
  const portal = document.getElementById('planet-detail-portal');
  const backBtn = document.getElementById('detail-back-btn');
  const detailImg = document.getElementById('detail-img');
  const detailHeading = document.getElementById('detail-heading');
  const detailSubtitle = document.getElementById('detail-subtitle');
  const detailDesc = document.getElementById('detail-description');
  
  // Customizer controls
  const cabinCards = portal.querySelectorAll('.customizer-option-card');
  const crewDecrement = document.getElementById('crew-decrement');
  const crewIncrement = document.getElementById('crew-increment');
  const crewDisplay = document.getElementById('crew-count-display');
  const summaryDuration = document.getElementById('summary-duration');
  const summarySector = document.getElementById('summary-sector');
  const summaryPrice = document.getElementById('summary-price');
  const bookBtn = document.getElementById('voyage-book-btn');

  let activePlanet = null;
  let selectedCabinMult = 1.0;
  let crewSize = 1;

  if (!gridContainer || !portal) return;

  // 1. Render Planetary Grid
  gridContainer.innerHTML = exoplanets.map(planet => `
    <article class="planet-card glass-panel animate-entrance" data-planet-id="${planet.id}" tabindex="0" aria-label="Explore ${planet.name}: ${planet.subtitle}">
      <div class="planet-card-image-box">
        <img 
          src="${planet.image}" 
          alt="${planet.name} planet" 
          loading="lazy" 
          width="300"
          height="300"
          style="view-transition-name: planet-img-${planet.id}"
        />
      </div>
      <div class="planet-card-info">
        <h3 class="planet-card-title">
          ${planet.name}
          <span>${planet.subtitle}</span>
        </h3>
        <p class="planet-card-desc">${planet.description}</p>
        
        <div class="planet-card-footer">
          <div class="planet-card-stat">
            <span class="planet-card-stat-label">Duration</span>
            <span class="planet-card-stat-val">${planet.baseDuration} days</span>
          </div>
          <div class="planet-card-stat">
            <span class="planet-card-stat-label">Est. Cost</span>
            <span class="planet-card-stat-val">$${(planet.basePrice / 1000).toFixed(0)}k</span>
          </div>
        </div>
      </div>
    </article>
  `).join('');

  // 2. Open Detail View
  function openPlanetDetails(planetId) {
    const planet = exoplanets.find(p => p.id === planetId);
    if (!planet) return;

    activePlanet = planet;
    selectedCabinMult = 1.0;
    crewSize = 1;

    // Reset UI customizers
    cabinCards.forEach((card, idx) => {
      if (idx === 0) card.classList.add('selected');
      else card.classList.remove('selected');
    });
    crewDisplay.textContent = crewSize;

    // Populate data
    detailImg.src = planet.image;
    detailImg.alt = `Stunning view of ${planet.name}`;
    detailHeading.textContent = planet.name;
    detailSubtitle.textContent = planet.subtitle;
    detailDesc.textContent = planet.description;

    // Apply View Transition tag to detail image matching the tapped planet id
    detailImg.style.viewTransitionName = `planet-img-${planet.id}`;

    updateSummary();

    const applyOpen = () => {
      portal.classList.add('active');
      // Set scroll of portal to top
      portal.scrollTop = 0;
      // Accessbility Focus routing
      detailHeading.focus();
    };

    if (document.startViewTransition) {
      document.startViewTransition(() => {
        applyOpen();
      });
    } else {
      applyOpen();
    }
  }

  // 3. Close Detail View
  function closeDetails() {
    if (!activePlanet) return;

    const applyClose = () => {
      portal.classList.remove('active');
      // Refocus back to the relevant planet card
      const card = gridContainer.querySelector(`[data-planet-id="${activePlanet.id}"]`);
      if (card) card.focus();
      activePlanet = null;
    };

    if (document.startViewTransition) {
      const transition = document.startViewTransition(() => {
        applyClose();
      });
      // Clear style tag after transition completes to avoid view transition name conflicts
      transition.finished.then(() => {
        detailImg.style.viewTransitionName = '';
      });
    } else {
      applyClose();
      detailImg.style.viewTransitionName = '';
    }
  }

  // 4. Update Summary Pricing & Duration
  function updateSummary() {
    if (!activePlanet) return;

    const calcPrice = (activePlanet.basePrice * selectedCabinMult) + ((crewSize - 1) * 35000);
    const duration = activePlanet.baseDuration;

    summaryDuration.textContent = `${duration.toLocaleString()} Earth days`;
    summarySector.textContent = activePlanet.sector;
    summaryPrice.textContent = `$${calcPrice.toLocaleString()}`;
  }

  // 5. Grid Event Listeners
  gridContainer.addEventListener('click', (e) => {
    const card = e.target.closest('.planet-card');
    if (card) {
      const id = card.getAttribute('data-planet-id');
      openPlanetDetails(id);
    }
  });

  gridContainer.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const card = e.target.closest('.planet-card');
      if (card) {
        const id = card.getAttribute('data-planet-id');
        openPlanetDetails(id);
      }
    }
  });

  // 6. Back Button Handler
  backBtn.addEventListener('click', closeDetails);

  // 7. Customizer Interactive States
  cabinCards.forEach(card => {
    card.addEventListener('click', () => {
      cabinCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedCabinMult = parseFloat(card.getAttribute('data-price-mult') || '1.0');
      updateSummary();
    });
  });

  // Roster buttons
  crewDecrement.addEventListener('click', () => {
    if (crewSize > 1) {
      crewSize--;
      crewDisplay.textContent = crewSize;
      updateSummary();
    }
  });

  crewIncrement.addEventListener('click', () => {
    if (crewSize < 4) {
      crewSize++;
      crewDisplay.textContent = crewSize;
      updateSummary();
    }
  });

  // 8. Purchase confirmation dispatch
  bookBtn.addEventListener('click', () => {
    if (!activePlanet) return;
    const calcPrice = (activePlanet.basePrice * selectedCabinMult) + ((crewSize - 1) * 35000);
    
    // Add success toast
    showToast(`Voyage to ${activePlanet.name} confirmed! Credentials generated. Account charged $${calcPrice.toLocaleString()}.`, 'success');
    
    // Increment Cadet Academy training values to show progress when they interact
    const academyAcc = document.getElementById('docking-accuracy-val');
    const academyAccBar = document.getElementById('docking-accuracy-bar');
    if (academyAcc && academyAccBar) {
      academyAcc.textContent = '85%';
      academyAccBar.style.width = '85%';
    }
    
    closeDetails();
  });
}
