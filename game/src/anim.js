// Feel: floating damage numbers, suit-coloured particle bursts, turn
// banners, card flight and screen shake. Driven by rules events so the
// animation always matches what the engine actually did.

import { SUITS } from './config.js';
import { sfx } from './audio.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export { wait };

function centerOf(el) {
  const r = el.getBoundingClientRect();
  const stage = el.closest('.stage').getBoundingClientRect();
  const scale = stage.width / 1280;
  return {
    x: (r.left - stage.left + r.width / 2) / scale,
    y: (r.top - stage.top + r.height / 2) / scale,
  };
}

function fxLayer(root) { return root.querySelector('.fx-layer'); }

export function floatText(root, anchorEl, text, cls = '') {
  if (!anchorEl) return;
  const { x, y } = centerOf(anchorEl);
  const el = document.createElement('div');
  el.className = `float-text ${cls}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  fxLayer(root).appendChild(el);
  el.animate([
    { transform: 'translate(-50%,-50%) scale(0.6)', opacity: 0 },
    { transform: 'translate(-50%,-90%) scale(1.25)', opacity: 1, offset: 0.25 },
    { transform: 'translate(-50%,-190%) scale(1)', opacity: 0 },
  ], { duration: 950, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => el.remove();
}

export function burst(root, anchorEl, color, count = 16) {
  if (!anchorEl) return;
  const { x, y } = centerOf(anchorEl);
  const layer = fxLayer(root);
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = 4 + Math.random() * 7;
    p.style.width = p.style.height = `${size}px`;
    p.style.background = color;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    layer.appendChild(p);
    const angle = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * 110;
    p.animate([
      { transform: 'translate(-50%,-50%)', opacity: 1 },
      { transform: `translate(${Math.cos(angle) * dist - size / 2}px, ${Math.sin(angle) * dist - 30 - size / 2}px)`, opacity: 0 },
    ], { duration: 550 + Math.random() * 450, easing: 'cubic-bezier(.1,.8,.3,1)' })
      .onfinish = () => p.remove();
  }
}

export function banner(root, text, cls = '') {
  const layer = root.querySelector('.banner-layer');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = `banner ${cls}`;
  el.innerHTML = text;
  layer.appendChild(el);
  el.animate([
    { transform: 'translate(-50%,-50%) scale(0.7)', opacity: 0 },
    { transform: 'translate(-50%,-50%) scale(1.06)', opacity: 1, offset: 0.22 },
    { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.75 },
    { transform: 'translate(-50%,-64%) scale(1)', opacity: 0 },
  ], { duration: 1250, easing: 'ease-out' }).onfinish = () => el.remove();
}

export function shake(root) {
  const table = root.querySelector('.table');
  if (!table) return;
  table.animate([
    { transform: 'translate(0,0)' }, { transform: 'translate(-7px,3px)' },
    { transform: 'translate(6px,-3px)' }, { transform: 'translate(-4px,-2px)' },
    { transform: 'translate(0,0)' },
  ], { duration: 320, easing: 'ease-out' });
}

// A card clone that flies from hand to board (or deck to hand).
export function flyCard(root, fromRect, toEl, html) {
  if (!fromRect || !toEl) return;
  const stage = root.querySelector('.stage') || root;
  const stageRect = stage.getBoundingClientRect();
  const scale = stageRect.width / 1280;
  const to = toEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'flying-card';
  el.innerHTML = html;
  el.style.left = `${(fromRect.left - stageRect.left) / scale}px`;
  el.style.top = `${(fromRect.top - stageRect.top) / scale}px`;
  el.style.width = `${fromRect.width / scale}px`;
  fxLayer(root).appendChild(el);
  const dx = (to.left - fromRect.left) / scale;
  const dy = (to.top - fromRect.top) / scale;
  const shrink = (to.width / fromRect.width);
  el.animate([
    { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) rotate(-4deg) scale(${(1 + shrink) / 2})`, opacity: 1, offset: 0.55 },
    { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(${shrink})`, opacity: 0.9 },
  ], { duration: 420, easing: 'cubic-bezier(.3,.7,.3,1)' }).onfinish = () => el.remove();
}

function minionEl(root, uid) { return root.querySelector(`[data-uid="${uid}"]`); }
function heroEl(root, side) { return root.querySelector(`.hero-${side}`); }

// Play a batch of rules events with sound and motion. `speed` < 1 makes
// the enemy turn snappier; the autotest passes 0 for instant resolution.
export async function playEvents(root, events, speed = 1) {
  for (const ev of events) {
    switch (ev.type) {
      case 'summon': {
        sfx.summon();
        const el = minionEl(root, ev.uid);
        if (el) {
          el.animate([
            { transform: 'translateY(-46px) scale(1.14)', opacity: 0.4 },
            { transform: 'translateY(0) scale(1)', opacity: 1 },
          ], { duration: 340, easing: 'cubic-bezier(.2,1.4,.4,1)' });
          burst(root, el, '#ffd76a', 10);
        }
        await wait(180 * speed);
        break;
      }
      case 'attack': {
        sfx.attack();
        const el = minionEl(root, ev.uid);
        const targetEl = ev.target.hero ? heroEl(root, ev.target.side) : minionEl(root, ev.target.uid);
        if (el && targetEl) {
          const a = centerOf(el); const b = centerOf(targetEl);
          el.animate([
            { transform: 'translate(0,0)' },
            { transform: `translate(${(b.x - a.x) * 0.42}px, ${(b.y - a.y) * 0.42}px) scale(1.08)`, offset: 0.45 },
            { transform: 'translate(0,0)' },
          ], { duration: 380, easing: 'ease-in-out' });
        }
        await wait(300 * speed);
        break;
      }
      case 'minion_damage': {
        sfx.hit();
        const el = minionEl(root, ev.uid);
        floatText(root, el, `-${ev.amount}`, 'dmg');
        if (el) el.animate([
          { filter: 'brightness(2.2) saturate(0.4)' }, { filter: 'none' },
        ], { duration: 300 });
        await wait(160 * speed);
        break;
      }
      case 'hero_damage': {
        sfx.heroHit();
        const el = heroEl(root, ev.side);
        floatText(root, el, `-${ev.amount}`, 'dmg big');
        burst(root, el, '#ff5a3c', 18);
        shake(root);
        await wait(260 * speed);
        break;
      }
      case 'hero_heal': {
        sfx.heal();
        floatText(root, heroEl(root, ev.side), `+${ev.amount}`, 'heal big');
        await wait(200 * speed);
        break;
      }
      case 'death': {
        sfx.death();
        const el = minionEl(root, ev.uid);
        if (el) burst(root, el, '#cbb8ff', 20);
        await wait(220 * speed);
        break;
      }
      case 'ward': {
        sfx.ward();
        floatText(root, minionEl(root, ev.uid), 'WARD!', 'ward');
        await wait(180 * speed);
        break;
      }
      case 'buff': {
        sfx.buff();
        floatText(root, minionEl(root, ev.uid), `+${ev.attack}/+${ev.health}`, 'buff');
        await wait(140 * speed);
        break;
      }
      case 'resonance': {
        const suit = SUITS[ev.suit];
        sfx.resonance(ev.suit);
        banner(root, `<span style="color:${suit.color}">✦ ${suit.name.toUpperCase()} RESONANCE ✦</span>`, 'resonance');
        burst(root, heroEl(root, ev.side), suit.color, 26);
        await wait(620 * speed);
        break;
      }
      case 'draw': sfx.draw(); await wait(60 * speed); break;
      case 'play': sfx.play(); await wait(120 * speed); break;
      case 'bounce': sfx.draw(); await wait(160 * speed); break;
      case 'stun': floatText(root, minionEl(root, ev.uid), 'STUNNED', 'ward'); await wait(160 * speed); break;
      case 'burn': floatText(root, heroEl(root, ev.side), 'HAND FULL!', 'dmg'); await wait(200 * speed); break;
      default: break;
    }
  }
}

// Ambient drifting embers behind the table.
export function startEmberField(canvas) {
  const ctx2d = canvas.getContext('2d');
  const motes = Array.from({ length: 70 }, () => ({
    x: Math.random() * 1280, y: Math.random() * 720,
    r: 0.8 + Math.random() * 2.4, vy: -0.12 - Math.random() * 0.4,
    vx: (Math.random() - 0.5) * 0.22, hue: [28, 202, 128, 268][Math.floor(Math.random() * 4)],
    phase: Math.random() * Math.PI * 2,
  }));
  let raf = 0;
  function frame(t) {
    ctx2d.clearRect(0, 0, 1280, 720);
    for (const m of motes) {
      m.y += m.vy; m.x += m.vx + Math.sin(t / 900 + m.phase) * 0.14;
      if (m.y < -6) { m.y = 726; m.x = Math.random() * 1280; }
      if (m.x < -6) m.x = 1286; if (m.x > 1286) m.x = -6;
      const twinkle = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t / 500 + m.phase));
      ctx2d.beginPath();
      ctx2d.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx2d.fillStyle = `hsla(${m.hue} 95% 68% / ${twinkle})`;
      ctx2d.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

// Victory confetti of four-suit sparks.
export function confetti(root, count = 90) {
  const layer = fxLayer(root) || root;
  const colors = Object.values(SUITS).map((s) => s.color);
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle confetti';
    const size = 5 + Math.random() * 8;
    p.style.width = `${size}px`;
    p.style.height = `${size * 0.55}px`;
    p.style.background = colors[i % colors.length];
    p.style.left = `${Math.random() * 1280}px`;
    p.style.top = '-16px';
    layer.appendChild(p);
    p.animate([
      { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
      { transform: `translateY(${760 + Math.random() * 80}px) rotate(${540 + Math.random() * 720}deg)`, opacity: 0.85 },
    ], { duration: 2100 + Math.random() * 1600, delay: Math.random() * 700, easing: 'cubic-bezier(.2,.6,.4,1)' })
      .onfinish = () => p.remove();
  }
}
