// VaultLink library page. ES module — imports the shared libs.
import '../lib/canon.js';
import '../lib/db.js';
import '../lib/pin.js';

const VaultDB = self.VaultDB;
const VaultPin = self.VaultPin;

// ---------- state ----------
let items = [];
let folders = [];
let state = {
  folder: '',        // '' = all
  tag: '',
  search: '',
  sort: 'date',
  listView: false,
  bulk: false,
  selected: new Set(),
  settings: {
    muteDefault: false, rememberVolume: true, volume: null, speed: null,
    loop: false, autoplayOff: false, pipButton: true,
    revealSiteOptIn: true, blurThumbs: false
  }
};

const $ = (id) => document.getElementById(id);

// ---------- lock gate ----------
// Storage calls can hang forever when a profile's extension storage backend
// is corrupted (seen in the wild 2027-01-01). Everything the lock screen
// waits on gets a deadline so the user always sees SOMETHING.
function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(
      () => reject(new Error('storage is not responding — this Chrome profile may have corrupted extension storage')), ms))
  ]);
}

async function checkLock() {
  const rec = await VaultPin.getRecord();
  if (!rec) { showApp(); return; }
  const s = await chrome.storage.session.get('vlUnlocked');
  if (s.vlUnlocked) { showApp(); return; }
  $('lock-screen').hidden = false;
  $('pin-input').focus();
}

async function tryUnlock() {
  const msg = $('lock-msg');
  const pin = $('pin-input').value;
  if (!pin) {
    msg.classList.add('err');
    msg.textContent = 'Type your PIN first.';
    return;
  }
  // Visible from the first instant: if this text never appears, the click
  // never reached this code at all.
  msg.classList.remove('err');
  msg.textContent = 'Checking…';
  try {
    const res = await withTimeout(VaultPin.verify(pin), 8000);
    if (res.ok) {
      // Fire-and-forget: a broken storage backend must not block unlocking.
      try { chrome.storage.session.set({ vlUnlocked: true }).catch(() => {}); } catch (e) { /* ignore */ }
      $('lock-screen').hidden = true;
      showApp();
      return;
    }
    msg.classList.add('err');
    if (res.corrupt) {
      msg.textContent = 'The stored PIN record is unreadable (old test build). Use "Forgot PIN?" below to reset.';
    } else if (res.waitMs > 0) {
      msg.textContent = `Too many tries — wait ${Math.ceil(res.waitMs / 1000)}s.`;
    } else {
      msg.textContent = 'Wrong PIN — try again.';
    }
  } catch (e) {
    // Whatever happens, the user must see it — never fail silently.
    msg.classList.add('err');
    msg.textContent = 'PIN check failed: ' + (e && e.message ? e.message : e) +
      ' — use "Forgot PIN?" below.';
  }
  $('pin-input').value = '';
  const box = document.querySelector('.lock-box');
  box.classList.remove('shake');
  void box.offsetWidth; // restart the animation
  box.classList.add('shake');
}

$('unlock-btn').addEventListener('click', tryUnlock);
$('pin-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') tryUnlock(); });

// Forgot PIN: the only way out without the PIN erases the library too —
// otherwise the lock would protect nothing.
$('forgot-pin').addEventListener('click', () => {
  $('reset-confirm').hidden = !$('reset-confirm').hidden;
});
$('reset-no').addEventListener('click', () => { $('reset-confirm').hidden = true; });
$('reset-yes').addEventListener('click', async () => {
  const msg = $('lock-msg');
  try {
    await withTimeout(chrome.storage.local.remove('vlPin'), 5000);
    try { localStorage.removeItem('vlPinMirror'); } catch (e) { /* ignore */ }
    try { chrome.storage.session.remove('vlUnlocked').catch(() => {}); } catch (e) { /* ignore */ }
    await withTimeout(VaultDB.wipeAll(), 8000).catch(() => {});
    // Read back: if the record is still there, this profile's storage is
    // refusing writes and no in-page fix can help.
    const still = await withTimeout(chrome.storage.local.get('vlPin'), 5000);
    if (still && still.vlPin) {
      msg.classList.add('err');
      msg.textContent = 'Reset failed: this Chrome profile is refusing storage writes. ' +
        'The extension storage backend is corrupted — test in a different Chrome profile.';
      return;
    }
    location.reload();
  } catch (e) {
    msg.classList.add('err');
    msg.textContent = 'Reset failed: ' + (e && e.message ? e.message : e);
  }
});

