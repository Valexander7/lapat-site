const video = document.querySelector('video');
const options = document.querySelectorAll('.formats button');
const chapters = [...document.querySelectorAll('button[data-time]')];
const notice = document.createElement('p');
notice.className = 'notice';
notice.setAttribute('role', 'status');
notice.hidden = true;
video.parentElement.append(notice);

function showError() {
  const link = document.createElement('a');
  link.href = video.src;
  link.textContent = 'Open the video directly';
  notice.replaceChildren('Playback unavailable. ', link);
  notice.hidden = false;
}
function play() {
  video.play().catch(error => {
    // Switching formats or pausing while a file loads can cancel play().
    if (error.name !== 'AbortError') showError();
  });
}
function highlight(time) {
  const active = chapters.filter(button => Number(button.dataset.time) <= time + 0.001).pop();
  for (const button of chapters) {
    if (button === active) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
}
function choose(option) {
  const { shape, file, poster } = option.dataset;
  if (shape === video.dataset.shape) return;
  const offset = video.ended ? 0 : video.currentTime;
  const resume = !video.paused && !video.ended;
  video.pause();
  notice.hidden = true;
  video.dataset.shape = shape;
  video.poster = poster;
  video.preload = offset ? 'metadata' : 'none';
  video.src = file;
  for (const button of options) button.setAttribute('aria-pressed', String(option === button));
  if (offset) video.currentTime = offset;
  if (resume) play();
}
video.addEventListener('error', showError);
video.addEventListener('playing', () => {
  notice.hidden = true;
});
for (const button of options) button.addEventListener('click', () => choose(button));
for (const button of chapters)
  button.addEventListener('click', () => {
    const at = Number(button.dataset.time);
    video.currentTime = at;
    highlight(at);
    const bounds = video.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > innerHeight) video.scrollIntoView({ block: 'center' });
    play();
  });
for (const event of ['timeupdate', 'seeked', 'loadedmetadata']) {
  if (chapters.length) video.addEventListener(event, () => highlight(video.currentTime));
}
if (
  video.hasAttribute('data-mobile') &&
  matchMedia('(max-width: 600px) and (orientation: portrait)').matches
) {
  choose(document.querySelector('.formats [data-shape="vertical"]'));
}
video.removeAttribute('data-mobile');
