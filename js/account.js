/* ════════════════════════════════════════════════════
   account.js — anykoyari by j | User Account Dashboard
   ════════════════════════════════════════════════════ */

'use strict';

// AUTH CHECK - Set flag early to indicate page requires authentication
(function() {
  const user = JSON.parse(localStorage.getItem('anykoyari_user') || 'null');
  window.accountPageRequiresAuth = !user || !user.id;
})();

// AUTH CHECK - Show login modal if not logged in (will be handled after script.js loads)
let authCheckDone = false;

function handleAuthCheck() {
  const modal = document.getElementById('loginModal');
  
  if (!currentUser || !currentUser.id) {
    // User not logged in - show account content anyway (removed login modal)
    authCheckDone = false;
    return false;
  }
  
  // Check if user has changed (logged in as different user)
  if (lastLoadedUserId && lastLoadedUserId !== currentUser.id) {
    clearAccountData();
  }
  
  // User is now logged in - hide modal and show account content
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none'; // Ensure modal is hidden with inline style
    document.body.style.overflow = '';
  }
  document.querySelectorAll('.account-tabs, .account-tab-panel, .account-header').forEach(el => {
    el.style.display = '';
  });
  
  // Load account data if this is the first time loading for this user
  if (lastLoadedUserId !== currentUser.id) {
    loadProfile();
    loadOrders();
    lastLoadedUserId = currentUser.id;
    authCheckDone = true;
  }
  
  return true;
}

// Auto-detect API base URL (use relative path for compatibility)
const API = 'php/router.php?_path=';

/* ── DOM Elements ── */
const logoutBtn = document.getElementById('logoutBtn');
const tabButtons = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.account-tab-panel');
const ordersContainer = document.getElementById('ordersContainer');
const ordersLoading = document.getElementById('ordersLoading');
const orderDetailsOverlay = document.getElementById('orderDetailsOverlay');
const closeOrderDetailsModal = document.getElementById('closeOrderDetailsModal');
const orderDetailsBody = document.getElementById('orderDetailsBody');
const editProfileBtn = document.getElementById('editProfileBtn');
const profileViewMode = document.getElementById('profileViewMode');
const profileEditForm = document.getElementById('profileEditForm');
const cancelProfileEditBtn = document.getElementById('cancelProfileEdit');
const toast = document.getElementById('toast');
const toastMsg = document.getElementById('toastMsg');

/* ── State ──*/
let lastLoadedUserId = null; // Track which user's data is loaded
let userSyncInProgress = false; // Prevent multiple concurrent syncs

/* ── Sync User with Database ── */
async function syncUserWithDatabase() {
  if (!currentUser || !currentUser.id) return;
  if (userSyncInProgress) return; // Prevent concurrent syncs
  
  userSyncInProgress = true;
  
  try {
    // Check if user exists in database
    const checkRes = await fetch(API + 'auth/user/' + encodeURIComponent(currentUser.email));
    
    if (checkRes.status === 404) {
      // User doesn't exist in DB, create them via login endpoint
      const createRes = await fetch(API + 'auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: currentUser.email,
          name: currentUser.name
        })
      });
      
      if (createRes.ok) {
        const user = await createRes.json();
        // Only update if the returned user has a different ID
        if (user.id && user.id !== currentUser.id) {
          currentUser = user;
          localStorage.setItem('anykoyari_user', JSON.stringify(currentUser));
          window.currentUser = currentUser;
        }
      }
    }
    // If user exists, don't update - avoid unnecessary re-renders
  } catch (error) {
    console.error('Error syncing user with database:', error);
  } finally {
    userSyncInProgress = false;
  }
}

/* ── Helpers ── */
function formatPrice(p) {
  return '₱' + Number(p).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
}

function getStatusBadgeClass(status) {
  const map = {
    'pending': 'status-pending',
    'confirmed': 'status-confirmed',
    'shipped': 'status-shipped',
    'delivered': 'status-delivered',
    'cancelled': 'status-cancelled'
  };
  return map[status] || 'status-pending';
}

function showToast(message) {
  toastMsg.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2800);
}

