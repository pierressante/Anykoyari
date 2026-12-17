/* ════════════════════════════════════════════════════
   track-order.js — anykoyari by j | Order Tracking
   ════════════════════════════════════════════════════ */

'use strict';

// Auto-detect API base URL (use relative path for compatibility)
const API = 'php/router.php?_path=';

/* ── DOM Elements ── */
const trackForm = document.getElementById('trackForm');
const trackEmail = document.getElementById('trackEmail');
const trackOrderRef = document.getElementById('trackOrderRef');
const trackLoading = document.getElementById('trackLoading');
const trackResult = document.getElementById('trackResult');
const trackError = document.getElementById('trackError');
const trackAnother = document.getElementById('trackAnother');
const tryAgain = document.getElementById('tryAgain');
const toast = document.getElementById('toast');
const toastMsg = document.getElementById('toastMsg');

/* ── State ── */
let currentOrder = null;

/* ── Helpers ── */
function formatPrice(p) {
  return '₱' + Number(p).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateStr) {
  if (!dateStr) return 'Pending';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatShippingMethod(method) {
  const map = {
    'standard': 'Standard Shipping (7-10 days)',
    'express': 'Express Shipping (3-5 days)',
    'pickup': 'Local Pickup'
  };
  return map[method] || method;
}

function showToast(message) {
  toastMsg.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2800);
}

function hideAllStates() {
  trackForm.parentElement.parentElement.classList.add('hidden');
  trackLoading.classList.add('hidden');
  trackResult.classList.add('hidden');
  trackError.classList.add('hidden');
}

function showForm() {
  trackForm.parentElement.parentElement.classList.remove('hidden');
  trackLoading.classList.add('hidden');
  trackResult.classList.add('hidden');
  trackError.classList.add('hidden');
}

function showLoading() {
  trackForm.parentElement.parentElement.classList.add('hidden');
  trackLoading.classList.remove('hidden');
  trackResult.classList.add('hidden');
  trackError.classList.add('hidden');
}

function showResult() {
  trackForm.parentElement.parentElement.classList.add('hidden');
  trackLoading.classList.add('hidden');
  trackResult.classList.remove('hidden');
  trackError.classList.add('hidden');
}

function showError(message) {
  trackForm.parentElement.parentElement.classList.add('hidden');
  trackLoading.classList.add('hidden');
  trackResult.classList.add('hidden');
  trackError.classList.remove('hidden');
  document.getElementById('errorMessage').textContent = message;
}

/* ── Validation ── */
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function validateOrderRef(ref) {
  return ref.trim().length > 0;
}

function clearErrors() {
  document.getElementById('emailError').textContent = '';
  document.getElementById('emailError').classList.remove('show');
  document.getElementById('orderRefError').textContent = '';
  document.getElementById('orderRefError').classList.remove('show');
  trackEmail.classList.remove('error');
  trackOrderRef.classList.remove('error');
}

function showFieldError(fieldId, message) {
  const field = document.getElementById(fieldId);
  const errorEl = document.getElementById(fieldId + 'Error');
  if (field && errorEl) {
    field.classList.add('error');
    errorEl.textContent = message;
    errorEl.classList.add('show');
  }
}

/* ── Check for URL params (for direct tracking links) ── */
function checkUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const email = params.get('email');
  const orderRef = params.get('ref');
  
  if (email && orderRef) {
    trackEmail.value = email;
    trackOrderRef.value = orderRef;
    trackForm.dispatchEvent(new Event('submit'));
  }
}

/* ── Fetch Order ── */
async function fetchOrderStatus(email, orderRef) {
  try {
    showLoading();
    
    // First, get all orders (since we need to filter by email + ref on frontend for security)
    const response = await fetch(API + 'orders&email=' + encodeURIComponent(email) + '&orderRef=' + encodeURIComponent(orderRef));
    
    if (!response.ok) {
      throw new Error('Failed to fetch order');
    }
    
    const data = await response.json();
    
    // If it's an error response
    if (data.error) {
      showError(data.error || 'Order not found. Please check your email and order reference.');
      return;
    }
    
    // data could be an array or a single order object
    let order = null;
    if (Array.isArray(data)) {
      // Filter orders by email and orderRef
      order = data.find(o => 
        o.email?.toLowerCase() === email.toLowerCase() && 
        o.orderRef?.toUpperCase() === orderRef.toUpperCase()
      );
    } else if (data.orderRef) {
      // Single order returned
      if (data.email?.toLowerCase() === email.toLowerCase() && 
          data.orderRef?.toUpperCase() === orderRef.toUpperCase()) {
        order = data;
      }
    }
    
    if (!order) {
      showError('Order not found. Please double-check your email address and order reference.');
      return;
    }
    
    currentOrder = order;
    displayOrderStatus(order);
    showResult();
    
  } catch (error) {
    console.error('Fetch error:', error);
    showError('An error occurred while fetching your order. Please try again.');
  }
}

