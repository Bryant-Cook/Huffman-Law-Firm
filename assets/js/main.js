'use strict';

/* ============================================================
   Copyright year
============================================================ */
const yearEl = document.getElementById('copyright-year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ============================================================
   Header scroll shadow
============================================================ */
const siteHeader = document.querySelector('.site-header');
if (siteHeader) {
  window.addEventListener('scroll', () => {
    siteHeader.classList.toggle('is-scrolled', window.scrollY > 60);
  }, { passive: true });
}

/* ============================================================
   Mobile navigation
============================================================ */
const navToggle  = document.querySelector('.nav-toggle');
const primaryNav = document.getElementById('primary-nav');

function openNav() {
  primaryNav.classList.add('is-open');
  navToggle.setAttribute('aria-expanded', 'true');
  navToggle.setAttribute('aria-label', 'Close navigation menu');
}

function closeNav() {
  primaryNav.classList.remove('is-open');
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.setAttribute('aria-label', 'Open navigation menu');
}

if (navToggle && primaryNav) {
  navToggle.addEventListener('click', () => {
    navToggle.getAttribute('aria-expanded') === 'true' ? closeNav() : openNav();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
      closeNav();
      navToggle.focus();
    }
  });

  primaryNav.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      if (window.innerWidth < 768) closeNav();
    });
  });

  // On resize to desktop, ensure nav is visible (CSS handles display via class)
  window.addEventListener('resize', () => {
    if (window.innerWidth >= 768) primaryNav.classList.remove('is-open');
  }, { passive: true });
}

/* ============================================================
   Contact form — spam protection + submission
   ─────────────────────────────────────────────────────────────
   Three layers of protection:
   1. Honeypot field (_gotcha) — bots fill it, humans leave blank
   2. Timing gate — submission rejected if < 5 s after page load
   3. Math captcha — JS-generated, not in HTML source
============================================================ */
const PAGE_LOAD_TIME = Date.now();
let   captchaAnswer  = null;

function initCaptcha() {
  const questionEl = document.getElementById('captcha-question');
  if (!questionEl) return;
  const a = Math.floor(Math.random() * 9) + 1;
  const b = Math.floor(Math.random() * 9) + 1;
  captchaAnswer = a + b;
  questionEl.textContent = `What is ${a} + ${b}?`;
}

initCaptcha();

/* ── Form references ── */
const form      = document.getElementById('contact-form');
const statusEl  = document.getElementById('form-status');
const submitBtn = document.getElementById('submit-btn');

if (!form) {
  // Nothing to do if form is absent
  // (keeps the rest of this script safe)
}

/* ── Helpers ── */
function showError(fieldId, msg) {
  const el = document.getElementById('err-' + fieldId);
  if (!el) return;
  el.textContent = msg;
  el.removeAttribute('hidden');
}

function clearError(fieldId) {
  const el = document.getElementById('err-' + fieldId);
  if (!el) return;
  el.textContent = '';
  el.setAttribute('hidden', '');
}

function markInvalid(input, state) {
  if (state) {
    input.classList.add('is-invalid');
    input.setAttribute('aria-invalid', 'true');
  } else {
    input.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
  }
}

/* Clear field error on user input */
if (form) {
  form.querySelectorAll('.form-input').forEach((input) => {
    input.addEventListener('input', () => {
      markInvalid(input, false);
      clearError(input.id.replace('f-', ''));
    });
  });
}

/* ── Validation ── */
function validateForm(data) {
  let valid = true;

  // Clear all previous errors
  ['name', 'email', 'matter', 'message', 'captcha'].forEach(clearError);

  const name    = (data.get('name')           || '').trim();
  const email   = (data.get('email')          || '').trim();
  const matter  = (data.get('matter')         || '').trim();
  const message = (data.get('message')        || '').trim();
  const captcha = (data.get('_captcha_answer')|| '').trim();
  const honey   = (data.get('_gotcha')        || '').trim();

  // 1. Honeypot — filled = almost certainly a bot; return null = silent fake success
  if (honey.length > 0) return null;

  // 2. Timing gate
  if ((Date.now() - PAGE_LOAD_TIME) < 5000) return null;

  // 3. Field validation
  const nameInput    = document.getElementById('f-name');
  const emailInput   = document.getElementById('f-email');
  const matterInput  = document.getElementById('f-matter');
  const messageInput = document.getElementById('f-message');
  const captchaInput = document.getElementById('f-captcha');

  if (name.length < 2) {
    showError('name', 'Please enter your full name.');
    markInvalid(nameInput, true);
    valid = false;
  }

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(email)) {
    showError('email', 'Please enter a valid email address.');
    markInvalid(emailInput, true);
    valid = false;
  }

  if (!matter) {
    showError('matter', 'Please select an area of interest.');
    markInvalid(matterInput, true);
    valid = false;
  }

  if (message.length < 10) {
    showError('message', 'Please provide a brief description (at least 10 characters).');
    markInvalid(messageInput, true);
    valid = false;
  }

  // 4. Math captcha
  if (!captcha || parseInt(captcha, 10) !== captchaAnswer) {
    showError('captcha', 'Incorrect answer — please try again.');
    markInvalid(captchaInput, true);
    initCaptcha(); // regenerate question
    if (captchaInput) captchaInput.value = '';
    valid = false;
  }

  return valid;
}

/* ── Submission ── */
function setLoading(on) {
  const label   = submitBtn.querySelector('.btn-label');
  const loading = submitBtn.querySelector('.btn-loading');
  submitBtn.disabled = on;
  if (on) {
    label.setAttribute('hidden', '');
    loading.removeAttribute('hidden');
  } else {
    label.removeAttribute('hidden');
    loading.setAttribute('hidden', '');
  }
}

function showStatus(type, msg) {
  statusEl.className = 'form-status is-' + type;
  statusEl.textContent = msg;
  statusEl.removeAttribute('hidden');
  statusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function handleSubmit(e) {
  e.preventDefault();
  if (!statusEl || !submitBtn) return;

  statusEl.setAttribute('hidden', '');
  statusEl.className = 'form-status';

  const data   = new FormData(form);
  const result = validateForm(data);

  // Honeypot / timing triggered → fake success (silent discard)
  if (result === null) {
    showStatus('success', 'Thank you! Your message has been received. Justin will be in touch shortly.');
    form.reset();
    initCaptcha();
    return;
  }

  if (!result) {
    // Focus first invalid field
    const first = form.querySelector('.is-invalid');
    if (first) first.focus();
    return;
  }

  // Remove captcha answer from submission (not needed server-side)
  data.delete('_captcha_answer');

  setLoading(true);

  try {
    const res = await fetch(form.action, {
      method:  'POST',
      body:    data,
      headers: { Accept: 'application/json' },
    });

    if (res.ok) {
      showStatus('success', 'Thank you! Your message has been received. Justin will be in touch shortly.');
      form.reset();
      initCaptcha();
    } else {
      const json = await res.json().catch(() => ({}));
      const msg  = json.error || 'Something went wrong. Please try again or email justin@huffmanlawpc.com directly.';
      showStatus('error', msg);
    }
  } catch {
    showStatus('error', 'Could not send your message — please check your connection and try again, or contact us at justin@huffmanlawpc.com.');
  } finally {
    setLoading(false);
  }
}

if (form) {
  form.addEventListener('submit', handleSubmit);
}