/* ── Clear Account Data (when user changes) ── */
function clearAccountData() {
  // Clear containers
  ordersContainer.innerHTML = '';
  
  // Reset states
  authCheckDone = false;
  
  // Close any open modals
  orderDetailsOverlay.classList.add('hidden');
  
  // Reset to orders tab
  tabButtons.forEach(b => b.classList.remove('active'));
  tabPanels.forEach(p => p.classList.remove('active'));
  document.querySelector('[data-tab="orders"]').classList.add('active');
  document.querySelector('section[data-tab="orders"]').classList.add('active');
}

/* ── Check Authentication ── */
function checkAuth() {
  const user = currentUser; // Use global currentUser from script.js
  
  if (!user || !user.id) {
    handleAuthCheck();
    return false;
  }
  
  return true;
}

/* ── Load User Profile ── */
function loadProfile() {
  if (!currentUser) return;
  
  document.getElementById('profileName').textContent = currentUser.name || '—';
  document.getElementById('profileEmail').textContent = currentUser.email || '—';
  
  const joined = new Date(currentUser.createdAt || new Date());
  document.getElementById('profileJoined').textContent = formatDate(joined.toISOString());
}

/* ── Load Orders ── */
async function loadOrders() {
  if (!currentUser) return;
  
  ordersLoading.classList.remove('hidden');
  ordersContainer.classList.add('hidden');
  document.getElementById('ordersEmpty').classList.add('hidden');
  
  try {
    const response = await fetch(API + 'orders&userId=' + currentUser.id);
    if (!response.ok) throw new Error('Failed to fetch orders');
    
    const orders = await response.json();
    
    ordersLoading.classList.add('hidden');
    
    if (!orders || orders.length === 0) {
      ordersContainer.classList.remove('hidden');
      ordersContainer.innerHTML = `
        <div class="empty-state">
          <img src="images/svgs/box-open-solid-full.svg" alt="" class="icon">
          <h3>No Orders Yet</h3>
          <p>You haven't placed any orders yet. Start shopping to see them here!</p>
          <a href="shop.html" class="btn btn-primary">
            Continue Shopping
          </a>
        </div>
      `;
      return;
    }
    
    ordersContainer.classList.remove('hidden');
    ordersContainer.innerHTML = orders.map(order => `
      <div class="order-card">
        <div class="order-card-header">
          <div>
            <h3>${order.orderRef}</h3>
            <p class="order-date">${formatDate(order.createdAt)}</p>
          </div>
          <div class="order-card-actions">
            <span class="status-badge ${getStatusBadgeClass(order.orderStatus)}">
              ${order.orderStatus.charAt(0).toUpperCase() + order.orderStatus.slice(1)}
            </span>
            <button class="btn-text" data-order-id="${order.id}">
              <img src="images/svgs/chevron-down-solid-full.svg" alt="" class="icon">
              View Details
            </button>
          </div>
        </div>
        <div class="order-card-summary">
          <div class="summary-item">
            <span class="label">Total Amount</span>
            <span class="value">${formatPrice(order.totalAmount)}</span>
          </div>
          <div class="summary-item">
            <span class="label">Items</span>
            <span class="value">${order.items ? order.items.length : 0}</span>
          </div>
          <div class="summary-item">
            <span class="label">Status</span>
            <span class="value">${order.orderStatus}</span>
          </div>
        </div>
      </div>
    `).join('');
    
    // Attach click handlers to view details buttons
    document.querySelectorAll('[data-order-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const orderId = btn.dataset.orderId;
        const order = orders.find(o => o.id === parseInt(orderId));
        if (order) showOrderDetails(order);
      });
    });
    
  } catch (error) {
    console.error('Error loading orders:', error);
    ordersLoading.classList.add('hidden');
    ordersContainer.classList.remove('hidden');
    ordersContainer.innerHTML = `
      <div class="error-state">
        <p>Failed to load orders. Please try again.</p>
      </div>
    `;
  }
}

