const launchParams = new URLSearchParams(location.search);
const isHome = location.pathname === '/' && !['view', 'share_draft', 'share_error'].some(key => launchParams.has(key));
document.querySelector('#public-landing').hidden = !isHome;
if (isHome) {
  document.title = 'SaveSense — Your personal library';
  for (const card of document.querySelectorAll('.save-stream .scrap')) {
    const flight = card.cloneNode(true);
    flight.classList.add('flight');
    card.before(flight);
  }
}
document.body.classList.toggle('sign-in-page', !isHome);
document.querySelector('.sign-in-card').hidden = isHome;
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function applyTheme() {
  let preference;
  try {
    preference = localStorage.getItem('savesense.theme');
  } catch {
    // The sign-in form also works when browser storage is disabled.
  }
  const root = document.documentElement;
  root.dataset.theme = preference === 'light' || preference === 'dark' ? preference : systemDark.matches ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content =
    getComputedStyle(root).getPropertyValue('--theme-bar').trim();
}

systemDark.addEventListener('change', applyTheme);
applyTheme();

const form = document.querySelector('#auth-form');
const submit = document.querySelector('#auth-submit');
const mode = document.querySelector('#auth-mode');
const title = document.querySelector('#auth-title');
const errorBox = document.querySelector('#auth-error');
let registering = false;

mode.addEventListener('click', () => {
  registering = !registering;
  title.textContent = registering ? 'Create an account' : 'Sign in';
  submit.textContent = title.textContent;
  mode.textContent = registering ? 'Back to sign in' : 'Create a beta account';
  form.elements.password.autocomplete = registering ? 'new-password' : 'current-password';
  form.elements.password.value = '';
  errorBox.textContent = '';
  form.elements.username.focus();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  submit.disabled = mode.disabled = true;
  submit.setAttribute('aria-busy', 'true');
  errorBox.textContent = '';
  try {
    const response = await fetch('/api/account/' + (registering ? 'register' : 'login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'SaveSense could not sign you in.');
    window.location.replace('/?view=library');
  } catch (error) {
    errorBox.textContent = error.message;
    submit.disabled = mode.disabled = false;
    submit.removeAttribute('aria-busy');
  }
});
