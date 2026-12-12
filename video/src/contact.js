export function wireContactForm(form) {
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector('#contact-status');
  const label = button.textContent;

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = 'Sending…';
    status.textContent = 'Sending your brief…';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      const result = await response.json();
      if (!response.ok || result?.ok !== true) throw new Error('Submission was not confirmed');
      form.reset();
      status.textContent = 'Thanks, your brief was sent.';
    } catch {
      status.textContent = 'I couldn’t confirm delivery. Your brief is still here. Try again or use the email link.';
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
}
