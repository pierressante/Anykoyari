/* ── Step navigation ── */
/* Check if user is logged in */
const checkoutUser = JSON.parse(localStorage.getItem('anykoyari_user') || 'null');
if (!checkoutUser || !checkoutUser.id) {
  window.location.href = 'index.html?login=true&redirect=checkout';
}

const sections = ['sectionContact','sectionShipping','sectionPayment','sectionReview'];
const progressSteps = document.querySelectorAll('.checkout-steps .step');
const progressConnectors = document.querySelectorAll('.checkout-steps .step-connector');

function goToStep(id) {
  const currentIdx = sections.indexOf(id);
  sections.forEach((sid, i) => {
    const el = document.getElementById(sid);
    el.classList.remove('active','completed');
    if (i < currentIdx) el.classList.add('completed');
    if (i === currentIdx) el.classList.add('active');
  });
  // Update progress bar
  const progressMap = {
    sectionContact: 1, sectionShipping: 2,
    sectionPayment: 3, sectionReview: 4
  };
  const targetStep = progressMap[id];
  document.querySelectorAll('.checkout-steps .step').forEach((s,i) => {
    s.classList.remove('active','done');
    const n = i/2 + 1; // steps are 0,2,4,6,8 index in the list
    // easier: re-query
  });
  updateProgressBar(targetStep);
  // Pre-fill review
  if (id === 'sectionReview') fillReview();
  document.getElementById(id).scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function goBack(id) {
  goToStep(id);
}

function updateProgressBar(targetStep) {
  // targetStep 1-5: 1=Contact(2), 2=Shipping(3), 3=Payment(4), 4=Confirm(5)
  // Cart is step 1 (always done)
  const stepEls = [...document.querySelectorAll('.checkout-steps .step')];
  const connEls = [...document.querySelectorAll('.checkout-steps .step-connector')];
  stepEls.forEach((s, i) => {
    s.classList.remove('active','done');
    if (i + 1 < targetStep + 1) s.classList.add('done');
    if (i + 1 === targetStep + 1) s.classList.add('active');
  });
  connEls.forEach((c, i) => {
    c.classList.remove('done');
    if (i < targetStep) c.classList.add('done');
  });
}

/* ── Calculate and update total ── */
function updateCheckoutSummary() {
  const subtotalText = document.getElementById('coSubtotal').textContent.replace('₱', '').replace(',', '');
  const subtotal = parseFloat(subtotalText) || 0;
  
  const shippingMethod = document.querySelector('input[name="shipping"]:checked')?.value || 'standard';
  let shippingCost = 0;
  if (shippingMethod === 'express') {
    shippingCost = 120;
  }
  
  const tax = subtotal * 0.12;
  const total = subtotal + tax + shippingCost;
  
  // Update shipping display
  const shippingEl = document.getElementById('coShipping');
  if (shippingCost > 0) {
    shippingEl.textContent = '₱' + shippingCost.toFixed(2);
  } else {
    shippingEl.innerHTML = '<span class="free-label">FREE</span>';
  }
  
  // Update total
  document.getElementById('coTotal').textContent = '₱' + total.toFixed(2);
}

/* ── Shipping option click ── */
document.querySelectorAll('.shipping-option').forEach(opt => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('.shipping-option').forEach(o => o.classList.remove('selected'));
    opt.classList.add('selected');
    opt.querySelector('input').checked = true;
    updateCheckoutSummary();
  });
});

/* ── Payment method select ── */
function selectPayment(el, method) {
  document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('selected'));
  el.classList.add('selected');
  el.querySelector('input').checked = true;
  document.querySelectorAll('.payment-instructions').forEach(p => p.classList.remove('active'));
  const instrMap = { gcash:'instrGcash', maya:'instrMaya', cod:'instrCod', bank:'instrBank' };
  document.getElementById(instrMap[method]).classList.add('active');
  // Update review
  const nameMap = { gcash:'GCash', maya:'Maya', cod:'Cash on Delivery', bank:'Bank Transfer' };
  document.getElementById('reviewPayment').textContent = nameMap[method];
}

/* ── File upload label update ── */
function handleFileUpload(input, labelId) {
  const label = document.getElementById(labelId);
  if (input.files && input.files[0]) {
    label.textContent = '✓ ' + input.files[0].name;
  }
}

