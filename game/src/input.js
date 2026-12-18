// Input: mouse clicks (delegated by data-action) and keyboard shortcuts,
// translated into plain intents for main.js to act on.

export function attachInput(root, handler) {
  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el || el.disabled) {
      handler({ action: 'table-click' });
      return;
    }
    handler({
      action: el.dataset.action,
      index: el.dataset.index !== undefined ? Number(el.dataset.index) : null,
      uid: el.dataset.uid !== undefined ? Number(el.dataset.uid) : null,
      side: el.dataset.side || null,
      id: el.dataset.id || null,
      el,
    });
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '7') handler({ action: 'hand-card', index: Number(key) - 1, viaKey: true });
    else if (key === 'e' || key === 'enter' || key === ' ') { event.preventDefault(); handler({ action: 'end-turn' }); }
    else if (key === 'escape') handler({ action: 'cancel' });
    else if (key === 'h') handler({ action: 'help' });
    else if (key === 'm') handler({ action: 'mute' });
  });
}
