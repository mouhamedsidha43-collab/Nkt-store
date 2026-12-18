import {getChromeIntentUrl, isChromeBrowser} from './utils/browserGate.ts';

function ensureChromeOnlyGate() {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.add('nkc-chrome-blocked');
  const rootEl = document.getElementById('root');
  if (rootEl) rootEl.style.display = 'none';
  if (document.getElementById('chrome-only-gate')) return;

  const currentUrl = window.location.href;
  const gate = document.createElement('div');
  gate.id = 'chrome-only-gate';
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.setAttribute('aria-labelledby', 'nkc-gate-heading');

  const card = document.createElement('div');
  card.className = 'nkc-gate-card';

  const title = document.createElement('h1');
  title.id = 'nkc-gate-heading';
  title.className = 'nkc-gate-title';
  title.textContent = 'هذا التطبيق يعمل في متصفح كروم فقط';

  const openBtn = document.createElement('a');
  openBtn.className = 'nkc-gate-btn-primary';
  openBtn.href = getChromeIntentUrl(window.location);
  openBtn.textContent = 'افتح في كروم';

  const copyBtn = document.createElement('button');
  copyBtn.className = 'nkc-gate-btn-secondary';
  copyBtn.type = 'button';
  copyBtn.textContent = 'نسخ الرابط';

  const status = document.createElement('p');
  status.className = 'nkc-gate-status';

  copyBtn.addEventListener('click', () => {
    const showDone = () => {
      copyBtn.textContent = 'تم نسخ الرابط ✓';
      status.textContent =
        'تم نسخ الرابط بنجاح — افتح كروم والصقه في شريط العنوان.';
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(currentUrl)
        .then(showDone)
        .catch(() => {
          status.textContent = 'انسخ الرابط ثم افتحه في متصفح كروم.';
        });
    } else {
      status.textContent = 'انسخ الرابط ثم افتحه في متصفح كروم.';
    }
  });

  card.append(title, openBtn, copyBtn, status);
  gate.appendChild(card);
  document.body.appendChild(gate);
}

if (typeof document !== 'undefined') {
  document.documentElement.style.setProperty(
    'color-scheme',
    'only light',
    'important'
  );
  document.documentElement.style.setProperty(
    'forced-color-adjust',
    'none',
    'important'
  );
  if (document.body) {
    document.body.style.setProperty('color-scheme', 'only light', 'important');
    document.body.style.setProperty(
      'forced-color-adjust',
      'none',
      'important'
    );
  }
}

async function bootApp() {
  if (!isChromeBrowser()) {
    ensureChromeOnlyGate();
    return;
  }

  // Load styles, React, and application modules ONLY in Google Chrome
  const [{createRoot}, {default: App}, {ErrorBoundary}] = await Promise.all([
    import('react-dom/client'),
    import('./App.tsx'),
    import('./components/ErrorBoundary.tsx'),
    import('./index.css'),
  ]);

  const rootEl = document.getElementById('root');
  if (!rootEl) return;
  rootEl.style.display = '';
  createRoot(rootEl).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}

void bootApp();
