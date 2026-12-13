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
  errorBox.textContent = '';
  try {
    const response = await fetch('/api/account/' + (registering ? 'register' : 'login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'SaveSense could not sign you in.');
    window.location.replace('/');
  } catch (error) {
    errorBox.textContent = error.message;
    submit.disabled = mode.disabled = false;
  }
});
