// CosmoVoyage: Astronaut Gear & Merchandise Shop module

const products = [
  {
    id: 'flight-suit',
    name: 'Stellar Cadet Flight Suit',
    subtitle: 'Thermal & Pressure Shielding',
    price: 150,
    image: '/assets/hero_landing.png', // Fallback to hero_landing or custom rendering
    description: 'Triple-insulated nylon-alloy weave engineered for zero-gravity maneuvers. Protects against thermal spikes and minor asteroid dust scratches.'
  },
  {
    id: 'nav-helmet',
    name: 'Aether-IX Helmet',
    subtitle: 'HUD Integrated Visor',
    price: 350,
    image: '/assets/planet_europa.png', // Fallback
    description: 'Equipped with digital target trajectory trackers, automated solar radiation filtering, and real-time atmospheric content analyzer.'
  },
  {
    id: 'gravity-boots',
    name: 'Anti-Gravity Jump Boots',
    subtitle: 'Magnetic Soles',
    price: 220,
    image: '/assets/planet_titan.png', // Fallback
    description: 'Electromagnetic anchors for walking on spaceship metal hulls in deep space. Features high-impulse micro-thrusters for controlled jumps.'
  },
  {
    id: 'space-rations',
    name: 'Dehydrated Space Gel',
    subtitle: '10x Nutri-Pack',
    price: 45,
    image: '/assets/planet_mars.png', // Fallback
    description: 'Fortified nutrient gel packs with essential electrolytes. Extended 5-year cosmic shelf-life, vacuum sealed for security.'
  }
];

