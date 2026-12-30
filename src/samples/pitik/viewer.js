const $ = selector => document.querySelector(selector);
const canvas = $('canvas'),
  img = $('.fallback'),
  dialog = $('dialog'),
  movie = $('video');
const swatches = [...document.querySelectorAll('.swatches button')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const palette = [
  ['#f3f1e7', '#302d65', '#ffad00', '#eeedf7', '#23206b', '#4e4b70'],
  ['#cfebe0', '#104542', '#71edcd', '#e0f1eb', '#113f41', '#3a605a'],
  ['#ffe1da', '#6d173b', '#ff6460', '#f9e7e8', '#621335', '#76425b']
];
let finish = 0,
  expanded = false,
  angle = -0.28,
  elevation = 1,
  amount = 0;
let render, animation, drag, gl, loading = false;

function draw() {
  if (render) render(angle, elevation, amount, palette[finish]);
}
function update() {
  const [, , , paper, ink, muted] = palette[finish];
  const name = swatches[finish].getAttribute('aria-label');
  for (const [key, value] of Object.entries({ paper, ink, muted, rule: ink + '33' })) {
    document.documentElement.style.setProperty('--' + key, value);
  }
  $('meta[name=theme-color]').content = paper;
  $('#tone').textContent = name;
  swatches.forEach((button, i) => button.setAttribute('aria-pressed', String(i === finish)));
  $('#split span').textContent = expanded ? 'Put together' : 'See inside';
  $('#split').setAttribute('aria-pressed', String(expanded));
  $('#desc').textContent =
    name +
    ' finish. ' +
    (expanded
      ? 'The three keys and volume dial lift off to reveal individual switches and a metal spindle.'
      : 'A compact media controller with previous, play, next and a volume dial.');
  if (render) draw();
  else {
    const src = name.toLowerCase() + (expanded ? '51.webp' : '181.webp');
    if (img.getAttribute('src') !== src) img.src = src;
    img.alt = $('#desc').textContent;
  }
}
function expand(value, home = false) {
  cancelAnimationFrame(animation);
  expanded = value;
  update();
  if (!render) {
    if (home) { angle = -.28; elevation = 1; }
    amount = Number(expanded);
    return;
  }
  const start = performance.now(),
    from = amount,
    to = Number(expanded);
  const tilt = elevation,
    spin = angle;
  const arc = Math.atan2(Math.sin(-0.28 - angle), Math.cos(-0.28 - angle));
  function step(time) {
    const u = reduce.matches ? 1 : Math.max(0, Math.min(1, (time - start) / 520));
    const ease = u * u * (3 - 2 * u);
    amount = from + (to - from) * ease;
    if (home) {
      angle = spin + arc * ease;
      elevation = tilt + (1 - tilt) * ease;
    }
    draw();
    if (u < 1) animation = requestAnimationFrame(step);
  }
  step(start);
}
function rotate(dx, dy) {
  if (gl && !render && !loading) {
    loading = true;
    $('#model-status').textContent = 'Loading 3D…';
    loadModel().catch(unavailable);
  }
  angle = (angle + dx) % (2 * Math.PI);
  elevation = Math.max(0.59, Math.min(1.49, elevation + dy));
  draw();
}
canvas.onpointerdown = event => {
  if (!gl || !event.isPrimary || event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  drag = [event.clientX, event.clientY];
};
canvas.onpointermove = event => {
  if (!drag || !canvas.hasPointerCapture(event.pointerId)) return;
  rotate((drag[0] - event.clientX) * 0.011, (event.clientY - drag[1]) * 0.006);
  drag = [event.clientX, event.clientY];
};
canvas.onlostpointercapture = () => {
  drag = null;
};
canvas.onkeydown = event => {
  const delta = { ArrowLeft: [0.22, 0], ArrowRight: [-0.22, 0], ArrowUp: [0, 0.14], ArrowDown: [0, -0.14] };
  if (event.key === 'Home') {
    expand(false, true);
    event.preventDefault();
  }
  if (Object.hasOwn(delta, event.key)) {
    rotate(...delta[event.key]);
    event.preventDefault();
  }
};
swatches.forEach((button, i) => {
  button.onclick = () => {
    finish = i;
    update();
  };
});
$('#rot').onclick = () => rotate(-Math.PI / 6, 0);
$('#reset').onclick = () => expand(false, true);
$('#split').onclick = () => expand(!expanded);
$('.tour').onclick = () => {
  dialog.showModal();
  movie.currentTime = 0;
  movie.play().catch(() => movie.focus());
};
dialog.onclose = () => {
  movie.pause();
  $('.tour').focus({ preventScroll: true });
};
dialog.onclick = event => {
  if (event.target === dialog) dialog.close();
};
update();

// Keep the six rendered stills usable without waiting for the model or any GPU support.
function unavailable() {
  render = gl = null;
  canvas.hidden = $('#rot').hidden = $('#reset').hidden = true;
  img.hidden = false;
  $('.viewer').classList.remove('ready');
  $('#model-status').textContent = '3D rotation is unavailable. You can still try each finish and see inside.';
  update();
}
async function loadModel() {
  const [{ makeModel }, mesh] = await Promise.all([
    import('./model-2.js'),
    fetch('./mesh-2.json').then(response => response.json())
  ]);
  if (!gl || gl.isContextLost()) return;
  render = makeModel(canvas, gl, mesh);
  draw();
  img.hidden = true;
  $('#model-status').textContent = '';
  new ResizeObserver(draw).observe($('.stage'));
}
try {
  gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (gl) {
    canvas.hidden = $('#rot').hidden = $('#reset').hidden = false;
    canvas.addEventListener('webglcontextlost', unavailable);
    $('.viewer').classList.add('ready');
  }
} catch {
  unavailable();
}