$('lock-now').addEventListener('click', async () => {
  const rec = await VaultPin.getRecord();
  if (!rec) {
    // No PIN yet: locking is meaningless, so take the user to where they set one.
    syncSettingsUI();
    $('pin-not-set').hidden = false;
    $('pin-set').hidden = true;
    $('settings').hidden = false;
    $('settings-msg').textContent = 'Set a PIN below first — that is what the lock uses.';
    $('new-pin').focus();
    return;
  }
  await chrome.storage.session.remove('vlUnlocked');
  location.reload();
});

// ---------- data ----------
async function loadAll() {
  const st = await chrome.storage.local.get('vlSettings');
  if (st.vlSettings) Object.assign(state.settings, st.vlSettings);
  [items, folders] = await Promise.all([VaultDB.listItems(), VaultDB.listFolders()]);
}

async function showApp() {
  await loadAll();
  $('app').hidden = false;
  renderFolders();
  render();
}

// ---------- rendering ----------
function visibleItems() {
  let list = items.slice();
  if (state.folder) list = list.filter((i) => i.folderId === state.folder);
  if (state.tag) list = list.filter((i) => (i.tags || []).includes(state.tag));
  if (state.search) {
    const q = state.search.toLowerCase();
    list = list.filter((i) =>
      (i.title || '').toLowerCase().includes(q) ||
      (i.note || '').toLowerCase().includes(q) ||
      (i.site || '').toLowerCase().includes(q) ||
      (i.tags || []).some((t) => t.toLowerCase().includes(q)));
  }
  if (state.sort === 'site') list.sort((a, b) => (a.site || '').localeCompare(b.site || '') || b.addedAt - a.addedAt);
  else if (state.sort === 'title') list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  else list.sort((a, b) => b.addedAt - a.addedAt);
  return list;
}

function renderFolders() {
  const nav = $('folder-nav');
  nav.innerHTML = '';
  const all = document.createElement('button');
  all.className = 'nav-item' + (state.folder === '' ? ' active' : '');
  all.textContent = 'All saved';
  all.addEventListener('click', () => { state.folder = ''; renderFolders(); render(); });
  makeDropTarget(all, null);
  nav.appendChild(all);
  for (const f of folders) {
    const b = document.createElement('button');
    b.className = 'nav-item' + (state.folder === f.id ? ' active' : '');
    const count = items.filter((i) => i.folderId === f.id).length;
    b.textContent = `${f.name} (${count})`;
    b.title = 'Click to open · double-click to rename · drop cards here';
    b.addEventListener('click', () => { state.folder = f.id; renderFolders(); render(); });
    b.addEventListener('dblclick', async () => {
      const name = prompt('Rename folder', f.name);
      if (name && name.trim()) { await VaultDB.renameFolder(f.id, name.trim()); folders = await VaultDB.listFolders(); renderFolders(); }
    });
    makeDropTarget(b, f.id);
    nav.appendChild(b);
  }
  // bulk + drawer folder selects
  for (const sel of [$('bulk-folder'), $('d-folder')]) {
    const keep = sel.firstElementChild;
    sel.innerHTML = '';
    sel.appendChild(keep);
    for (const f of folders) {
      const o = document.createElement('option');
      o.value = f.id; o.textContent = f.name;
      sel.appendChild(o);
    }
  }
}

// ---------- drag to folder ----------
const DRAG_TYPE = 'application/x-vaultlink-ids';

