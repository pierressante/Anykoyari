/* ============================================================
   admin.js — anykoyari by j | Admin Panel
   ============================================================ */

'use strict';

// Auto-detect API base URL (use relative path for compatibility)
const API = 'php/router.php?_path=';

/* ── State ── */
let allProducts   = [];
let allOrders     = [];
let editingId     = null;

/* ── DOM refs ── */
const sidebar        = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const sidebarToggle  = document.getElementById('sidebarToggle');
const pageTitle      = document.getElementById('pageTitle');
const dbStatus       = document.getElementById('dbStatus');

const productModal   = document.getElementById('productModal');
const adminToast     = document.getElementById('adminToast');
const adminToastMsg  = document.getElementById('adminToastMsg');

/* ── Helpers ── */
function toast(msg, isWarning = false, duration = 2800) {
  adminToastMsg.textContent = msg;
  const icon = document.getElementById('adminToastIcon');
  icon.src = isWarning
    ? 'images/svgs/triangle-exclamation.svg'
    : 'images/svgs/check.svg';
  adminToast.classList.add('show');
  setTimeout(() => adminToast.classList.remove('show'), duration);
}

function formatPrice(p) {
  return '₱' + Number(p).toLocaleString('en-PH', { minimumFractionDigits: 0 });
}

function catLabel(cat) {
  return cat === 'clay' ? 'Clay Figurine' : 'Crochet';
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

/* ── Sidebar & Navigation ── */
sidebarToggle.addEventListener('click', () => {
  sidebar.classList.toggle('open');
  sidebarOverlay.classList.toggle('open');
});
sidebarOverlay.addEventListener('click', closeSidebar);

function closeSidebar() {
  sidebar.classList.remove('open');
  sidebarOverlay.classList.remove('open');
}

const sectionTitles = {
  dashboard: 'Dashboard',
  orders:    'Orders & Customers',
  products:  'Products & Inventory',
  messages:  'Messages',
  settings:  'Settings',
};

document.querySelectorAll('[data-section]').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.section;
    navigateTo(target);
    closeSidebar();
  });
});

function navigateTo(section) {
  /* Update active nav link */
  document.querySelectorAll('.sidebar-link').forEach(b => b.classList.toggle('active', b.dataset.section === section));
  /* Show matching section */
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const sec = document.getElementById('sec-' + section);
  if (sec) sec.classList.add('active');
  /* Update page title */
  pageTitle.textContent = sectionTitles[section] || section;

  /* Section-specific init */
  if (section === 'orders')    renderOrders();
  if (section === 'products')  renderProductsTable(allProducts);
  if (section === 'messages')  renderMessages();
}

/* ── Fetch products ── */
async function fetchProducts() {
  try {
    const res  = await fetch(API + 'products');
    const data = await res.json();
    allProducts = Array.isArray(data) ? data : (data.products || []);
    updateDBStatus(true);
    renderDashboard();
    renderProductsTable(allProducts);
  } catch (e) {
    console.error('Failed to load products:', e);
    updateDBStatus(false);
    document.getElementById('productsTableBody').innerHTML =
      '<tr><td colspan="7" class="empty-cell">Could not load products. Check your API.</td></tr>';
  }
}

function updateDBStatus(ok) {
  dbStatus.innerHTML = ok
    ? '<span class="status-dot ok"></span> DB connected'
    : '<span class="status-dot err"></span> DB error';
}