export function initGearShop(showToast, updateAcademyProgress) {
  const shopGrid = document.getElementById('shop-grid');
  const cartDrawer = document.getElementById('cart-drawer');
  const cartCloseBtn = document.getElementById('cart-close-btn');
  const cartLauncher = document.getElementById('cart-launcher');
  const cartBadge = document.getElementById('cart-badge');
  const cartItemsList = document.getElementById('cart-items-list');
  const cartSubtotal = document.getElementById('cart-subtotal');
  const checkoutForm = document.getElementById('checkout-form');
  
  const checkoutName = document.getElementById('chk-name');
  const checkoutEmail = document.getElementById('chk-email');
  const checkoutWallet = document.getElementById('chk-wallet');
  
  if (!shopGrid || !cartDrawer || !cartLauncher) return;

  let cart = [];

  // 1. Render Catalog Grid
  shopGrid.innerHTML = products.map(product => `
    <article class="shop-card glass-panel animate-entrance" data-product-id="${product.id}" tabindex="0" aria-label="Purchase ${product.name}: ${product.subtitle}">
      <div class="shop-card-image-box">
        <img 
          src="${product.image}" 
          alt="${product.name}" 
          loading="lazy" 
          width="200"
          height="200"
        />
      </div>
      <div class="shop-card-info">
        <h3 class="shop-card-title">
          ${product.name}
          <span>${product.subtitle}</span>
        </h3>
        <p class="shop-card-desc">${product.description}</p>
        <div class="shop-card-footer">
          <span class="shop-card-price">$${product.price} Credits</span>
          <button class="btn btn-secondary btn-shop-add" data-id="${product.id}">Add to Roster</button>
        </div>
      </div>
    </article>
  `).join('');

  // 2. Open / Close Cart Dialog
  cartLauncher.addEventListener('click', () => {
    cartDrawer.showModal();
  });

  cartCloseBtn.addEventListener('click', () => {
    cartDrawer.close();
  });

  // Close drawer if clicking outside bounds
  cartDrawer.addEventListener('click', (e) => {
    const rect = cartDrawer.getBoundingClientRect();
    const isInDialog = (
      rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
      rect.left <= e.clientX && e.clientX <= rect.left + rect.width
    );
    if (!isInDialog) {
      cartDrawer.close();
    }
  });

  // 3. Render Cart Contents
  function renderCart() {
    // Update launcher badge
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartBadge.textContent = totalCount;
    if (totalCount > 0) {
      cartBadge.classList.add('visible');
    } else {
      cartBadge.classList.remove('visible');
    }

    if (cart.length === 0) {
      cartItemsList.innerHTML = `<li class="cart-empty-message">Your gear registry is currently empty.</li>`;
      cartSubtotal.textContent = '$0 Credits';
      return;
    }

    cartItemsList.innerHTML = cart.map(item => `
      <li class="cart-item">
        <div class="cart-item-details">
          <span class="cart-item-title">${item.product.name}</span>
          <span class="cart-item-subprice">$${item.product.price} x ${item.quantity}</span>
        </div>
        <div class="cart-item-actions">
          <button class="cart-qty-btn chg-qty" data-id="${item.product.id}" data-delta="-1" aria-label="Decrease quantity">-</button>
          <span class="cart-qty-val">${item.quantity}</span>
          <button class="cart-qty-btn chg-qty" data-id="${item.product.id}" data-delta="1" aria-label="Increase quantity">+</button>
          <button class="cart-del-btn remove-item" data-id="${item.product.id}" aria-label="Remove item">&times;</button>
        </div>
      </li>
    `).join('');

    const subtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    cartSubtotal.textContent = `$${subtotal.toLocaleString()} Credits`;
  }

  // 4. Cart Events Handler
  shopGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-shop-add');
    if (btn) {
      const id = btn.getAttribute('data-id');
      const product = products.find(p => p.id === id);
      if (product) {
        const existing = cart.find(item => item.product.id === id);
        if (existing) {
          existing.quantity++;
        } else {
          cart.push({ product, quantity: 1 });
        }
        renderCart();
        showToast(`${product.name} registered in flight locker list.`, 'success');
      }
    }
  });

  cartItemsList.addEventListener('click', (e) => {
    // Quantity change
    const qtyBtn = e.target.closest('.chg-qty');
    if (qtyBtn) {
      const id = qtyBtn.getAttribute('data-id');
      const delta = parseInt(qtyBtn.getAttribute('data-delta'));
      const item = cart.find(item => item.product.id === id);
      if (item) {
        item.quantity += delta;
        if (item.quantity <= 0) {
          cart = cart.filter(it => it.product.id !== id);
        }
        renderCart();
      }
      return;
    }

    // Delete item
    const delBtn = e.target.closest('.remove-item');
    if (delBtn) {
      const id = delBtn.getAttribute('data-id');
      const item = cart.find(item => item.product.id === id);
      if (item) {
        cart = cart.filter(it => it.product.id !== id);
        renderCart();
        showToast(`${item.product.name} removed from registry.`, 'info');
      }
    }
  });

  // 5. Checkout validation & processing
  checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();

    if (cart.length === 0) {
      showToast("Gear registry is empty. Add items before checking out.", "error");
      return;
    }

    const inputs = [checkoutName, checkoutEmail, checkoutWallet];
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

    if (!isFormValid || !checkoutForm.checkValidity()) {
      showToast("Checkout failed. Check your wallet credits and inputs.", "error");
      return;
    }

    const totalCost = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    showToast(`Order confirmed! ${totalCost} Credits deducted from Space Wallet. Logistics shipping standard container.`, "success");

    // Upgrade cadet academy progress based on purchase!
    // E.g., buying a suite or helmet gets vacuum adaptation up, boots get G-force, etc.
    updateAcademyProgress(cart);

    // Clear cart and close dialog
    cart = [];
    renderCart();
    checkoutForm.reset();
    inputs.forEach(input => {
      input.classList.remove('touched');
      input.removeAttribute('aria-invalid');
    });
    cartDrawer.close();
  });

  // Highlight inputs on focusout
  checkoutForm.addEventListener('focusout', (e) => {
    if (e.target.matches('.form-input')) {
      e.target.classList.add('touched');
      const isVal = e.target.checkValidity();
      if (!isVal) {
        e.target.setAttribute('aria-invalid', 'true');
      } else {
        e.target.removeAttribute('aria-invalid');
      }
    }
  }, true);

  // Initialize display
  renderCart();
}