/* ── Fill review ── */
function fillReview() {
  const fn = document.getElementById('firstName').value || '—';
  const ln = document.getElementById('lastName').value || '';
  const em = document.getElementById('email').value || '';
  const ph = document.getElementById('phone').value || '';
  document.getElementById('reviewContact').textContent =
    `${fn} ${ln}`.trim() + (em ? ' · ' + em : '') + (ph ? ' · ' + ph : '');

  const addr  = document.getElementById('address').value   || '—';
  const city  = document.getElementById('city').value      || '';
  const baranggay  = document.getElementById('baranggay').value  || '';
  const zip   = document.getElementById('zip').value       || '';
  document.getElementById('reviewAddress').textContent =
    [addr, city, baranggay, zip].filter(Boolean).join(', ');
}

/* ── Place order ── */
async function placeOrder() {
  const agreed = document.getElementById('agreeTerms').checked;
  if (!agreed) {
    document.getElementById('agreeTerms').parentElement.style.animation = 'shake 0.4s ease';
    setTimeout(() => document.getElementById('agreeTerms').parentElement.style.animation = '', 400);
    return;
  }
  
  // Collect form data
  const contact = {
    firstName: document.getElementById('firstName').value.trim(),
    lastName: document.getElementById('lastName').value.trim(),
    email: document.getElementById('email').value.trim(),
    phone: document.getElementById('phone').value.trim(),
  };

  const shipping = {
    address: document.getElementById('address').value.trim(),
    city: document.getElementById('city').value.trim(),
    baranggay: document.getElementById('baranggay').value.trim(),
    zip: document.getElementById('zip').value.trim(),
    notes: document.getElementById('notes').value.trim(),
    method: document.querySelector('input[name="shipping"]:checked')?.value || 'standard',
  };

  // Validate required fields
  if (!contact.firstName || !contact.email) {
    alert('Please fill in all required contact fields');
    goToStep('sectionContact');
    return;
  }
  if (!shipping.address || !shipping.city || !shipping.baranggay || !shipping.zip) {
    alert('Please fill in all required shipping fields');
    goToStep('sectionShipping');
    return;
  }

  // Get cart items
  const cartData = JSON.parse(localStorage.getItem('anykoyari_cart') || '[]');
  if (!cartData || cartData.length === 0) {
    alert('Your cart is empty!');
    return;
  }

  // Map cart items to ensure they have required fields
  const mappedItems = cartData.map(item => ({
    id: item.id || item.productId || 0,
    name: item.name || 'Unknown',
    price: parseFloat(item.price) || 0,
    qty: parseInt(item.qty) || 1,
    category: item.category || 'clay',
    customColor: item.customColor || null,
    customNotes: item.customNotes || null,
  }));

  // Calculate totals
  let subtotal = 0;
  mappedItems.forEach(item => {
    subtotal += (item.price || 0) * (item.qty || 1);
  });
  
  const tax = subtotal * 0.12;
  const shippingCost = shipping.method === 'express' ? 120 : 0;
  const total = subtotal + tax + shippingCost;

  try {
    // Show loading state
    const placeOrderBtn = document.getElementById('placeOrderBtn');
    const originalText = placeOrderBtn.innerHTML;
    placeOrderBtn.disabled = true;
    placeOrderBtn.innerHTML = 'Processing...';

    // Get proof of payment file
    const gcashProofInput = document.getElementById('gcashProof');
    let proofFile = null;
    let proofFileName = null;
    
    if (gcashProofInput && gcashProofInput.files && gcashProofInput.files[0]) {
      const file = gcashProofInput.files[0];
      proofFileName = `proof_${Date.now()}.${file.name.split('.').pop()}`;
      proofFile = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.readAsDataURL(file);
      });
    }

    // Prepare order payload
    const currentUser = JSON.parse(localStorage.getItem('anykoyari_user') || 'null');
    const orderPayload = {
      userId: currentUser ? currentUser.id : null,
      contact,
      shipping,
      customizationNotes: document.getElementById('notes').value.trim(),
      payment: {
        method: 'gcash',
        proofFile: proofFile,
        proofFileName: proofFileName,
      },
      items: mappedItems,
      totals: {
        subtotal: subtotal.toFixed(2),
        shipping: shippingCost.toFixed(2),
        tax: tax.toFixed(2),
        total: total.toFixed(2),
      },
    };

    // Send order to API (using router)
    const response = await fetch('php/router.php?_path=orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(orderPayload),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Failed to place order');
    }

    // Clear cart
    localStorage.removeItem('anykoyari_cart');
    localStorage.removeItem('checkout_cart');

    // Show success state
    const ref = result.orderRef || '#AKJ-' + Date.now();
    document.getElementById('orderRef').textContent = ref;

    // Hide all sections, show success
    sections.forEach(id => { 
      const el = document.getElementById(id);
      if (el) el.style.display = 'none'; 
    });
    const successEl = document.getElementById('checkoutSuccess');
    if (successEl) successEl.classList.remove('hidden');

    // Update progress to all done
    document.querySelectorAll('.checkout-steps .step').forEach(s => { 
      s.classList.remove('active'); 
      s.classList.add('done'); 
    });
    document.querySelectorAll('.checkout-steps .step-connector').forEach(c => c.classList.add('done'));

    // Update cart count
    if (document.getElementById('cartCount')) {
      document.getElementById('cartCount').textContent = '0';
    }

  } catch (error) {
    console.error('Order placement error:', error);
    alert('Error placing order: ' + error.message);
    
    // Restore button state
    const placeOrderBtn = document.getElementById('placeOrderBtn');
    placeOrderBtn.disabled = false;
    placeOrderBtn.innerHTML = '<img src="images/svgs/lock-solid-full.svg" alt="" class="icon icon-filter-white"> Place Order';
  }
}