/* ── Dashboard ── */
function renderDashboard() {
  const total    = allProducts.length;
  const inStock  = allProducts.filter(p => p.inStock).length;
  const oos      = total - inStock;
  const clay     = allProducts.filter(p => p.category === 'clay').length;
  const crochet  = allProducts.filter(p => p.category === 'crochet').length;
  const custom   = allProducts.filter(p => p.customizable).length;

  animateCount('dTotal',   total);
  animateCount('dInStock', inStock);
  animateCount('dOos',     oos);
  animateCount('dClay',    clay);
  animateCount('dCrochet', crochet);
  animateCount('dCustom',  custom);

  /* Category bar */
  const clayPct    = total ? Math.round((clay / total) * 100) : 0;
  const crochetPct = total ? Math.round((crochet / total) * 100) : 0;
  const bar = document.getElementById('categoryBar');
  if (bar) {
    bar.innerHTML = `
      <div class="bar-segment clay-seg"    style="width:${clayPct}%"></div>
      <div class="bar-segment crochet-seg" style="width:${crochetPct}%"></div>`;
  }
  const clayEl    = document.getElementById('clayPct');
  const crochetEl = document.getElementById('crochetPct');
  if (clayEl)    { clayEl.textContent    = clayPct + '%';    clayEl.dataset.val    = clayPct; }
  if (crochetEl) { crochetEl.textContent = crochetPct + '%'; crochetEl.dataset.val = crochetPct; }

  /* Recent products (last 5) */
  const recent = [...allProducts].slice(-5).reverse();
  const recentEl = document.getElementById('recentProducts');
  if (!recentEl) return;
  if (!recent.length) { recentEl.innerHTML = '<p class="text-base text-muted">No products yet.</p>'; return; }

  recentEl.innerHTML = recent.map(p => `
    <div class="recent-row">
      <img class="recent-thumb" src="${p.image || ''}" alt="${p.name}" onerror="this.src='https://placehold.co/38x38/ede9fe/7c3aed?text=?'">
      <div class="recent-info">
        <span class="recent-name">${p.name}</span>
        <span class="recent-cat ${p.category}">${catLabel(p.category)}</span>
      </div>
      <span class="recent-price">${formatPrice(p.price)}</span>
      <span class="recent-stock ${p.inStock ? 'in' : 'out'}">
        ${p.inStock ? 'In Stock' : 'Out of Stock'}
      </span>
    </div>`).join('');
}

function animateCount(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = parseInt(el.dataset.val) || 0;
  const diff  = target - start;
  const steps = 20;
  let i = 0;
  const tick = setInterval(() => {
    i++;
    el.textContent = Math.round(start + (diff * i) / steps);
    if (i >= steps) { clearInterval(tick); el.textContent = target; el.dataset.val = target; }
  }, 18);
}

/* ── Products Table ── */
function renderProductsTable(products) {
  const tbody = document.getElementById('productsTableBody');
  const count = document.getElementById('tableCount');
  if (count) count.textContent = `${products.length} product${products.length !== 1 ? 's' : ''}`;

  if (!products.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">No products found.</td></tr>';
    return;
  }

  tbody.innerHTML = products.map(p => `
    <tr>
      <td><img class="prod-thumb" src="${p.image || ''}" alt="${p.name}" onerror="this.src='https://placehold.co/44x44/ede9fe/7c3aed?text=?'"></td>
      <td class="prod-name">${p.name}</td>
      <td><span class="cat-badge ${p.category}">${catLabel(p.category)}</span></td>
      <td class="price-cell">${formatPrice(p.price)}</td>
      <td><span class="stock-badge ${p.inStock ? 'in' : 'out'}">
        ${p.inStock ? 'In Stock' : 'Out of Stock'}
      </span></td>
      <td>${p.customizable
        ? '<span class="yes-badge">✓ Yes</span>'
        : '<span class="no-badge">—</span>'}</td>
      <td>
        <label class="toggle-switch">
          <input type="checkbox" ${p.inStock ? 'checked' : ''} data-id="${p.id}">
          <span class="toggle-track"></span>
        </label>
      </td>
      <td>
        <div class="action-btns">
          <button class="btn-edit" data-id="${p.id}">Edit</button>
        </div>
      </td>
    </tr>`).join('');

  tbody.querySelectorAll('.btn-edit').forEach(btn => {
    btn.addEventListener('click', () => openEditModal(btn.dataset.id));
  });
  tbody.querySelectorAll('.toggle-switch input').forEach(chk => {
    chk.addEventListener('change', () => {
      const newInStock = chk.checked;
      toggleStock(chk.dataset.id, newInStock);
    });
  });
}

/* Search filter */
document.getElementById('tableSearch').addEventListener('input', e => {
  const q = e.target.value.toLowerCase();
  const filtered = allProducts.filter(p =>
    p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
  );
  renderProductsTable(filtered);
});