/* ── Show Order Details Modal ── */
function showOrderDetails(order) {
  const statusMap = {
    'pending': 'Order Placed',
    'confirmed': 'Confirmed',
    'shipped': 'Shipped',
    'delivered': 'Delivered',
    'cancelled': 'Cancelled'
  };
  
  // Build timeline
  const statusOrder = ['pending', 'confirmed', 'shipped', 'delivered'];
  const currentStatus = order.orderStatus || 'pending';
  const currentIndex = statusOrder.indexOf(currentStatus);
  
  const timelineHTML = statusOrder.map((status, idx) => {
    const isCompleted = idx <= currentIndex && currentStatus !== 'cancelled';
    const isActive = idx === currentIndex;
    const stepClass = isCompleted ? 'completed' : (isActive ? 'active' : '');
    
    let dateText = 'Pending';
    if (status === 'pending') dateText = formatDate(order.createdAt);
    else if (isCompleted && status !== 'pending') dateText = formatDate(order.updatedAt);
    
    return `
      <div class="timeline-step ${stepClass}" data-status="${status}">
        <div class="timeline-dot">
          <span class="dot-num">${idx + 1}</span>
        </div>
        <div class="timeline-label">
          <span class="timeline-title">${statusMap[status]}</span>
          <span class="timeline-date">${dateText}</span>
        </div>
      </div>
    `;
  }).join('');
  
  const itemsList = (order.items || []).map(item => `
    <tr>
      <td>${item.productName || item.product_name || 'Unknown'}</td>
      <td>${item.quantity}</td>
      <td>${formatPrice(item.productPrice || item.product_price)}</td>
      <td>${formatPrice(item.totalPrice || (item.productPrice || item.product_price) * item.quantity)}</td>
    </tr>
  `).join('');
  
  orderDetailsBody.innerHTML = `
    <!-- Status Timeline -->
    <div class="status-timeline modal-timeline">
      <div class="timeline-inner">
        ${timelineHTML}
      </div>
    </div>
    
    <div class="order-details-grid">
      <div class="details-section">
        <h3>Order Information</h3>
        <div class="detail-row">
          <span class="label">Order Reference</span>
          <span class="value">${order.orderRef}</span>
        </div>
        <div class="detail-row">
          <span class="label">Date Placed</span>
          <span class="value">${formatDate(order.createdAt)}</span>
        </div>
        <div class="detail-row">
          <span class="label">Status</span>
          <span class="value status-badge ${getStatusBadgeClass(order.orderStatus)}">
            ${statusMap[order.orderStatus] || order.orderStatus}
          </span>
        </div>
      </div>
      
      <div class="details-section">
        <h3>Items</h3>
        <table class="items-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Qty</th>
              <th>Price</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsList}
          </tbody>
        </table>
      </div>
      
      <div class="details-section">
        <h3>Shipping Information</h3>
        <div class="detail-row">
          <span class="label">Recipient</span>
          <span class="value">${order.firstName} ${order.lastName}</span>
        </div>
        <div class="detail-row">
          <span class="label">Address</span>
          <span class="value">${order.address}</span>
        </div>
        <div class="detail-row">
          <span class="label">City / Barangay</span>
          <span class="value">${order.city}, ${order.baranggay}</span>
        </div>
        <div class="detail-row">
          <span class="label">ZIP Code</span>
          <span class="value">${order.zipCode}</span>
        </div>
        <div class="detail-row">
          <span class="label">Shipping Method</span>
          <span class="value">${order.shippingMethod}</span>
        </div>
      </div>
      
      <div class="details-section">
        <h3>Order Summary</h3>
        <div class="detail-row">
          <span class="label">Subtotal</span>
          <span class="value">${formatPrice(order.subtotal)}</span>
        </div>
        <div class="detail-row">
          <span class="label">Shipping</span>
          <span class="value">${formatPrice(order.shippingCost)}</span>
        </div>
        <div class="detail-row">
          <span class="label">Tax (12%)</span>
          <span class="value">${formatPrice(order.tax)}</span>
        </div>
        <div class="detail-row" style="border-top: 2px solid #eee; padding-top: 10px; margin-top: 10px;">
          <span class="label" style="font-weight: bold;">Total</span>
          <span class="value" style="font-weight: bold; font-size: 18px;">${formatPrice(order.totalAmount)}</span>
        </div>
      </div>
    </div>
  `;
  
  orderDetailsOverlay.classList.remove('hidden');
}

