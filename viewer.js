const viewer = document.getElementById('image-title').closest('dialog');
const image = viewer.querySelector('img');
document.querySelectorAll('.zoom').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !viewer.showModal) return;
    event.preventDefault();
    document.getElementById('image-title').textContent = link.dataset.title;
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    viewer.showModal();
  });
});
const illustration = document.getElementById('video-illustration');
document.querySelectorAll('.video-poster').forEach(button => {
  button.addEventListener('click', () => {
    const task = document.querySelector('.video-tasks input:checked').value;
    const card = button.closest('article');
    const platform = card.querySelector('h3 span').textContent;
    illustration.classList.toggle('video-real', card.classList.contains('video-real'));
    document.getElementById('illustration-title').textContent =
      task.toUpperCase() + ' · ' + platform + ' · Illustration';
    illustration.querySelector('.caption').textContent =
      document.querySelector('[data-query="' + task + '"]').textContent;
    illustration.showModal();
  });
});

[viewer, illustration].forEach(dialog => {
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
});

// Keep all three comparisons readable without JavaScript and in print.
const taskList = document.querySelector('.tasks');
const tasks = Array.from(taskList.querySelectorAll('.task'));
const panels = tasks.map(link => document.querySelector(link.hash));

function selectTask(index) {
  tasks.forEach((link, i) => {
    link.setAttribute('aria-selected', String(index === i));
    link.tabIndex = index === i ? 0 : -1;
    panels[i].hidden = index !== i;
  });
}

function openTask(index) {
  selectTask(index);
  history.replaceState(null, '', tasks[index].hash);
}

taskList.setAttribute('role', 'tablist');
tasks.forEach((link, i) => {
  link.setAttribute('role', 'tab');
  panels[i].setAttribute('role', 'tabpanel');
  panels[i].tabIndex = 0;
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openTask(i);
  });
  link.addEventListener('keydown', event => {
    const keys = {
      ArrowLeft: (i + tasks.length - 1) % tasks.length,
      ArrowRight: (i + 1) % tasks.length,
      Home: 0,
      End: tasks.length - 1,
      ' ': i
    };
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    const next = keys[event.key];
    openTask(next);
    tasks[next].focus();
  });
});
function readTaskLink() {
  const index = tasks.findIndex(link => link.hash === location.hash);
  if (index !== -1) {
    selectTask(index);
    requestAnimationFrame(() => {
      document.getElementById('results').scrollIntoView({ behavior: 'instant' });
    });
  }
}
selectTask(0);
readTaskLink();
window.addEventListener('load', readTaskLink, { once: true });
window.addEventListener('hashchange', readTaskLink);
