    // FAQ accordion
    document.querySelectorAll('.faq-question').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const isOpen = btn.getAttribute('aria-expanded') === 'true';

        // Close all
        document.querySelectorAll('.faq-item').forEach(i => {
          i.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
          i.classList.remove('open');
        });

        // Open clicked if it was closed
        if (!isOpen) {
          btn.setAttribute('aria-expanded', 'true');
          item.classList.add('open');
        }
      });
    });

    // Category filter tabs
    document.querySelectorAll('.faqs-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.faqs-tab').forEach(t => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');

        const cat = tab.dataset.cat;
        document.querySelectorAll('.faq-item').forEach(item => {
          if (cat === 'all' || item.dataset.cat === cat) {
            item.style.display = '';
          } else {
            item.style.display = 'none';
            item.classList.remove('open');
            item.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
          }
        });
      });
    });