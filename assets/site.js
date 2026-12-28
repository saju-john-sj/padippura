// Padippura gallery: pick a screen, see it live, copy or download it.
const screens = [
  { id: 'orbit', name: 'Orbit', note: 'A card floating above a planet at night, with twinkling stars.' },
  { id: 'glass', name: 'Glass', note: 'Frosted card over slow colour. Sign in and sign up as tabs.' },
  { id: 'ledger', name: 'Ledger', note: 'Ink on ruled paper. Fields are lines you write on.' },
  { id: 'terminal', name: 'Terminal', note: 'Amber phosphor screen with a short boot message.' },
  { id: 'monsoon', name: 'Monsoon', note: 'Rain on a window at dusk, palms behind it.' },
  { id: 'kasavu', name: 'Kasavu', note: 'Handloom white with a gold border and a Malayalam greeting.' },
  { id: 'poster', name: 'Poster', note: 'Loud and flat. Thick outlines, hard shadows, huge type.' },
  { id: 'night-ride', name: 'Night ride', note: 'A ghat road at dusk with lane lines rushing toward you.' },
  { id: 'passcode', name: 'Passcode', note: 'Six-digit code boxes. Paste works, with a resend timer.' },
  { id: 'steps', name: 'Steps', note: 'Sign-up in three steps with a password strength meter.' }
];

const $ = (s, el = document) => el.querySelector(s);
const list = $('#list');
const frame = $('#frame');
const stage = $('#stage');
const title = $('#screen-name');
const note = $('#screen-note');
const open = $('#open');
const download = $('#download');
const toast = $('#toast');
let current = screens[0];

list.innerHTML = screens.map((s) => `
  <li>
    <button type="button" class="pick" data-id="${s.id}" aria-pressed="false">
      <img src="assets/previews/${s.id}.jpg" alt="" width="160" height="100" loading="lazy">
      <span><b>${s.name}</b><small>${s.note}</small></span>
    </button>
  </li>`).join('');

function select(id, focusStage) {
  current = screens.find((s) => s.id === id) || screens[0];
  const file = `screens/${current.id}.html`;
  frame.src = file;
  frame.title = `${current.name} screen, live preview`;
  title.textContent = current.name;
  note.textContent = current.note;
  open.href = file;
  download.href = file;
  download.setAttribute('download', `${current.id}.html`);
  list.querySelectorAll('.pick').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === current.id)));
  if (location.hash.slice(1) !== current.id) history.replaceState(null, '', `#${current.id}`);
  if (focusStage) stage.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

list.addEventListener('click', (e) => {
  const b = e.target.closest('.pick');
  if (b) select(b.dataset.id, innerWidth < 960);
});

// Desktop and phone width
document.querySelectorAll('[data-width]').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('[data-width]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    stage.dataset.view = b.dataset.width;
  });
});

let toastTimer;
function say(msg) {
  toast.textContent = msg;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}

$('#copy').addEventListener('click', async () => {
  try {
    const res = await fetch(`screens/${current.id}.html`);
    if (!res.ok) throw new Error(res.status);
    await navigator.clipboard.writeText(await res.text());
    say(`Copied ${current.id}.html. Paste it into a new file.`);
  } catch (err) {
    say('Your browser blocked copying. Use Download instead.');
  }
});

addEventListener('hashchange', () => select(location.hash.slice(1)));
select(location.hash.slice(1));
$('#count').textContent = screens.length;