/* ── Update order notes in summary ── */
document.getElementById('notes').addEventListener('input', (e) => {
  const notes = e.target.value.trim();
  const notesSection = document.getElementById('summaryNotesSection');
  const summaryNotes = document.getElementById('summaryNotes');
  if (notes) {
    notesSection.style.display = 'block';
    summaryNotes.textContent = notes;
  } else {
    notesSection.style.display = 'none';
  }
});

/* ── Shake animation for checkbox ── */
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `@keyframes shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-6px)} 75%{transform:translateX(6px)} }`;
document.head.appendChild(shakeStyle);

/* ── Sync cart count from localStorage (matches script.js) ── */
try {
  const cart = JSON.parse(localStorage.getItem('anykoyari_cart') || '[]');
  const count = cart.reduce((a, i) => a + (i.qty || 1), 0);
  document.getElementById('cartCount').textContent = count;
  // Populate summary from cart
  if (cart.length) {
    const list = document.getElementById('checkoutSummaryItems');
    list.innerHTML = '';
    let sub = 0;
    cart.forEach(item => {
      const total = (item.price || 0) * (item.qty || 1);
      sub += total;
      const div = document.createElement('div');
      div.className = 's-item';
      div.innerHTML = `
        <img class="s-item-img" src="${item.image || ''}" alt="${item.name || 'Item'}">
        <div class="s-item-info">
          <p class="s-item-name">${item.name || 'Item'}</p>
          <span class="s-item-tag ${item.category || 'clay'}">${item.category === 'clay' ? 'Clay' : 'Crochet'}</span>
          ${item.customColor ? `<div style="font-size:0.75rem;color:var(--ink-soft);margin-top:0.25rem;">Color: ${item.customColor}</div>` : ''}
          ${item.customNotes ? `<div style="font-size:0.75rem;color:var(--ink-soft);margin-top:0.25rem;">Note: ${item.customNotes}</div>` : ''}
        </div>
        <div class="s-item-price">
          <span class="s-item-qty">×${item.qty || 1}</span>
          <span class="s-item-total">₱${total.toFixed(2)}</span>
        </div>`;
      list.appendChild(div);
    });
    const tax = sub * 0.12;
    document.getElementById('coSubtotal').textContent = '₱' + sub.toFixed(2);
    document.getElementById('coTax').textContent = '₱' + tax.toFixed(2);
    document.getElementById('coTotal').textContent = '₱' + (sub + tax).toFixed(2);
  }
} catch(e) {}
