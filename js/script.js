/* ─────────────────────────────────────────────────────
   script.js  –  anykoyari by j
   Products from DB · Cart tied to user email
───────────────────────────────────────────────────── */

const API_BASE = 'php/router.php?_path=';

/* ═══════════════════════════════════════════════════
   USER / AUTH
═══════════════════════════════════════════════════ */
let currentUser = JSON.parse(localStorage.getItem('anykoyari_user') || 'null');

function isLoggedIn() { return !!currentUser; }

function setUser(user) {
  currentUser = user;
  if (user) localStorage.setItem('anykoyari_user', JSON.stringify(user));
  else      localStorage.removeItem('anykoyari_user');
  updateHeaderUser();
}

function logout() {
  setUser(null);
  cart = [];
  updateCartCount();
  window.location.href = 'index.html';
}

/* Deprecated: Use updateHeaderUser instead */
function updateUserUI() { updateHeaderUser(); }

/* ═══════════════════════════════════════════════════
   PRODUCT CACHE  (fetched from DB on boot)
═══════════════════════════════════════════════════ */
let PRODUCTS = [];

async function fetchProducts() {
  try {
    const res = await fetch(`${API_BASE}products`);
    PRODUCTS  = await res.json();
  } catch (err) {
    console.error('Could not load products:', err);
  }
}

function fmt(price) {
  return `₱${Number(price).toLocaleString('en-PH')}`;
}

/* ═══════════════════════════════════════════════════
   CART STATE
═══════════════════════════════════════════════════ */
let cart = [];

async function loadCart() {
  if (!isLoggedIn()) { cart = []; updateCartCount(); return; }
  try {
    const res = await fetch(`${API_BASE}cart/${currentUser.email}`);
    cart = await res.json();
    updateCartCount();
  } catch (err) {
    console.error('Could not load cart:', err);
  }
}

function getCartQty(productId) {
  const item = cart.find(c => c.productId.toString() === productId.toString());
  return item ? item.qty : 0;
}

function totalItems() {
  return cart.reduce((s, c) => s + c.qty, 0);
}

function updateCartCount() {
  document.querySelectorAll('#cartCount').forEach(el => {
    const n = totalItems();
    el.textContent = n;
    el.style.display = n > 0 ? 'inline-flex' : 'none';
    el.style.visibility = 'visible';
    el.style.opacity = '1';
  });
}

async function addToCart(productId, customColor = null, customNotes = null) {
  if (!isLoggedIn()) { showLoginModal(); return; }
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product || !product.inStock) return;
  try {
    const payload = { productId, qty: 1 };
    if (customColor) payload.customColor = customColor;
    if (customNotes) payload.customNotes = customNotes;
    await fetch(`${API_BASE}cart/${currentUser.email}/add`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload),
    });
    await loadCart();
    showToast(`${product.name} added to cart!`);
    if (typeof updateAllCardStates === 'function') updateAllCardStates();
  } catch (err) {
    console.error('Add to cart failed:', err);
  }
}

async function changeQty(productId, delta) {
  if (!isLoggedIn()) return;
  const item   = cart.find(c => c.productId.toString() === productId.toString());
  const newQty = item ? item.qty + delta : 0;
  try {
    if (newQty <= 0) {
      await fetch(`${API_BASE}cart/${currentUser.email}/item/${productId}`, { method: 'DELETE' });
    } else {
      await fetch(`${API_BASE}cart/${currentUser.email}/item/${productId}`, {
        method:  'PUT',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ qty: newQty }),
      });
    }
    await loadCart();
    if (typeof updateAllCardStates === 'function') updateAllCardStates();
  } catch (err) {
    console.error('Change qty failed:', err);
  }
}

async function removeFromCart(productId) {
  if (!isLoggedIn()) return;
  try {
    await fetch(`${API_BASE}cart/${currentUser.email}/item/${productId}`, { method: 'DELETE' });
    await loadCart();
    if (typeof updateAllCardStates === 'function') updateAllCardStates();
  } catch (err) {
    console.error('Remove failed:', err);
  }
}

async function clearCart() {
  if (!isLoggedIn()) return;
  try {
    await fetch(`${API_BASE}cart/${currentUser.email}`, { method: 'DELETE' });
    cart = [];
    updateCartCount();
  } catch (err) {
    console.error('Clear cart failed:', err);
  }
}