function makeDropTarget(el, folderId) {
  el.addEventListener('dragover', (e) => {
    if (!Array.from(e.dataTransfer.types).includes(DRAG_TYPE)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    el.classList.add('drop-target');
  });
  el.addEventListener('dragleave', () => el.classList.remove('drop-target'));
  el.addEventListener('drop', async (e) => {
    e.preventDefault();
    el.classList.remove('drop-target');
    let ids;
    try { ids = JSON.parse(e.dataTransfer.getData(DRAG_TYPE)); } catch (err) { return; }
    if (!Array.isArray(ids) || !ids.length) return;
    for (const id of ids) await VaultDB.updateItem(id, { folderId });
    items = await VaultDB.listItems();
    state.selected.clear();
    $('bulk-count').textContent = '0 selected';
    renderFolders(); render();
  });
}

function renderTags() {
  const bar = $('tag-bar');
  bar.innerHTML = '';
  const tags = new Map();
  for (const i of items) for (const t of i.tags || []) tags.set(t, (tags.get(t) || 0) + 1);
  const sorted = [...tags.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);
  for (const [tag] of sorted) {
    const chip = document.createElement('button');
    chip.className = 'tag-chip' + (state.tag === tag ? ' active' : '');
    chip.textContent = tag;
    chip.addEventListener('click', () => { state.tag = state.tag === tag ? '' : tag; render(); });
    bar.appendChild(chip);
  }
}

function render() {
  renderTags();
  const grid = $('grid');
  grid.className = 'grid' + (state.listView ? ' list' : '');
  document.body.classList.toggle('blurred', !!state.settings.blurThumbs);
  document.body.classList.toggle('bulk-mode', state.bulk);
  grid.innerHTML = '';
  const list = visibleItems();
  $('empty').hidden = list.length > 0;

  for (const item of list) {
    const card = document.createElement('div');
    card.className = 'card';

    const pick = document.createElement('input');
    pick.type = 'checkbox';
    pick.className = 'pick';
    pick.checked = state.selected.has(item.id);
    pick.addEventListener('click', (e) => {
      e.stopPropagation();
      pick.checked ? state.selected.add(item.id) : state.selected.delete(item.id);
      $('bulk-count').textContent = `${state.selected.size} selected`;
    });
    card.appendChild(pick);

    if (item.thumb) {
      const img = document.createElement('img');
      img.className = 'thumb';
      img.src = item.thumb;
      img.alt = '';
      card.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'thumb placeholder';
      ph.textContent = (item.site || '?')[0].toUpperCase();
      card.appendChild(ph);
    }

    const body = document.createElement('div');
    body.className = 'card-body';
    const t = document.createElement('div');
    t.className = 'card-title';
    t.textContent = item.title || item.url;
    const m = document.createElement('div');
    m.className = 'card-meta';
    m.textContent = `${item.site} · ${new Date(item.addedAt).toLocaleDateString()}`;
    body.appendChild(t); body.appendChild(m);
    card.appendChild(body);

    const copy = document.createElement('button');
    copy.className = 'copy-link';
    copy.title = 'Copy link';
    copy.textContent = '🔗';
    copy.addEventListener('click', (e) => {
      e.stopPropagation();
      navigator.clipboard.writeText(item.url).then(() => {
        copy.textContent = '✓';
        setTimeout(() => { copy.textContent = '🔗'; }, 1200);
      }).catch(() => { /* clipboard unavailable */ });
    });
    card.appendChild(copy);

    // Drag a card onto a folder in the left rail. Dragging one of the
    // selected cards takes the whole selection with it.
    card.draggable = true;
    card.addEventListener('dragstart', (e) => {
      const ids = state.selected.has(item.id) && state.selected.size
        ? [...state.selected] : [item.id];
      e.dataTransfer.setData(DRAG_TYPE, JSON.stringify(ids));
      e.dataTransfer.effectAllowed = 'move';
      card.classList.add('dragging');
    });
    card.addEventListener('dragend', () => card.classList.remove('dragging'));

    card.addEventListener('click', () => {
      if (state.bulk) { pick.click(); return; }
      openDrawer(item);
    });
    grid.appendChild(card);
  }
}

// ---------- item drawer ----------
let drawerItem = null;

function openDrawer(item) {
  drawerItem = item;
  $('d-thumb').src = item.thumb || '';
  $('d-thumb').style.display = item.thumb ? '' : 'none';
  $('d-title').textContent = item.title;
  $('d-meta').textContent = `${item.site} · saved ${new Date(item.addedAt).toLocaleString()}`;
  $('d-note').value = item.note || '';
  $('d-tags').value = (item.tags || []).join(', ');
  $('d-folder').value = item.folderId || '';
  $('drawer').hidden = false;
}

$('drawer-close').addEventListener('click', () => { $('drawer').hidden = true; });
$('drawer').addEventListener('click', (e) => { if (e.target === $('drawer')) $('drawer').hidden = true; });

$('d-open').addEventListener('click', () => { if (drawerItem) chrome.tabs.create({ url: drawerItem.url }); });

$('d-save').addEventListener('click', async () => {
  if (!drawerItem) return;
  const tags = $('d-tags').value.split(',').map((t) => t.trim()).filter(Boolean);
  await VaultDB.updateItem(drawerItem.id, {
    note: $('d-note').value.trim(),
    tags,
    folderId: $('d-folder').value || null
  });
  items = await VaultDB.listItems();
  $('drawer').hidden = true;
  renderFolders(); render();
});

$('d-delete').addEventListener('click', async () => {
  if (!drawerItem) return;
  if (!confirm('Delete this saved link?')) return;
  await VaultDB.deleteItems([drawerItem.id]);
  items = await VaultDB.listItems();
  $('drawer').hidden = true;
  renderFolders(); render();
});

// ---------- topbar ----------
$('search').addEventListener('input', (e) => { state.search = e.target.value.trim(); render(); });
$('sort').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
$('view-toggle').addEventListener('click', () => { state.listView = !state.listView; render(); });

$('bulk-toggle').addEventListener('click', () => {
  state.bulk = true;
  state.selected.clear();
  $('bulk-bar').hidden = false;
  $('bulk-count').textContent = '0 selected';
  render();
});
$('bulk-cancel').addEventListener('click', () => {
  state.bulk = false; state.selected.clear(); $('bulk-bar').hidden = true; render();
});
$('bulk-delete').addEventListener('click', async () => {
  if (!state.selected.size) return;
  if (!confirm(`Delete ${state.selected.size} saved link(s)?`)) return;
  await VaultDB.deleteItems([...state.selected]);
  items = await VaultDB.listItems();
  state.selected.clear();
  $('bulk-count').textContent = '0 selected';
  renderFolders(); render();
});
$('bulk-folder').addEventListener('change', async (e) => {
  const folderId = e.target.value || null;
  if (!state.selected.size) return;
  for (const id of state.selected) await VaultDB.updateItem(id, { folderId });
  items = await VaultDB.listItems();
  e.target.value = '';
  renderFolders(); render();
});

$('add-folder').addEventListener('click', async () => {
  const name = prompt('Folder name');
  if (!name || !name.trim()) return;
  await VaultDB.addFolder(name.trim());
  folders = await VaultDB.listFolders();
  renderFolders();
});

// Keyboard: "/" focuses search, Escape closes drawers.
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== $('search') &&
      document.activeElement.tagName !== 'INPUT' &&
      document.activeElement.tagName !== 'TEXTAREA') {
    e.preventDefault(); $('search').focus();
  }
  if (e.key === 'Escape') { $('drawer').hidden = true; $('settings').hidden = true; }
});