/* ── Orders ── */
async function fetchOrders() {
  try {
    const res = await fetch(API + 'orders');
    const data = await res.json();
    allOrders = Array.isArray(data) ? data : [];
    renderOrders();
  } catch(e) {
    console.error('Failed to load orders:', e);
    document.getElementById('ordersTableBody').innerHTML =
      '<tr><td colspan="8" class="empty-cell">Could not load orders. Check your API.</td></tr>';
  }
}

function renderOrders() {
  const tbody = document.getElementById('ordersTableBody');
  const count = document.getElementById('ordersCount');
  if (count) count.textContent = `${allOrders.length} order${allOrders.length !== 1 ? 's' : ''}`;

  if (!allOrders.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="empty-cell">No orders yet.</td></tr>';
    return;
  }

  tbody.innerHTML = allOrders.map(o => {
    // Prioritize order-level customization notes, fallback to item-level custom data
    let customDisplay = o.customizationNotes || o.customization_notes || o.notes || '';
    
    // If no order-level notes, extract from items
    if (!customDisplay) {
      const customItems = (o.orderItems || o.items || []).filter(item => item.customColor || item.custom_color || item.customNotes || item.custom_notes);
      customDisplay = customItems.length > 0 
        ? customItems.map(item => {
            const color = item.customColor || item.custom_color;
            const notes = item.customNotes || item.custom_notes;
            return `${color ? `${color}` : ''}${color && notes ? ', ' : ''}${notes ? ` ${notes.substring(0, 30)}...` : ''}`;
          }).join(' | ')
        : '';
    }
    
    return `
    <tr>
      <td class="order-ref"><strong>${o.orderRef || '#AKJ-0'}</strong></td>
      <td>${o.firstName} ${o.lastName}</td>
      <td>${o.email}</td>
      <td>${formatPrice(o.totalAmount)}</td>
      <td><span class="order-status ${o.orderStatus}">${o.orderStatus || 'pending'}</span></td>
      <td>${o.paymentMethod || 'N/A'}</td>
      <td>
        ${customDisplay ? `<span class="notes-preview" title="${customDisplay}">${customDisplay.substring(0, 50)}${customDisplay.length > 50 ? '...' : ''}</span>` : '<span class="no-notes">—</span>'}
      </td>
      <td>${new Date(o.createdAt).toLocaleDateString('en-PH')}</td>
      <td>
        <div class="action-btns">
          <button class="btn-edit" data-id="${o.id}" onclick="viewOrderDetail(${o.id})">View</button>
          <select class="order-status-select" data-id="${o.id}" onchange="updateOrderStatus(this)">
            <option value="">Change status</option>
            <option value="pending" ${o.orderStatus === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="confirmed" ${o.orderStatus === 'confirmed' ? 'selected' : ''}>Confirmed</option>
            <option value="shipped" ${o.orderStatus === 'shipped' ? 'selected' : ''}>Shipped</option>
            <option value="delivered" ${o.orderStatus === 'delivered' ? 'selected' : ''}>Delivered</option>
            <option value="cancelled" ${o.orderStatus === 'cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function viewOrderDetail(orderId) {
  const order = allOrders.find(o => o.id === orderId);
  if (!order) return;
  
  const itemsHtml = (order.orderItems || order.items || []).map(item => `
    <tr>
      <td>
        <div>${item.productName || item.product_name}</div>
      </td>
      <td>${item.quantity || item.qty}</td>
      <td>${formatPrice(item.productPrice || item.product_price)}</td>
      <td>${formatPrice(item.totalPrice || item.total_price)}</td>
    </tr>`).join('');

  const modal = document.createElement('div');
  modal.className = 'admin-modal';
  modal.innerHTML = `
    <div class="card">
      <div class="modal-title-row">
        <h3>${order.orderRef}</h3>
        <button class="modal-close-btn" onclick="this.closest('.admin-modal').remove();">×</button>
      </div>
      
      <div class="modal-data-grid">
        <div class="modal-data-item">
          <p class="modal-label">Customer</p>
          <p class="modal-value"><strong>${order.firstName} ${order.lastName}</strong></p>
          <p class="modal-subtext">${order.email}</p>
          <p class="modal-subtext">${order.phone}</p>
        </div>
        <div class="modal-data-item">
          <p class="modal-label">Order Status</p>
          <p class="modal-value"><span class="order-status ${order.orderStatus}">${order.orderStatus}</span></p>
          <p class="modal-label mt-sm">Placed</p>
          <p class="modal-subtext">${new Date(order.createdAt).toLocaleDateString('en-PH')}</p>
        </div>
      </div>

      <div class="modal-section-box">
        <p class="modal-section-title">Shipping Address</p>
        <p class="modal-value">${order.address}</p>
        <p class="modal-value">${order.city}, ${order.province} ${order.zipCode}</p>
        <p class="modal-value">${order.country}</p>
        ${order.notes ? `<p class="modal-subtext address-note">"${order.notes}"</p>` : ''}
      </div>

      <div class="modal-section">
        <p class="modal-section-title">Order Items</p>
        <table class="modal-table">
          <thead>
            <tr>
              <th>Product</th>
              <th class="text-center">Qty</th>
              <th class="text-right">Price</th>
              <th class="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
      </div>

      <div class="modal-section-box violet-bg">
        <div class="modal-calc-row">
          <span>Subtotal</span>
          <strong>${formatPrice(order.subtotal)}</strong>
        </div>
        <div class="modal-calc-row">
          <span>Shipping</span>
          <strong>${formatPrice(order.shippingCost)}</strong>
        </div>
        <div class="modal-calc-row">
          <span>Tax</span>
          <strong>${formatPrice(order.tax)}</strong>
        </div>
        <div class="modal-calc-row border-top">
          <span><strong>Total</strong></span>
          <strong class="modal-calc-total">${formatPrice(order.totalAmount)}</strong>
        </div>
      </div>

      <div class="modal-section-box pink-bg">
        <p class="modal-section-title">Payment</p>
        <p class="modal-value"><strong>${order.paymentMethod || 'N/A'}</strong></p>
        ${(() => {
          const proof = order.proofOfPayment || order.proofFile || order.proof_of_payment || order.paymentProof;
          return proof ? `
            <div class="modal-proof-section">
              <p class="modal-proof-label">Proof of Payment</p>
              <img src="${proof}" alt="Proof of Payment" class="modal-proof-image">
              <p class="modal-proof-link"><a href="${proof}" target="_blank">View full size →</a></p>
            </div>
          ` : '<p class="modal-subtext mt-sm"><em>No proof of payment uploaded</em></p>';
        })()}
      </div>

      ${(() => {
        const customItems = (order.orderItems || order.items || []).filter(item => item.customColor || item.custom_color || item.customNotes || item.custom_notes);
        const orderNotes = order.customizationNotes || order.customization_notes;
        if (!customItems.length && !orderNotes) return '';
        
        const customContent = customItems.map(item => {
          const color = item.customColor || item.custom_color;
          const notes = item.customNotes || item.custom_notes;
          const product = item.productName || item.product_name;
          return `<div class="modal-custom-item">
            <strong>${product}</strong>
            ${color ? `<div class="modal-custom-detail">Color: ${color}</div>` : ''}
            ${notes ? `<div class="modal-custom-detail">Note: ${notes}</div>` : ''}
          </div>`;
        }).join('');
        
        const orderNotesHtml = orderNotes ? `<div class="modal-order-notes"><strong>Order Notes:</strong><p>${orderNotes}</p></div>` : '';
        
        return `<div class="modal-section-box violet-bg">
          <p class="modal-section-title">Customization Notes</p>
          <div class="modal-section-content">
            ${customContent}
            ${orderNotesHtml}
          </div>
        </div>`;
      })()}

      <button class="btn btn-primary btn-block" onclick="this.closest('.admin-modal').remove()">Close</button>
      <button class="btn-delete-order" onclick="deleteOrder(${order.id})">Delete Order</button>
    </div>`;
  
  document.body.appendChild(modal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });
}

async function updateOrderStatus(select) {
  const orderId = select.dataset.id;
  const newStatus = select.value;
  if (!newStatus) return;

  try {
    const res = await fetch(API + 'orders/' + orderId, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderStatus: newStatus })
    });
    const result = await res.json();
    if (result.success) {
      toast('Order status updated');
      fetchOrders();
    } else {
      toast('Failed to update status', true);
    }
  } catch(e) {
    console.error('Update failed:', e);
    toast('Error updating status', true);
  }
}

async function deleteOrder(orderId) {
  if (!confirm('Are you sure you want to delete this order? This action cannot be undone.')) {
    return;
  }

  try {
    const res = await fetch(API + 'orders/' + orderId, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    });
    const result = await res.json();
    if (result.success) {
      toast('Order deleted successfully');
      document.querySelector('.modal')?.remove();
      fetchOrders();
    } else {
      toast('Failed to delete order: ' + (result.error || 'Unknown error'), true);
    }
  } catch(e) {
    console.error('Delete failed:', e);
    toast('Error deleting order', true);
  }
}

/* Search filter for orders */
document.getElementById('ordersSearch')?.addEventListener('input', e => {
  const q = e.target.value.toLowerCase();
  const filtered = allOrders.filter(o =>
    (o.orderRef || '').toLowerCase().includes(q) ||
    (o.email || '').toLowerCase().includes(q) ||
    `${o.firstName} ${o.lastName}`.toLowerCase().includes(q)
  );
  
  const tbody = document.getElementById('ordersTableBody');
  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-cell">No matching orders.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map(o => {
    // Prioritize order-level customization notes, fallback to item-level custom data
    let customDisplay = o.customizationNotes || o.customization_notes || o.notes || '';
    
    // If no order-level notes, extract from items
    if (!customDisplay) {
      const customItems = (o.orderItems || o.items || []).filter(item => item.customColor || item.custom_color || item.customNotes || item.custom_notes);
      customDisplay = customItems.length > 0 
        ? customItems.map(item => {
            const color = item.customColor || item.custom_color;
            const notes = item.customNotes || item.custom_notes;
            return `${color ? `${color}` : ''}${color && notes ? ', ' : ''}${notes ? `${notes.substring(0, 30)}...` : ''}`;
          }).join(' | ')
        : '';
    }
    
    return `
    <tr>
      <td class="order-ref"><strong>${o.orderRef || '#AKJ-0'}</strong></td>
      <td>${o.firstName} ${o.lastName}</td>
      <td>${o.email}</td>
      <td>${formatPrice(o.totalAmount)}</td>
      <td><span class="order-status ${o.orderStatus}">${o.orderStatus || 'pending'}</span></td>
      <td>${o.paymentMethod || 'N/A'}</td>
      <td>
        ${customDisplay ? `<span class="notes-preview" title="${customDisplay}">${customDisplay.substring(0, 50)}${customDisplay.length > 50 ? '...' : ''}</span>` : '<span class="no-notes">—</span>'}
      </td>
      <td>${new Date(o.createdAt).toLocaleDateString('en-PH')}</td>
      <td>
        <div class="action-btns">
          <button class="btn-edit" onclick="viewOrderDetail(${o.id})">View</button>
          <select class="order-status-select" data-id="${o.id}" onchange="updateOrderStatus(this)">
            <option value="">Change status</option>
            <option value="pending" ${o.orderStatus === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="confirmed" ${o.orderStatus === 'confirmed' ? 'selected' : ''}>Confirmed</option>
            <option value="shipped" ${o.orderStatus === 'shipped' ? 'selected' : ''}>Shipped</option>
            <option value="delivered" ${o.orderStatus === 'delivered' ? 'selected' : ''}>Delivered</option>
            <option value="cancelled" ${o.orderStatus === 'cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </div>
      </td>
    </tr>`;
  }).join('');
});

/* ── Inventory ── */
function renderInventory() {
  const list = document.getElementById('inventoryList');
  if (!allProducts.length) {
    list.innerHTML = '<div class="text-center p-md text-muted">No products to manage.</div>';
    return;
  }

  list.innerHTML = allProducts.map(p => {
    const inStock = p.inStock;
    return `
    <div class="inv-row">
      <img class="inv-thumb" src="${p.image || ''}" alt="${p.name}" onerror="this.src='https://placehold.co/44x44/ede9fe/7c3aed?text=?'">
      <div class="inv-info">
        <span class="inv-name">${p.name}</span>
        <span class="inv-cat ${p.category}">${catLabel(p.category)}</span>
      </div>
      <span class="inv-price">${formatPrice(p.price)}</span>
      <div class="inv-toggle">
        <span class="inv-stock-label ${inStock ? 'in' : 'out'}" id="inv-label-${p.id}">
          ${inStock ? '● In Stock' : '○ Out of Stock'}
        </span>
        <label class="toggle-switch" title="Toggle stock">
          <input type="checkbox" data-id="${p.id}" ${inStock ? 'checked' : ''}>
          <span class="toggle-track"></span>
        </label>
      </div>
    </div>`;
  }).join('');

  list.querySelectorAll('input[type=checkbox]').forEach(chk => {
    chk.addEventListener('change', () => toggleStock(chk.dataset.id, chk.checked));
  });
}

async function toggleStock(id, inStock) {
  const label = document.getElementById('inv-label-' + id);
  if (label) {
    label.className = 'inv-stock-label ' + (inStock ? 'in' : 'out');
    label.textContent = inStock ? '● In Stock' : '○ Out of Stock';
  }
  /* Update local state */
  const p = allProducts.find(x => x.id == id);
  if (p) p.inStock = inStock;

  try {
    await fetch(API + 'products/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inStock }),
    });
    toast(inStock ? 'Marked as In Stock' : 'Marked as Out of Stock');
    renderDashboard();
    renderProductsTable(allProducts);
  } catch (e) {
    toast('Failed to update stock', true);
  }
}

async function deleteProduct(id) {
  try {
    const res = await fetch(API + 'products/' + id, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('API error ' + res.status);
    toast('Product deleted');
    await fetchProducts();
  } catch (e) {
    toast('Delete failed. Check console.', true);
    console.error(e);
  }
}

/* ── Customers / Customization Orders ── */
async function renderUsers() {
  const container = document.getElementById('usersList');
  container.innerHTML = '<div class="text-center p-md text-muted">Loading customization orders…</div>';

  try {
    // Fetch all users, then all their carts, collect items with custom data
    const usersRes = await fetch(API + 'users');
    let users = [];
    if (usersRes.ok) users = await usersRes.json();

    // Fallback: collect emails from products carts via a dedicated endpoint
    // We'll fetch all cart items with custom data from /api/cart/custom-orders
    const ordersRes = await fetch(API + 'cart/custom-orders');
    if (!ordersRes.ok) throw new Error('No custom-orders endpoint');
    const orders = await ordersRes.json();

    renderCustomOrders(container, orders);
  } catch (e) {
    // Fallback UI if endpoint not available yet
    container.innerHTML = `
      <div class="mb-lg">
        <h3 class="font-600 mb-sm">Customization Orders</h3>
        <p class="text-base text-muted">
          To enable this section, add the <code>GET /api/cart/custom-orders</code> endpoint to your <code>cart.php</code>.
          It should return all cart items where <code>custom_color</code> or <code>custom_notes</code> is not null,
          joined with user email and product name.
        </p>
      </div>
      <div class="custom-orders-list" id="customOrdersList"></div>`;

    // Still try to show data from allProducts context (customizable ones)
    const customizable = allProducts.filter(p => p.customizable);
    if (!customizable.length) return;
    const list = document.getElementById('customOrdersList');
    if (list) {
      list.innerHTML = `<p class="text-base text-muted" style="padding: 1rem 0;">
        ${customizable.length} customizable product${customizable.length !== 1 ? 's' : ''} available.
        Customer customization requests will appear here once the endpoint is live.
      </p>` + customizable.map(p => `
        <div class="custom-order-card">
          <img class="custom-order-thumb" src="${p.image || ''}" alt="${p.name}" onerror="this.src='https://placehold.co/44x44/ede9fe/7c3aed?text=?'">
          <div class="custom-order-info">
            <span class="custom-order-name">${p.name}</span>
            <span class="cat-badge ${p.category}" style="font-size:0.7rem;">${catLabel(p.category)}</span>
          </div>
          <span class="yes-badge">Customizable</span>
        </div>`).join('');
    }
  }
}

function renderMessages() {
  const container = document.getElementById('messagesList');
  const countEl = document.getElementById('messagesCount');
  const raw = localStorage.getItem('anykoyari_contact_messages') || '[]';
  let messages = [];

  try {
    messages = JSON.parse(raw) || [];
  } catch (e) {
    messages = [];
  }

  if (countEl) {
    countEl.textContent = `${messages.length} message${messages.length !== 1 ? 's' : ''}`;
  }

  if (!container) return;
  if (!messages.length) {
    container.innerHTML = '<div class="text-center p-md text-muted">No messages yet.</div>';
    return;
  }

  container.innerHTML = messages.map(msg => {
    const date = new Date(msg.createdAt || Date.now());
    const sentAt = date.toLocaleString('en-PH', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });

    return `
      <div class="message-card">
        <div class="message-card-top">
          <div>
            <span class="message-name">${escapeHtml(msg.firstName)} ${escapeHtml(msg.lastName)}</span>
            <span class="message-email">${escapeHtml(msg.email)}</span>
          </div>
          <div class="message-meta">
            <span class="message-date">${sentAt}</span>
            <button type="button" class="btn-delete message-delete-btn" data-id="${msg.id}">Delete</button>
          </div>
        </div>
        <p class="message-body">${escapeHtml(msg.message)}</p>
      </div>`;
  }).join('');

  container.querySelectorAll('.message-delete-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const messageId = btn.dataset.id;
      deleteMessage(messageId);
    });
  });
}

function deleteMessage(id) {
  const raw = localStorage.getItem('anykoyari_contact_messages') || '[]';
  let messages = [];

  try {
    messages = JSON.parse(raw) || [];
  } catch (e) {
    messages = [];
  }

  const filtered = messages.filter(msg => String(msg.id) !== String(id));
  localStorage.setItem('anykoyari_contact_messages', JSON.stringify(filtered));
  toast('Message deleted');
  renderMessages();
}

function renderCustomOrders(container, orders) {
  if (!orders.length) {
    container.innerHTML = `
      <div class=\"empty-state\">
        <img src=\"images/svgs/wand-magic-sparkles-solid-full.svg\" alt=\"\" class=\"empty-state-icon\">
        <h3 class=\"empty-state-title\">No customization orders yet</h3>
        <p class=\"empty-state-text\">When customers add customizable items with notes or color preferences, they'll appear here.</p>
      </div>`;
    return;
  }

  function ensureImagePath(img) {
    if (!img) return 'https://placehold.co/44x44/f3e8ff/9333ea';
    if (img.startsWith('http')) return img;
    if (img.startsWith('/')) return img;
    return 'images/' + img;
  }

  container.innerHTML = `
    <div class="custom-orders-header">
      <h3 class="custom-orders-title">Customization Orders <span class="custom-orders-badge">${orders.length}</span></h3>
    </div>
    <div class="custom-orders-list">
      ${orders.map(o => `
        <div class="custom-order-card">
          <img class="custom-order-thumb" src="${ensureImagePath(o.image)}" alt="${o.name}" onerror="this.src='https://placehold.co/44x44/f3e8ff/9333ea'">
          <div class="custom-order-info">
            <span class="custom-order-name">${o.name}</span>
            <span class="custom-order-email">${o.user_email}</span>
            <div class="custom-order-meta">
              ${o.custom_color ? `<span class="custom-chip-color">Color: ${o.custom_color}</span>` : ''}
              ${o.custom_notes ? `<div class="custom-chip-notes">Request: ${o.custom_notes}</div>` : ''}
            </div>
          </div>
          <div class="custom-order-meta-right">
            <span class="cat-badge ${o.category}">${catLabel(o.category)}</span>
            <span class="custom-order-qty">Qty: ${o.qty}</span>
          </div>
        </div>`).join('')}
    </div>`;
}

/* ── Modal: Add / Edit Product ── */
document.getElementById('addProductBtn').addEventListener('click', openAddModal);
document.getElementById('closeModal').addEventListener('click',   closeProductModal);
document.getElementById('cancelModal').addEventListener('click',  closeProductModal);
document.getElementById('saveProductBtn').addEventListener('click', saveProduct);
document.getElementById('deleteProductBtn').addEventListener('click', async () => {
  if (!editingId) return;
  if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
    return;
  }
  await deleteProduct(editingId);
  closeProductModal();
});

/* Close modal on overlay click */
productModal.addEventListener('click', e => { if (e.target === productModal) closeProductModal(); });

/* Image preview */
document.getElementById('fImage').addEventListener('input', e => {
  const preview = document.getElementById('imgPreview');
  const url = e.target.value.trim();
  if (url) {
    preview.src = url;
    preview.style.display = 'block';
    preview.onerror = () => { preview.style.display = 'none'; };
  } else {
    preview.style.display = 'none';
  }
});

function openAddModal() {
  editingId = null;
  document.getElementById('modalTitle').textContent = 'Add Product';
  document.getElementById('deleteProductBtn').style.display = 'none';
  clearForm();
  productModal.classList.add('open');
}

function openEditModal(id) {
  const p = allProducts.find(x => x.id == id);
  if (!p) return;
  editingId = id;
  document.getElementById('modalTitle').textContent = 'Edit Product';
  document.getElementById('deleteProductBtn').style.display = 'inline-block';

  document.getElementById('fName').value      = p.name || '';
  document.getElementById('fDesc').value      = p.desc || '';
  document.getElementById('fCategory').value  = p.category || 'clay';
  document.getElementById('fPrice').value     = p.price || '';
  document.getElementById('fImage').value     = p.image || '';
  document.getElementById('fTags').value      = Array.isArray(p.tags) ? p.tags.join(', ') : (p.tags || '');
  document.getElementById('fInStock').checked      = !!p.inStock;
  document.getElementById('fCustomizable').checked = !!p.customizable;

  const preview = document.getElementById('imgPreview');
  if (p.image) { preview.src = p.image; preview.style.display = 'block'; }
  else { preview.style.display = 'none'; }

  productModal.classList.add('open');
}

function closeProductModal() {
  productModal.classList.remove('open');
  editingId = null;
  clearForm();
}

function clearForm() {
  ['fName','fDesc','fPrice','fImage','fTags'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('fCategory').value    = 'clay';
  document.getElementById('fInStock').checked   = true;
  document.getElementById('fCustomizable').checked = false;
  const preview = document.getElementById('imgPreview');
  preview.style.display = 'none';
  preview.src = '';
}

async function saveProduct() {
  const name     = document.getElementById('fName').value.trim();
  const desc     = document.getElementById('fDesc').value.trim();
  const category = document.getElementById('fCategory').value;
  const price    = parseFloat(document.getElementById('fPrice').value);
  const imageUrl = document.getElementById('fImage').value.trim();
  const tags     = document.getElementById('fTags').value.split(',').map(t => t.trim()).filter(Boolean);
  const inStock      = document.getElementById('fInStock').checked;
  const customizable = document.getElementById('fCustomizable').checked;

  if (!name || !desc || isNaN(price) || !imageUrl) {
    toast('Please fill in all required fields.', true);
    return;
  }

  const payload = { name, desc, category, price, image: imageUrl, tags, inStock: !!inStock, customizable: !!customizable };
  const btn = document.getElementById('saveProductBtn');
  btn.disabled = true;
  btn.textContent = 'Saving…';

  try {
    let res;
    if (editingId) {
      res = await fetch(API + 'products/' + editingId, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } else {
      res = await fetch(API + 'products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }

    if (!res.ok) throw new Error('API error ' + res.status);
    toast(editingId ? 'Product updated!' : 'Product added!');
    closeProductModal();
    await fetchProducts();
  } catch (e) {
    toast('Save failed. Check console.', true);
    console.error(e);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Product';
  }
}

/* ── Keyboard: close modals on Escape ── */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeProductModal();
    closeSidebar();
  }
});

/* ── Boot ── */
fetchProducts();
fetchOrders();