/* ═══════════════════════════════════════════════════
   TOAST
═══════════════════════════════════════════════════ */
let toastTimer;
function showToast(msg) {
  const toast    = document.getElementById('toast') || document.getElementById('cartToast');
  const toastMsg = document.getElementById('toastMsg');
  if (!toast || !toastMsg) return;
  toastMsg.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

// Global delegation for close button - works always
document.addEventListener('click', (e) => {
  if (e.target.id === 'closeLoginModal' || e.target.closest('#closeLoginModal')) {
    const modal = document.getElementById('loginModal');
    if (modal) {
      e.stopPropagation();
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  }
});
function injectLoginModal() {
  if (document.getElementById('loginModal')) return;
  // If already logged in, do not inject the modal
  if (isLoggedIn()) return;
  const modal = document.createElement('div');
  modal.id = 'loginModal';
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-content login-modal-content">
      <div class="modal-header">
        <h2><img src="images/svgs/circle-user-solid-full.svg" alt="" class="header-icon icon"> Sign In</h2>
        <button class="modal-close" id="closeLoginModal"><img src="images/svgs/xmark-solid-full.svg" alt="" class="icon"></button>
      </div>
      <div class="modal-body">
        <p class="login-copy">Enter your email to sign in or create an account your cart is waiting.</p>
        <label for="loginEmail" class="login-label">Email Address</label>
        <input type="email" id="loginEmail" placeholder="Your email address" class="form-input" autocomplete="email">
        <div id="loginNameWrap" class="hidden">
          <label for="loginName" class="login-label">Your Name</label>
          <input type="text" id="loginName" placeholder="What should we call you?" class="form-input" autocomplete="given-name">
        </div>
        <p id="loginError" class="form-error hidden"></p>
        <button id="loginSubmitBtn" class="btn btn-primary btn-block">
          Continue <img src="images/svgs/arrow-right-solid-full.svg" alt="" class="icon">
        </button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  const loginEmail     = document.getElementById('loginEmail');
  const loginNameWrap  = document.getElementById('loginNameWrap');
  const loginName      = document.getElementById('loginName');
  const loginError     = document.getElementById('loginError');
  const loginSubmitBtn = document.getElementById('loginSubmitBtn');

  modal.dataset.emailChecked = 'false';
  const resetLoginForm = () => {
    modal.dataset.emailChecked = 'false';
    loginEmail.value = '';
    loginName.value = '';
    loginNameWrap.classList.add('hidden');
    loginError.classList.add('hidden');
    loginError.textContent = '';
    loginSubmitBtn.innerHTML = 'Continue <img src="images/svgs/arrow-right-solid-full.svg" alt="" class="icon">';
  };

  document.getElementById('closeLoginModal').addEventListener('click', (e) => {
    e.stopPropagation();
    modal.classList.remove('active'); 
    document.body.style.overflow = '';
    resetLoginForm();
  });
  modal.addEventListener('click', e => {
    if (e.target === modal) { 
      modal.classList.remove('active'); 
      document.body.style.overflow = ''; 
      resetLoginForm(); 
    }
  });

  // Escape key to close modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
      resetLoginForm();
    }
  });

  let emailChecked = false;

  document.getElementById('loginSubmitBtn').addEventListener('click', async () => {
    const email  = loginEmail.value.trim();
    const errEl  = loginError;
    const btn    = document.getElementById('loginSubmitBtn');
    
    errEl.classList.add('hidden');
    
    if (!email) { 
      errEl.textContent = 'Please enter your email.'; 
      errEl.classList.remove('hidden'); 
      return; 
    }

    if (!emailChecked) {
      // First submission: check if user exists
      btn.disabled = true;
      btn.textContent = 'Checking...';
      
      try {
        const res = await fetch(`${API_BASE}auth/user/${encodeURIComponent(email)}`);
        
        if (res.ok) {
          // User exists - log them in and close modal
          const user = await res.json();
          setUser(user);
          modal.classList.remove('active');
          document.body.style.overflow = '';
          resetLoginForm();
          await loadCart(); 
          updateCartCount(); 
          updateHeaderUser();
          showToast(`Welcome back, ${user.name}!`);
          if (typeof window.renderCartPage === 'function') window.renderCartPage();
          if (typeof window.handleAuthCheck === 'function') window.handleAuthCheck();
        } else if (res.status === 404) {
          // User doesn't exist - show name field for signup
          emailChecked = true;
          loginNameWrap.classList.remove('hidden');
          btn.innerHTML = 'Create Account <img src="images/svgs/arrow-right-solid-full.svg" alt="" class="icon">';
        } else {
          // Server error
          const data = await res.json();
          errEl.textContent = data.error || 'Unable to sign in. Please try again.';
          errEl.classList.remove('hidden');
        }
      } catch (err) { 
        console.error('Login error:', err);
        errEl.textContent = 'Connection error. Please check your internet and try again.'; 
        errEl.classList.remove('hidden'); 
      } finally {
        btn.disabled = false;
        btn.innerHTML = emailChecked 
          ? 'Create Account <img src="images/svgs/arrow-right-solid-full.svg" alt="" class="icon">'
          : 'Continue <img src="images/svgs/arrow-right-solid-full.svg" alt="" class="icon">';
      }
    } else {
      // Second submission: create account with name
      const name = loginName.value.trim();
      if (!name) { 
        errEl.textContent = 'Please enter your name.'; 
        errEl.classList.remove('hidden'); 
        return; 
      }
      
      btn.disabled = true;
      btn.textContent = 'Creating...';
      
      try {
        const res = await fetch(`${API_BASE}auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email }),
        });
        
        const user = await res.json();
        
        if (!res.ok) { 
          errEl.textContent = user.error || 'Could not create account. Please try again.'; 
          errEl.classList.remove('hidden'); 
          return; 
        }
        
        setUser(user);
        modal.classList.remove('active');
        document.body.style.overflow = '';
        resetLoginForm();
        await loadCart(); 
        updateCartCount(); 
        updateHeaderUser();
        showToast(`Welcome, ${user.name}!`);
        if (typeof window.renderCartPage === 'function') window.renderCartPage();
        if (typeof window.handleAuthCheck === 'function') window.handleAuthCheck();
      } catch (err) { 
        console.error('Account creation error:', err);
        errEl.textContent = 'Connection error. Please check your internet and try again.'; 
        errEl.classList.remove('hidden'); 
      } finally {
        btn.disabled = false;
        btn.innerHTML = 'Create Account <img src="images/svgs/arrow-right-solid-full.svg" alt="" class="icon">';
      }
    }
  });
}

function showLoginModal() {
  // Prevent showing the modal if already logged in
  if (isLoggedIn()) return;
  const modal = document.getElementById('loginModal');
  if (modal) { modal.classList.add('active'); document.body.style.overflow = 'hidden'; }
}

/* ═══════════════════════════════════════════════════
   HEADER USER INDICATOR
═══════════════════════════════════════════════════ */
function updateHeaderUser() {
  const isMobile = window.innerWidth < 1024;
  
  if (isMobile) {
    // On mobile, add user menu to mobile nav
    const mobileNav = document.getElementById('mobileNav');
    if (!mobileNav) return;
    
    let mobileUserMenu = document.getElementById('mobileUserMenu');
    if (!mobileUserMenu) {
      mobileUserMenu = document.createElement('div');
      mobileUserMenu.id = 'mobileUserMenu';
      mobileUserMenu.className = 'mobile-user-menu';
      mobileNav.appendChild(mobileUserMenu);
    }
    
    if (isLoggedIn()) {
      mobileUserMenu.innerHTML = `
        <div class="mobile-user-sep"></div>
        <a href="account.html" class="mobile-user-link">
          <img src="images/svgs/circle-user-solid-full.svg" alt="" class="icon" style="width:1rem;height:1rem;filter:invert(42%) sepia(40%) saturate(350%) hue-rotate(270deg) brightness(1.02);">
          <span>My Account</span>
        </a>
        <span class="mobile-user-name">${currentUser.name}</span>
        <button id="mobileLogoutBtn" class="mobile-logout-btn">Logout</button>
      `;
      document.getElementById('mobileLogoutBtn')?.addEventListener('click', e => { e.stopPropagation(); logout(); });
    } else {
      mobileUserMenu.innerHTML = `
        <div class="mobile-user-sep"></div>
        <button onclick="showLoginModal()" class="mobile-user-link" style="width:100%;text-align:left;background:none;border:none;cursor:pointer;padding:0;">
          <img src="images/svgs/circle-user-solid-full.svg" alt="" class="icon" style="width:1rem;height:1rem;filter:invert(42%) sepia(40%) saturate(350%) hue-rotate(270deg) brightness(1.02);">
          <span>Sign In</span>
        </button>
      `;
    }
  } else {
    // On desktop, add user menu to header-actions
    let indicator = document.getElementById('userIndicator');
    if (!indicator) {
      const actions = document.querySelector('.header-actions');
      if (!actions) return;
      indicator = document.createElement('div');
      indicator.id = 'userIndicator';
      indicator.style.cssText = 'display:flex;align-items:center;gap:1rem;font-size:0.85rem;font-weight:500;color:#C2A4DD;';
      actions.insertBefore(indicator, actions.firstChild);
    }
    
    if (isLoggedIn()) {
      indicator.innerHTML = `<a href="account.html" style="color:#C2A4DD;text-decoration:none;display:flex;align-items:center;gap:0.5rem;font-weight:600;cursor:pointer;"><img src="images/svgs/circle-user-solid-full.svg" alt="" class="icon" style="width:1.2rem;height:1.2rem;filter:invert(42%) sepia(40%) saturate(350%) hue-rotate(270deg) brightness(1.02);">Account</a> <span style="color:#E5D4F0;font-size:0.6rem;">•</span> <span style="color:#C2A4DD;font-size:0.78rem;cursor:pointer;" id="logoutBtn">${currentUser.name} (logout)</span>`;
      document.getElementById('logoutBtn')?.addEventListener('click', e => { e.stopPropagation(); logout(); });
    } else {
      indicator.innerHTML = `<button onclick="showLoginModal()" style="background:none;border:none;color:#C2A4DD;font-weight:600;cursor:pointer;font-size:0.85rem;font-family:inherit;display:flex;align-items:center;gap:0.5rem;"><img src="images/svgs/circle-user-solid-full.svg" alt="" class="icon" style="width:1.2rem;height:1.2rem;filter:invert(42%) sepia(40%) saturate(350%) hue-rotate(270deg) brightness(1.02);"> Sign In</button>`;
    }
  }
}

/* ═══════════════════════════════════════════════════
   MOBILE MENU
═══════════════════════════════════════════════════ */
function initMobileMenu() {
  const btn  = document.getElementById('mobileMenuBtn');
  const nav  = document.getElementById('mobileNav');
  if (!btn || !nav) return;
  btn.classList.remove('open');
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('active');
    btn.classList.toggle('open', open);
  });
  
  const closeMenu = () => {
    nav.classList.remove('active');
    btn.classList.remove('open');
  };
  
  nav.querySelectorAll('.nav-link-mobile').forEach(link => {
    link.addEventListener('click', closeMenu);
  });
  
  // Also close menu when clicking mobile user menu items
  nav.addEventListener('click', (e) => {
    if (e.target.closest('.mobile-user-link') || e.target.closest('.mobile-logout-btn')) {
      closeMenu();
    }
  });
}

/* ═══════════════════════════════════════════════════
   CART BUTTON
═══════════════════════════════════════════════════ */
function initCartButton() {
  document.getElementById('cartBtn')?.addEventListener('click', () => { window.location.href = 'cart.html'; });
}

/* ═══════════════════════════════════════════════════
   INDEX PAGE
═══════════════════════════════════════════════════ */
function initIndexPage() {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;
  grid.innerHTML = PRODUCTS.slice(0, 6).map(p => `
    <div class="product-card">
      <div class="product-image">
        <img src="${p.image}" alt="${p.name}" loading="lazy">
        ${!p.inStock ? '<div class="badge out-of-stock">Out of Stock</div>' : ''}
        ${p.customizable ? '<div class="badge">Customizable</div>' : ''}
      </div>
      <div class="product-info">
        <span class="product-category ${p.category}">${p.category === 'clay' ? 'Clay Figurine' : 'Crochet'}</span>
        <h3 class="product-name">${p.name}</h3>
        <p class="product-description">${p.desc}</p>
        <div class="product-footer">
          <span class="product-price">${fmt(p.price)}</span>
          ${p.inStock
            ? `<button class="add-to-cart-btn" onclick="addToCart('${p.id}')"><img src="images/svgs/cart-shopping-solid-full.svg" alt="" class="icon"> Add to Cart</button>`
            : '<span style="color:#ef5444;font-size:0.875rem;font-weight:500;">Sold Out</span>'
          }
        </div>
      </div>
    </div>`).join('');
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', function(e) {
      const t = document.querySelector(this.getAttribute('href'));
      if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
  });
}

/* ═══════════════════════════════════════════════════
   SHOP PAGE — no quickview; cards link to product.html
═══════════════════════════════════════════════════ */
function initShopPage() {
  const shopGrid = document.getElementById('shopGrid');
  if (!shopGrid) return;

  let activeCategory = 'all', activePrice = 'all', activeSort = 'default', activeSearch = '', activeDesign = 'all';

  const emptyState       = document.getElementById('emptyState');
  const resultsCount     = document.getElementById('resultsCount');
  const categoryPills    = document.getElementById('categoryPills');
  const priceFilterEl    = document.getElementById('priceFilter');
  const sortSelect       = document.getElementById('sortSelect');
  const searchInput      = document.getElementById('searchInput');
  const searchClear      = document.getElementById('searchClear');
  const clearFilters     = document.getElementById('clearFilters');
  const resetFromEmpty   = document.getElementById('resetFromEmpty');
  const designFilterEl   = document.getElementById('designFilter');

  function resetFilters() {
    activeCategory = 'all';
    activePrice = 'all';
    activeSort = 'default';
    activeSearch = '';
    activeDesign = 'all';
    if (searchInput) searchInput.value = '';
    if (searchClear) searchClear.classList.add('hidden');
    if (priceFilterEl) priceFilterEl.value = 'all';
    if (sortSelect) sortSelect.value = 'default';
    if (designFilterEl) designFilterEl.value = 'all';
    if (categoryPills) {
      categoryPills.querySelectorAll('button').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.cat === 'all');
      });
    }
    if (sectionBreakdown) sectionBreakdown.classList.add('hidden');
    render();
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      activeSearch = searchInput.value;
      if (searchClear) searchClear.classList.toggle('hidden', !activeSearch.trim());
      render();
    });
  }

  if (searchClear) {
    searchClear.addEventListener('click', () => {
      activeSearch = '';
      if (searchInput) searchInput.value = '';
      searchClear.classList.add('hidden');
      render();
    });
  }

  if (categoryPills) {
    categoryPills.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat || 'all';
        categoryPills.querySelectorAll('button').forEach(other => {
          other.classList.toggle('active', other === btn);
        });
        render();
      });
    });
  }

  if (priceFilterEl) {
    priceFilterEl.addEventListener('change', () => {
      activePrice = priceFilterEl.value;
      render();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      activeSort = sortSelect.value;
      render();
    });
  }

  if (designFilterEl) {
    designFilterEl.addEventListener('change', () => {
      activeDesign = designFilterEl.value;
      render();
    });
  }

  if (clearFilters) {
    clearFilters.addEventListener('click', resetFilters);
  }

  if (resetFromEmpty) {
    resetFromEmpty.addEventListener('click', resetFilters);
  }

  function filterProducts() {
    let list = [...PRODUCTS];
    if (activeSearch.trim()) {
      const q = activeSearch.toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q) || (p.tags||[]).some(t => t.includes(q)));
    }
    if (activeCategory !== 'all') list = list.filter(p => p.category === activeCategory);
    if (activePrice !== 'all') {
      if (activePrice.endsWith('+')) { const lo = Number(activePrice.slice(0,-1)); list = list.filter(p => p.price >= lo); }
      else { const [lo,hi] = activePrice.split('-').map(Number); list = list.filter(p => p.price >= lo && p.price <= hi); }
    }
    if (activeDesign !== 'all') {
      const design = activeDesign.toLowerCase();
      if (design === 'figurine') {
        list = list.filter(p => p.category === 'clay');
      } else {
        list = list.filter(p => (p.tags || []).some(tag => tag.toLowerCase().includes(design)));
      }
    }
    if (activeSort === 'price-asc')  list.sort((a,b) => a.price - b.price);
    if (activeSort === 'price-desc') list.sort((a,b) => b.price - a.price);
    if (activeSort === 'name-asc')   list.sort((a,b) => a.name.localeCompare(b.name));
    return list;
  }

  function renderShopCard(p, i) {
    const qty = getCartQty(p.id);
    return `
      <div class="shop-card" data-id="${p.id}" style="animation-delay:${i * 0.04}s">
        <a href="product.html?id=${p.id}" class="shop-card-link" style="display:contents;text-decoration:none;color:inherit;">
          <div class="shop-card-image">
            <img src="${p.image}" alt="${p.name}" loading="lazy">
            <div class="card-badges">
              ${p.customizable ? '<span class="badge-custom">Customizable</span>' : '<span></span>'}
              ${!p.inStock ? '<span class="badge-oos">Out of Stock</span>' : '<span></span>'}
            </div>
            <div class="in-cart-dot ${qty > 0 ? 'visible' : ''}">${qty > 0 ? `<img src="images/svgs/check-solid-full.svg" alt="" class="icon"> In cart (${qty})` : ''}</div>
          </div>
          <div class="shop-card-body">
            <span class="shop-card-cat ${p.category}">
              ${p.category === 'clay' ? '<img src="images/svgs/clay.svg" alt="" class="icon"> Clay Figurine' : '<img src="images/svgs/thick-thread-spool.svg" alt="" class="icon"> Crochet'}
            </span>
            <div class="shop-card-name">${p.name}</div>
            <div class="shop-card-desc">${p.desc}</div>
          </div>
        </a>
        <div class="shop-card-footer">
          <span class="shop-card-price">${fmt(p.price)}</span>
          ${p.inStock
            ? `<button class="shop-atc-btn ${qty > 0 ? 'added' : ''}" data-id="${p.id}">${qty > 0 ? `<img src="images/svgs/check-solid-full.svg" alt="" class="icon"> Added (${qty})` : '<img src="images/svgs/plus-solid-full.svg" alt="" class="icon"> Add'}</button>`
            : `<span style="font-size:0.78rem;color:#ef4444;font-weight:600;"><img src="images/svgs/ban-solid-full.svg" alt="" class="icon" style="filter: invert(26%) sepia(96%) saturate(1800%) hue-rotate(357deg) brightness(0.98);"> Out of Stock</span>`
          }
        </div>
      </div>`;
  }

  function render() {
    const list = filterProducts();
    const hasFilters = activeCategory !== 'all' || activePrice !== 'all' || activeSearch.trim() || activeSort !== 'default' || activeDesign !== 'all';
    if (clearFilters) clearFilters.style.display = hasFilters ? 'inline-flex' : 'none';
    if (resultsCount) resultsCount.innerHTML = `Showing <strong>${list.length}</strong> product${list.length !== 1 ? 's' : ''}`;
    if (list.length === 0) { shopGrid.innerHTML = ''; if (emptyState) emptyState.style.display = 'block'; return; }
    if (emptyState) emptyState.style.display = 'none';

    const clayItems = list.filter(p => p.category === 'clay');
    const crochetItems = list.filter(p => p.category === 'crochet');


    if (activeCategory === 'all') {
      shopGrid.innerHTML = '';
      if (clayItems.length) {
        shopGrid.innerHTML += `
          <div class="section-title">Clay Figurines</div>
          ${clayItems.map((p, i) => renderShopCard(p, i)).join('')}`;
      }
      if (crochetItems.length) {
        shopGrid.innerHTML += `
          <div class="section-title">Crochet</div>
          ${crochetItems.map((p, i) => renderShopCard(p, i)).join('')}`;
      }
    } else {
      shopGrid.innerHTML = `${list.map((p, i) => renderShopCard(p, i)).join('')}`;
    }

    shopGrid.querySelectorAll('.shop-atc-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        addToCart(btn.dataset.id).then(() => updateAllCardStates());
      });
    });
  }

  function updateAllCardStates() {
    document.querySelectorAll('.shop-card').forEach(card => {
      const id  = card.dataset.id;
      const qty = getCartQty(id);
      const dot = card.querySelector('.in-cart-dot');
      const btn = card.querySelector('.shop-atc-btn');
      const p   = PRODUCTS.find(x => x.id === id);
      if (dot) { dot.classList.toggle('visible', qty > 0); dot.innerHTML = qty > 0 ? `<img src="images/svgs/check-solid-full.svg" alt="" class="icon"> In cart (${qty})` : ''; }
      if (btn && p?.inStock) { btn.classList.toggle('added', qty > 0); btn.innerHTML = qty > 0 ? `<img src="images/svgs/check-solid-full.svg" alt="" class="icon"> Added (${qty})` : '<img src="images/svgs/plus-solid-full.svg" alt="" class="icon"> Add'; }
    });
  }
  window.updateAllCardStates = updateAllCardStates;

  render();
}


/* ═══════════════════════════════════════════════════
   PRODUCT PAGE
═══════════════════════════════════════════════════ */
async function initProductPage() {
  if (!document.getElementById('productContent')) return;

  const YARN_COLORS = [
    { name: 'Cream White',   hex: '#F5F0E8' },
    { name: 'Blush Pink',    hex: '#F4A7B9' },
    { name: 'Dusty Rose',    hex: '#D4849B' },
    { name: 'Lavender',      hex: '#C9A8E0' },
    { name: 'Lilac',         hex: '#B89AC8' },
    { name: 'Sky Blue',      hex: '#87CEEB' },
    { name: 'Powder Blue',   hex: '#B0D4E8' },
    { name: 'Sage Green',    hex: '#9CB89C' },
    { name: 'Mint',          hex: '#A8D5C5' },
    { name: 'Butter Yellow', hex: '#F5E07A' },
    { name: 'Peach',         hex: '#FFCBA4' },
    { name: 'Coral',         hex: '#FF8C69' },
    { name: 'Terracotta',    hex: '#C97A5B' },
    { name: 'Caramel',       hex: '#C19A6B' },
    { name: 'Charcoal',      hex: '#5A5A5A' },
    { name: 'Ivory',         hex: '#FFFFF0' },
    { name: 'Burgundy',      hex: '#800020' },
    { name: 'Forest Green',  hex: '#228B22' },
    { name: 'Navy Blue',     hex: '#1B2D5A' },
    { name: 'Warm Brown',    hex: '#8B5E3C' },
  ];

  const params    = new URLSearchParams(window.location.search);
  const productId = params.get('id');
  const skeleton  = document.getElementById('productSkeleton');
  const content   = document.getElementById('productContent');
  const notFound  = document.getElementById('productNotFound');

  function showNotFound() {
    if (skeleton) skeleton.classList.add('hidden');
    if (notFound) notFound.classList.remove('hidden');
    document.getElementById('breadcrumbName').textContent = 'Not Found';
  }

  if (!productId) { showNotFound(); return; }
  let p = PRODUCTS.find(x => String(x.id) === String(productId));

  // If not in cache, fetch directly from API
  if (!p) {
    try {
      const res = await fetch(`${API_BASE}products/${productId}`);
      if (res.ok) p = await res.json();
    } catch {}
  }

  if (!p) { showNotFound(); return; }

  document.title = `${p.name} — anykoyari by j`;
  document.getElementById('breadcrumbName').textContent = p.name;
  document.getElementById('productTitle').textContent   = p.name;
  document.getElementById('productDesc').textContent    = p.desc;
  document.getElementById('productPrice').textContent   = fmt(p.price);
  document.getElementById('productImg').src             = p.image;
  document.getElementById('productImg').alt             = p.name;

  const catTag = document.getElementById('productCatTag');
  catTag.className = `product-category-tag ${p.category}`;
  catTag.innerHTML = p.category === 'clay'
    ? '<img src="images/svgs/clay.svg" alt="" class="icon"> Clay Figurine'
    : '<img src="images/svgs/thick-thread-spool.svg" alt="" class="icon"> Crochet';

  const stockLabel = document.getElementById('productStockLabel');
  stockLabel.className = `product-stock-label ${p.inStock ? 'in' : 'out'}`;
  stockLabel.textContent = p.inStock ? '● In Stock' : '○ Out of Stock';

  const tagsEl = document.getElementById('productTags');
  const tags   = Array.isArray(p.tags) ? p.tags : [];
  tagsEl.innerHTML = tags.map(t => `<span class="product-tag">${t}</span>`).join('');

  const badges = document.getElementById('productBadges');
  if (!p.inStock)     badges.innerHTML += '<span class="badge-oos-overlay">Out of Stock</span>';
  if (p.customizable) badges.innerHTML += '<span class="badge-customizable"><img src="images/svgs/wand-magic-sparkles-solid-full.svg" alt="" class="badge-icon"> Customizable</span>';

  let selectedColor = null;

  if (p.customizable && p.category === 'crochet') {
    const customSection = document.getElementById('customizeSection');
    customSection.classList.remove('hidden');
    const swatchContainer = document.getElementById('colorSwatches');
    swatchContainer.innerHTML = YARN_COLORS.map(c => `
      <div class="color-swatch" title="${c.name}" data-color="${c.name}"
           style="background-color:${c.hex};${c.hex === '#FFFFF0' || c.hex === '#F5F0E8' ? 'border:1.5px solid #ddd;' : ''}"></div>`
    ).join('');
    swatchContainer.querySelectorAll('.color-swatch').forEach(swatch => {
      swatch.addEventListener('click', () => {
        swatchContainer.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
        swatch.classList.add('selected');
        selectedColor = swatch.dataset.color;
        document.getElementById('selectedColorName').textContent = selectedColor;
      });
    });
    const notesTA = document.getElementById('customNotes');
    const notesCount = document.getElementById('notesCharCount');
    notesTA.addEventListener('input', () => { notesCount.textContent = notesTA.value.length; });

  } else if (p.customizable && p.category === 'clay') {
    const customSectionClay = document.getElementById('customizeSectionClay');
    customSectionClay.classList.remove('hidden');
    const notesTA    = document.getElementById('customNotesClay');
    const notesCount = document.getElementById('notesCharCountClay');
    notesTA.addEventListener('input', () => { notesCount.textContent = notesTA.value.length; });
  }

  const atcRow = document.getElementById('atcRow');
  if (p.inStock) {
    const qty = getCartQty(p.id);
    atcRow.innerHTML = `
      <button class="btn-atc ${qty > 0 ? 'added' : ''}" id="mainAtcBtn">
        ${qty > 0
          ? `<img src="images/svgs/check-solid-full.svg" alt="" class="icon"> In Cart (${qty})`
          : `<img src="images/svgs/bag-shopping-solid-full.svg" alt="" class="icon"> Add to Cart`}
      </button>
      <button class="btn-wishlist" title="Save for later" aria-label="Wishlist">♡</button>`;
    document.getElementById('mainAtcBtn').addEventListener('click', async function() {
      this.disabled = true;
      let customColor = null;
      let customNotes = null;
      if (p.customizable) {
        customColor = selectedColor || null;
        customNotes = (p.category === 'crochet'
          ? document.getElementById('customNotes')?.value.trim()
          : document.getElementById('customNotesClay')?.value.trim()) || null;
      }
      await addToCart(p.id, customColor, customNotes);
      const nq = getCartQty(p.id);
      this.classList.add('added');
      this.innerHTML = `<img src="images/svgs/check-solid-full.svg" alt="" class="icon"> In Cart (${nq})`;
      this.disabled = false;
      if (p.customizable && (customColor || customNotes)) {
        if (customColor && customNotes) showToast(`Added! Color: ${customColor} · notes saved.`);
        else if (customColor)           showToast(`Added! Color: ${customColor}.`);
        else if (customNotes)           showToast(`Added with your custom notes!`);
      }
    });
  } else {
    atcRow.innerHTML = `<span class="btn-atc-oos">Out of Stock</span>`;
  }

  const related = PRODUCTS.filter(x => x.id !== p.id && x.category === p.category).slice(0, 4);
  if (related.length) {
    document.getElementById('relatedSection').classList.remove('hidden');
    document.getElementById('relatedGrid').innerHTML = related.map(r => `
      <a href="product.html?id=${r.id}" class="related-card">
        <img class="related-card-img" src="${r.image}" alt="${r.name}" loading="lazy"
             onerror="this.src='https://placehold.co/300x300/f5f0ff/C2A4DD?text=?'">
        <div class="related-card-body">
          <div class="related-card-name">${r.name}</div>
          <div class="related-card-price">${fmt(r.price)}</div>
        </div>
      </a>`).join('');
  }

  if (skeleton) skeleton.classList.add('hidden');
  content.classList.remove('hidden');
}


/* ═══════════════════════════════════════════════════
   CART PAGE
═══════════════════════════════════════════════════ */
function initCartPage() {
  const cartItemsList = document.getElementById('cartItemsList');
  if (!cartItemsList) return;

  const TAX_RATE = 0.12;

  window.renderCartPage = function() {
    const withItems = document.getElementById('cartWithItems');
    const emptyEl   = document.getElementById('cartEmpty');

    if (!isLoggedIn()) {
      if (withItems) withItems.style.display = 'none';
      if (emptyEl) {
        emptyEl.classList.remove('hidden');
        emptyEl.style.display = 'block';
        const icon = emptyEl.querySelector('.empty-cart-icon img');
        if (icon) { icon.src = 'images/svgs/circle-user-solid-full.svg'; }
        const title = emptyEl.querySelector('.empty-cart-title');
        if (title) title.textContent = 'Sign In to View Your Cart';
        const txt = emptyEl.querySelector('.empty-cart-text');
        if (txt) txt.textContent = 'Sign in to view your cart and start shopping!';
        const btn = emptyEl.querySelector('.btn-browse');
        if (btn) { btn.textContent = ''; btn.innerHTML = 'Sign In <img src="images/svgs/arrow-right-solid-full.svg" alt="" class="icon">'; btn.onclick = e => { e.preventDefault(); showLoginModal(); }; }
      }
      return;
    }

    if (cart.length === 0) {
      if (withItems) withItems.style.display = 'none';
      if (emptyEl) {
        emptyEl.classList.remove('hidden');
        emptyEl.style.display = 'block';
        // restore default empty cart text
        const icon = emptyEl.querySelector('.empty-cart-icon img');
        if (icon) icon.src = 'images/svgs/bag-shopping-solid-full.svg';
        const title = emptyEl.querySelector('.empty-cart-title');
        if (title) title.textContent = 'Your Cart is Empty';
        const txt = emptyEl.querySelector('.empty-cart-text');
        if (txt) txt.textContent = "Looks like you haven't added any items to your cart yet. Start shopping to fill it up!";
        const btn = emptyEl.querySelector('.btn-browse');
        if (btn) { btn.innerHTML = 'Browse Products <img src="images/svgs/arrow-right-solid-full.svg" alt="" class="icon">'; btn.onclick = null; btn.href = 'shop.html'; }
      }
      updateCartCount(); return;
    }

    if (withItems) { withItems.style.display = ''; withItems.classList.remove('hidden'); }
    if (emptyEl)   { emptyEl.style.display = 'none'; }

    cartItemsList.innerHTML = cart.map(item => `
      <div class="cart-item-card" id="cart-item-${item.productId}">
        <img src="${item.image}" alt="${item.name}" class="cart-item-thumb">
        <div class="cart-item-details">
          <div class="cart-item-top">
            <div>
              <h3 class="cart-item-name">${item.name}</h3>
              <span class="cart-item-tag ${item.category}">${item.category === 'clay' ? 'Clay Figurine' : 'Crochet'}</span>
              <p class="cart-item-desc">${item.desc}</p>
              ${(item.customColor || item.customNotes) ? `
              <div class="cart-item-custom">
                ${item.customColor ? `<span class="cart-custom-chip">Color: ${item.customColor}</span>` : ''}
                ${item.customNotes ? `<div class="cart-custom-note">Custom Request: ${item.customNotes}</div>` : ''}
              </div>` : ''}
            </div>
            <button class="cart-item-remove" data-remove="${item.productId}" aria-label="Remove item">
              <img src="images/svgs/trash-can-solid-full.svg" alt="" class="icon">
            </button>
          </div>
          <div class="cart-item-bottom">
            <div class="qty-control">
              <button class="qty-btn" data-qty="${item.productId}" data-delta="-1"><img src="images/svgs/minus-solid-full.svg" alt="" class="icon"></button>
              <span class="qty-value">${item.qty}</span>
              <button class="qty-btn" data-qty="${item.productId}" data-delta="1"><img src="images/svgs/plus-solid-full.svg" alt="" class="icon"></button>
            </div>
            <div class="cart-item-price-wrap">
              <span class="cart-item-unit">${fmt(item.price)} each</span>
              <span class="cart-item-total">${fmt(item.price * item.qty)}</span>
            </div>
          </div>
        </div>
      </div>`).join('');

    cartItemsList.querySelectorAll('[data-qty]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await changeQty(btn.dataset.qty, Number(btn.dataset.delta));
        window.renderCartPage();
      });
    });
    cartItemsList.querySelectorAll('[data-remove]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const el = document.getElementById(`cart-item-${btn.dataset.remove}`);
        if (el) { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; el.style.transition = '0.28s'; }
        setTimeout(async () => { await removeFromCart(btn.dataset.remove); window.renderCartPage(); }, 280);
      });
    });

    updateSummary();
  };

  function updateSummary() {
    const summaryItems = document.getElementById('summaryItems');
    if (summaryItems) {
      summaryItems.innerHTML = cart.map(item => `
        <div class="summary-item-row">
          <div class="summary-item-summary">
            <div class="summary-item-name">${item.name}${item.customColor ? ` (${item.customColor})` : ''}</div>
            ${item.customNotes ? `<div class="summary-item-note">Note: ${item.customNotes}</div>` : ''}
          </div>
          <div class="summary-item-qty">×${item.qty}</div>
          <div class="summary-item-price">${fmt(item.price * item.qty)}</div>
        </div>`).join('');
    }

    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const tax = subtotal * TAX_RATE;
    const el  = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
    el('summarySubtotal', fmt(subtotal));
    el('summaryTax',      fmt(tax));
    el('summaryTotal',    fmt(subtotal + tax));
    
    // Save cart to localStorage for checkout
    const cartForCheckout = cart.map(item => ({
      id: item.productId,
      name: item.name,
      price: item.price,
      qty: item.qty,
      category: item.category,
      image: item.image,
      customColor: item.customColor,
      customNotes: item.customNotes,
    }));
    localStorage.setItem('anykoyari_cart', JSON.stringify(cartForCheckout));
  }

  document.getElementById('clearCartBtn')?.addEventListener('click', async () => {
    await clearCart();
    window.renderCartPage();
    showToast('Cart cleared');
  });

  window.renderCartPage();
}


/* ═══════════════════════════════════════════════════
   CONTACT PAGE
═══════════════════════════════════════════════════ */
function initContactPage() {
  const form       = document.getElementById('contactForm');
  if (!form) return;

  const successBox = document.getElementById('formSuccess');
  const toast      = document.getElementById('contactToast');
  const toastMsg   = document.getElementById('contactToastMsg');

  function showContactToast(msg) {
    if (!toast || !toastMsg) return;
    toastMsg.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    const first   = document.getElementById('firstName').value.trim();
    const last    = document.getElementById('lastName').value.trim();
    const email   = document.getElementById('email').value.trim();
    const message = document.getElementById('message').value.trim();

    if (!first || !last || !email || !message) {
      showContactToast('Please fill in all fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showContactToast('Please enter a valid email.');
      return;
    }

    const newMessage = {
      id: Date.now(),
      firstName: first,
      lastName: last,
      email,
      message,
      createdAt: new Date().toISOString(),
    };
    const stored = JSON.parse(localStorage.getItem('anykoyari_contact_messages') || '[]');
    stored.push(newMessage);
    localStorage.setItem('anykoyari_contact_messages', JSON.stringify(stored));

    form.style.display = 'none';
    if (successBox) successBox.classList.add('show');
    showContactToast("Message sent! We'll be in touch soon");
  });
}

/* ═══════════════════════════════════════════════════
   BOOT
═══════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', async () => {
  await fetchProducts();
  await loadCart();
  injectLoginModal();
  updateHeaderUser();
  initMobileMenu();
  initCartButton();
  initIndexPage();
  initShopPage();
  initProductPage();
  initCartPage();
  initContactPage();
});

/* ═══════════════════════════════════════════════════
   RESPONSIVE HEADER — Handle resize between mobile/desktop
═══════════════════════════════════════════════════ */
let resizeTimeout;
let lastScreenSize = window.innerWidth;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    const currentSize = window.innerWidth;
    const wasMobile = lastScreenSize < 1024;
    const isMobileNow = currentSize < 1024;
    
    // Only update if crossing the 1024px breakpoint
    if (wasMobile !== isMobileNow) {
      lastScreenSize = currentSize;
      updateHeaderUser();
      initMobileMenu();
    }
  }, 250);
});

/* ═══════════════════════════════════════════════════
   CHECKOUT
═══════════════════════════════════════════════════ */
function proceedToCheckout() {
  // Check if user is logged in
  if (!isLoggedIn()) {
    showLoginModal();
    return;
  }
  
  // Get cart from global variable (most current)
  if (!cart || cart.length === 0) {
    showToast('Your cart is empty!');
    return;
  }
  
  // Convert cart to checkout format and save to localStorage
  const cartForCheckout = cart.map(item => ({
    id: item.productId,
    name: item.name,
    price: item.price,
    qty: item.qty,
    category: item.category,
    image: item.image,
    customColor: item.customColor,
    customNotes: item.customNotes,
  }));
  localStorage.setItem('anykoyari_cart', JSON.stringify(cartForCheckout));
  
  // Navigate to checkout
  window.location.href = 'checkout.html';
}