/* ── Display Order Details ── */
function displayOrderStatus(order) {
  // Order header
  document.getElementById('resultOrderRef').textContent = order.orderRef || '#Unknown';
  document.getElementById('resultOrderDate').textContent = formatDate(order.createdAt);
  
  // Status badge
  const statusBadge = document.getElementById('resultStatusBadge');
  statusBadge.textContent = (order.orderStatus || 'pending').charAt(0).toUpperCase() + (order.orderStatus || 'pending').slice(1);
  statusBadge.className = 'order-status-badge ' + (order.orderStatus || 'pending');
  
  // Timeline status
  const statusMap = {
    'pending': 'pending',
    'confirmed': 'confirmed',
    'shipped': 'shipped',
    'delivered': 'delivered',
    'cancelled': 'cancelled'
  };
  
  const currentStatus = statusMap[order.orderStatus] || 'pending';
  const statusOrder = ['pending', 'confirmed', 'shipped', 'delivered'];
  const currentIndex = statusOrder.indexOf(currentStatus);
  
  document.querySelectorAll('.timeline-step').forEach((step, index) => {
    const stepStatus = step.dataset.status;
    if (statusOrder.indexOf(stepStatus) <= currentIndex && currentStatus !== 'cancelled') {
      step.classList.add('completed');
    } else {
      step.classList.remove('completed');
    }
  });
  
  // Set timeline dates
  document.getElementById('dateOrdered').textContent = formatDate(order.createdAt);
  document.getElementById('dateConfirmed').textContent = order.orderStatus === 'pending' ? 'Pending' : formatDate(order.updatedAt);
  document.getElementById('dateShipped').textContent = order.orderStatus === 'shipped' || order.orderStatus === 'delivered' ? formatDate(order.updatedAt) : 'Pending';
  document.getElementById('dateDelivered').textContent = order.orderStatus === 'delivered' ? formatDate(order.updatedAt) : 'Pending';
  
  // Order items
  const itemsContainer = document.getElementById('orderItems');
  if (order.items && order.items.length > 0) {
    itemsContainer.innerHTML = order.items.map(item => `
      <div class="order-item">
        <div class="item-info">
          <div class="item-name">${item.product_name || 'Unknown Product'}</div>
          <div class="item-qty">Qty: ${item.quantity || 1}${item.custom_color ? ` • Color: ${item.custom_color}` : ''}${item.custom_notes ? ` • ${item.custom_notes.substring(0, 30)}${item.custom_notes.length > 30 ? '...' : ''}` : ''}</div>
        </div>
        <div class="item-price">${formatPrice(item.product_price || 0)}</div>
      </div>
    `).join('');
  } else {
    itemsContainer.innerHTML = '<p class="no-items">No items in this order</p>';
  }
  
  // Totals
  document.getElementById('summarySubtotal').textContent = formatPrice(order.subtotal || 0);
  document.getElementById('summaryShipping').textContent = formatPrice(order.shippingCost || 0);
  document.getElementById('summaryTax').textContent = formatPrice(order.tax || 0);
  document.getElementById('summaryTotal').textContent = formatPrice(order.totalAmount || 0);
  
  // Shipping details
  document.getElementById('recipientName').textContent = `${order.firstName || ''} ${order.lastName || ''}`.trim();
  document.getElementById('shippingAddress').textContent = order.address || '—';
  document.getElementById('shippingCity').textContent = `${order.city || ''} ${order.baranggay || ''}`.trim();
  document.getElementById('shippingZip').textContent = order.zipCode || '—';
  document.getElementById('shippingMethod').textContent = formatShippingMethod(order.shippingMethod);
  
  // Contact info
  document.getElementById('contactEmail').textContent = order.email || '—';
  document.getElementById('contactPhone').textContent = order.phone || '—';
  
  // Notes (if any)
  const notesSection = document.getElementById('notesSection');
  const notesContent = document.getElementById('notesContent');
  if (order.notes) {
    notesContent.textContent = order.notes;
    notesSection.classList.remove('hidden');
  } else {
    notesSection.classList.add('hidden');
  }
}

/* ── Form Submit ── */
trackForm.addEventListener('submit', (e) => {
  e.preventDefault();
  clearErrors();
  
  const email = trackEmail.value.trim();
  const orderRef = trackOrderRef.value.trim().toUpperCase();
  
  // Validate
  let hasError = false;
  
  if (!email) {
    showFieldError('trackEmail', 'Email is required');
    hasError = true;
  } else if (!validateEmail(email)) {
    showFieldError('trackEmail', 'Please enter a valid email address');
    hasError = true;
  }
  
  if (!orderRef) {
    showFieldError('trackOrderRef', 'Order reference is required');
    hasError = true;
  } else if (!validateOrderRef(orderRef)) {
    showFieldError('trackOrderRef', 'Please enter a valid order reference');
    hasError = true;
  }
  
  if (hasError) {
    return;
  }
  
  // Fetch order
  fetchOrderStatus(email, orderRef);
});

/* ── Action Buttons ── */
trackAnother.addEventListener('click', () => {
  clearErrors();
  trackEmail.value = '';
  trackOrderRef.value = '';
  trackEmail.focus();
  showForm();
});

tryAgain.addEventListener('click', () => {
  clearErrors();
  trackEmail.value = '';
  trackOrderRef.value = '';
  trackEmail.focus();
  showForm();
});

/* ── Copy to Clipboard (for order ref) ── */
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-copy]')) {
    const text = e.target.closest('[data-copy]').dataset.copy;
    navigator.clipboard.writeText(text).then(() => {
      showToast('Copied to clipboard!');
    }).catch(err => {
      console.error('Failed to copy:', err);
    });
  }
});

/* ── Initialize ── */
document.addEventListener('DOMContentLoaded', () => {
  checkUrlParams();
  trackEmail.focus();
});
