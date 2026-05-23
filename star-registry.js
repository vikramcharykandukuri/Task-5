// CosmoVoyage: Celestial Star Registry Portal module

export function initStarRegistry(showToast) {
  const form = document.getElementById('star-registry-form');
  const certStarName = document.getElementById('cert-star-name');
  const certCoords = document.getElementById('cert-coords');
  const certOwner = document.getElementById('cert-owner');
  
  const cadetInput = document.getElementById('reg-cadet-name');
  const emailInput = document.getElementById('reg-cadet-email');
  const starInput = document.getElementById('reg-star-name');
  const sectorSelect = document.getElementById('reg-sector');

  if (!form) return;

  // Coordinate mapping generator for aesthetic exoplanet blueprints
  const sectorCoords = {
    'Orion-Arm': 'RA 05h 35m / Dec -05° 23\' (Orion Nebula Arm)',
    'Sagittarius-A': 'RA 17h 45m / Dec -29° 00\' (Galactic Core Area)',
    'Centauri-Alpha': 'RA 14h 39m / Dec -60° 50\' (Triple Star System)',
    'Cygnus-X': 'RA 20h 32m / Dec +40° 57\' (Cygnus Super Void)'
  };

  // 1. Dynamic Interactive Input Mirroring
  function updateCertificateMockup() {
    const starName = starInput.value.trim();
    const ownerName = cadetInput.value.trim();
    const sectorVal = sectorSelect.value;

    certStarName.textContent = starName ? starName.toUpperCase() : 'STAR-COGNITO';
    certOwner.textContent = ownerName ? `Cadet ${ownerName}` : 'Cadet Jane Cooper';
    
    if (sectorVal && sectorCoords[sectorVal]) {
      certCoords.textContent = sectorCoords[sectorVal];
    } else {
      certCoords.textContent = 'Coordinates: Pending Registry';
    }
  }

  // Bind input changes to immediately update mockup deed
  cadetInput.addEventListener('input', updateCertificateMockup);
  starInput.addEventListener('input', updateCertificateMockup);
  sectorSelect.addEventListener('change', updateCertificateMockup);

  // 2. Form submission handler
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    // Trigger native validation styles
    const inputs = [cadetInput, emailInput, starInput, sectorSelect];
    let isFormValid = true;

    inputs.forEach(input => {
      // Force trigger native CSS styling checks programmatically
      if (!input.checkValidity()) {
        isFormValid = false;
        input.classList.add('touched');
      }
    });

    if (!isFormValid || !form.checkValidity()) {
      showToast("Celestial registration failed. Please check required fields for correct inputs.", "error");
      return;
    }

    const starName = starInput.value.trim();
    const sectorText = sectorSelect.options[sectorSelect.selectedIndex].text;

    // Display beautiful success state
    showToast(`Deed Confirmed! '${starName}' successfully registered in the ${sectorText}. Cryptographic seal locked.`, "info");

    // Dynamic progression reward inside Cadet Academy section
    const gForceVal = document.getElementById('g-force-val');
    const gForceBar = document.getElementById('g-force-bar');
    const navVal = document.getElementById('navigation-val');
    const navBar = document.getElementById('navigation-bar');
    const vacVal = document.getElementById('vacuum-val');
    const vacBar = document.getElementById('vacuum-bar');

    if (gForceVal && gForceBar) {
      gForceVal.textContent = '90%';
      gForceBar.style.width = '90%';
    }
    if (navVal && navBar) {
      navVal.textContent = '75%';
      navBar.style.width = '75%';
    }
    if (vacVal && vacBar) {
      vacVal.textContent = '60%';
      vacBar.style.width = '60%';
    }

    // Reset Form safely and keep the visual certificate as completed state
    form.reset();
    
    // Add small visual completion seal pulse
    const seal = document.querySelector('.certificate-seal');
    if (seal) {
      seal.style.transform = 'scale(1.2)';
      seal.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
      setTimeout(() => {
        seal.style.transform = 'scale(1.0)';
      }, 500);
    }
  });

  // Highlight fields only *after* initial user interaction (prevent premature validation)
  form.addEventListener('focusout', (e) => {
    if (e.target.matches('.form-input') || e.target.matches('.form-select')) {
      e.target.classList.add('touched');
    }
  }, true);
}