// ---------- settings ----------
function syncSettingsUI() {
  $('s-autoplay').checked = !!state.settings.autoplayOff;
  $('s-mute').checked = !!state.settings.muteDefault;
  $('s-volume').checked = !!state.settings.rememberVolume;
  $('s-loop').checked = !!state.settings.loop;
  $('s-pip').checked = !!state.settings.pipButton;
  $('s-blur').checked = !!state.settings.blurThumbs;
  $('s-reveal-optin').checked = !!state.settings.revealSiteOptIn;
}

async function saveSettings() {
  state.settings.autoplayOff = $('s-autoplay').checked;
  state.settings.muteDefault = $('s-mute').checked;
  state.settings.rememberVolume = $('s-volume').checked;
  state.settings.loop = $('s-loop').checked;
  state.settings.pipButton = $('s-pip').checked;
  state.settings.blurThumbs = $('s-blur').checked;
  state.settings.revealSiteOptIn = $('s-reveal-optin').checked;
  await chrome.storage.local.set({ vlSettings: state.settings });
  render();
}

$('open-settings').addEventListener('click', async () => {
  syncSettingsUI();
  const rec = await VaultPin.getRecord();
  $('pin-not-set').hidden = !!rec;
  $('pin-set').hidden = !rec;
  $('settings').hidden = false;
});
$('settings-close').addEventListener('click', () => { $('settings').hidden = true; });
$('settings').addEventListener('click', (e) => { if (e.target === $('settings')) $('settings').hidden = true; });

for (const id of ['s-autoplay', 's-mute', 's-volume', 's-loop', 's-pip', 's-blur', 's-reveal-optin']) {
  $(id).addEventListener('change', saveSettings);
}

$('set-pin').addEventListener('click', async () => {
  const pin = $('new-pin').value;
  if (!pin || pin.length < 4) {
    $('settings-msg').textContent = 'PIN needs at least 4 characters.';
    return;
  }
  await VaultPin.setPin(pin);
  await chrome.storage.session.set({ vlUnlocked: true });
  $('new-pin').value = '';
  $('pin-not-set').hidden = true;
  $('pin-set').hidden = false;
  $('settings-msg').textContent = 'PIN set. The library now locks on open. Remember it — losing the PIN means resetting, and a reset erases everything saved.';
});

$('remove-pin').addEventListener('click', async () => {
  const pin = $('old-pin').value;
  const res = await VaultPin.verify(pin);
  if (!res.ok) {
    $('settings-msg').textContent = res.waitMs > 0
      ? `Too many tries — wait ${Math.ceil(res.waitMs / 1000)}s.` : 'Wrong PIN.';
    return;
  }
  await VaultPin.clearPin();
  $('old-pin').value = '';
  $('pin-not-set').hidden = false;
  $('pin-set').hidden = true;
  $('settings-msg').textContent = 'PIN removed.';
});

// ---------- boot ----------
try {
  const v = 'v' + chrome.runtime.getManifest().version;
  $('lock-version').textContent = v;
  $('app-version').textContent = v;
} catch (e) { /* cosmetic only */ }
checkLock();
