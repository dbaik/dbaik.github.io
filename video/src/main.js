import './motion.js';

const dialog = document.getElementById('case-drawer');
const films = [...document.querySelectorAll('video')];
document.addEventListener('play', event => {
  if (films.includes(event.target)) {
    films.filter(video => video !== event.target).forEach(video => video.pause());
  }
}, true);

const reel = document.getElementById('hero-video');
const reelPlay = document.getElementById('reel-play');
reelPlay.hidden = false;
reelPlay.addEventListener('click', () => {
  reel.play().then(() => {
    if (document.activeElement === reelPlay) reel.focus();
    reelPlay.hidden = true;
  }).catch(() => { reel.focus(); });
});
reel.addEventListener('playing', () => {
  if (document.activeElement === reelPlay) reel.focus();
  reelPlay.hidden = true;
});
reel.addEventListener('ended', () => { reelPlay.hidden = false; });

const links = [...document.querySelectorAll('[data-case]')];
let lastTrigger;
fetch(new URL('cases.json', document.baseURI)).then(response => {
  if (!response.ok) throw new Error('Project notes not available');
  return response.json();
}).then(items => {
  const cases = new Map(items.map(item => [item.slug, item]));
  links.forEach(link => {
    const item = cases.get(link.dataset.case);
    if (!item) return;
    link.hidden = false;
    link.addEventListener('click', event => {
      event.preventDefault();
      lastTrigger = link;
      document.getElementById('drawer-title').textContent = item.descriptive_title;
      document.getElementById('drawer-type').textContent = item.project_type;
      document.getElementById('drawer-status').textContent = item.status_label;
      const sections = Object.entries(item.sections).map(([label, copy]) => {
        const section = document.createElement('section');
        const title = document.createElement('h3');
        title.textContent = label.replaceAll('_', ' ').replace(/^./, char => char.toUpperCase());
        const description = document.createElement('p');
        description.textContent = copy;
        section.append(title, description);
        return section;
      });
      document.getElementById('drawer-sections').replaceChildren(...sections);
      films.forEach(video => video.pause());
      dialog.showModal();
    });
  });
}).catch(() => {
  links.forEach(link => { link.hidden = true; });
});
dialog.addEventListener('close', () => lastTrigger?.focus());
document.getElementById('drawer-contact').addEventListener('click', () => {
  lastTrigger = null;
  dialog.close();
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

document.getElementById('contact-form').addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const fields = [['Brand or website', 'brand'], ['What do you need?', 'scope'], ['Timeline', 'timeline'], ['Reply to', 'reply']];
  const body = fields.map(([label, key]) => `${label}: ${data.get(key) || ''}`).join('\n');
  const status = document.getElementById('contact-success');
  status.textContent = 'If your email app did not open, use the direct email address on this page.';
  status.hidden = false;
  window.location.href = `mailto:dbashkatoff@gmail.com?subject=${encodeURIComponent('Video project inquiry')}&body=${encodeURIComponent(body)}`;
});