/* ── Edit Profile ── */
function toggleProfileEditMode() {
  profileViewMode.classList.add('hidden');
  profileEditForm.classList.remove('hidden');
  document.getElementById('editProfileName').value = currentUser.name || '';
  document.getElementById('editProfileEmail').value = currentUser.email || '';
  document.getElementById('editProfileName').focus();
}

function cancelProfileEdit() {
  profileEditForm.classList.add('hidden');
  profileViewMode.classList.remove('hidden');
}

async function updateProfile(newName) {
  try {
    const response = await fetch(API + 'auth/profile/' + currentUser.id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName })
    });

    if (!response.ok) throw new Error('Failed to update profile');

    const updatedUser = await response.json();
    
    // Update localStorage
    currentUser.name = updatedUser.name;
    localStorage.setItem('anykoyari_user', JSON.stringify(currentUser));
    
    // Reload profile display
    loadProfile();
    cancelProfileEdit();
    showToast('Profile updated successfully');
    
  } catch (error) {
    console.error('Error updating profile:', error);
    showToast('Failed to update profile');
  }
}

/* ── Tab Switching ── */
function switchTab(tabName) {
  // Update active button
  tabButtons.forEach(b => b.classList.remove('active'));
  const activeBtn = document.querySelector(`[data-tab="${tabName}"]`);
  if (activeBtn) activeBtn.classList.add('active');
  
  // Update active panel - use section specifically to avoid matching buttons
  tabPanels.forEach(panel => panel.classList.remove('active'));
  const activePanel = document.querySelector(`section[data-tab="${tabName}"]`);
  if (activePanel) {
    activePanel.classList.add('active');
  }
  
  // Load data for this tab
  if (tabName === 'orders') {
    loadOrders();
  } else if (tabName === 'profile') {
    loadProfile();
  }
}

tabButtons.forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    const tabName = btn.dataset.tab;
    switchTab(tabName);
  });
});

/* ── Profile Edit Form ── */
if (editProfileBtn) editProfileBtn.addEventListener('click', toggleProfileEditMode);

if (cancelProfileEditBtn) cancelProfileEditBtn.addEventListener('click', cancelProfileEdit);

if (profileEditForm) {
  profileEditForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newName = document.getElementById('editProfileName').value.trim();
    if (newName) {
      await updateProfile(newName);
    }
  });
}

closeOrderDetailsModal.addEventListener('click', () => {
  orderDetailsOverlay.classList.add('hidden');
});

orderDetailsOverlay.addEventListener('click', (e) => {
  if (e.target === orderDetailsOverlay) {
    orderDetailsOverlay.classList.add('hidden');
  }
});

/* ── Logout ── */
logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('anykoyari_user');
  window.location.href = 'index.html';
});

/* ── Initialize ── */
document.addEventListener('DOMContentLoaded', () => {
  // Hide login modal on account page
  setTimeout(() => {
    const modal = document.getElementById('loginModal');
    if (modal) {
      modal.classList.remove('active');
      modal.style.display = 'none';
      document.body.style.overflow = '';
    }
  }, 10);
  
  // Only load if authenticated
  if (currentUser && currentUser.id) {
    // Set the loaded user ID before syncing to prevent reload loops
    lastLoadedUserId = currentUser.id;
    
    // Sync user with database first (ensures user exists in DB)
    syncUserWithDatabase().then(() => {
      // Update lastLoadedUserId after sync completes
      lastLoadedUserId = currentUser.id;
      loadProfile();
      loadOrders();
    });
  }
});

// Check for user changes when page becomes visible (e.g., returning from another tab/page)
document.addEventListener('visibilitychange', () => {
  if (document.hidden === false) {
    // Page became visible - check if user has changed
    const storedUser = JSON.parse(localStorage.getItem('anykoyari_user') || 'null');
    const storedUserId = storedUser ? storedUser.id : null;
    
    // Only reload if user ID actually changed (not just synced)
    if (lastLoadedUserId && storedUserId && lastLoadedUserId !== storedUserId && !userSyncInProgress) {
      // User changed, update global currentUser and reload
      currentUser = storedUser;
      lastLoadedUserId = storedUserId;
      clearAccountData();
      if (currentUser && currentUser.id) {
        loadProfile();
        loadOrders();
      }
    }
  }
});
