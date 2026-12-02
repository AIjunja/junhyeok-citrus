const scenes = Array.from(document.querySelectorAll(".scene"));
const choices = Array.from(document.querySelectorAll(".scene-buttons button"));
const screen = document.querySelector(".screen");
const movie = document.querySelector("#film video");
const journalMovie = document.querySelector(".journal-film video");
const play = document.querySelector(".play");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const ease = "cubic-bezier(.18,.8,.19,1)";
let current = 0;
let wipe = null;

function animateType(scene) {
  if (reduced.matches) return;
  scene.querySelectorAll(".hero-copy strong").forEach((line, index) => {
    line.getAnimations().forEach(animation => animation.cancel());
    line.animate([{ transform: "translateY(108%)" }, { transform: "translateY(0)" }],
      { duration: 650, delay: 75 + index * 85, fill: "backwards", easing: ease });
  });
}
function toggleFilm() {
  if (movie.paused) {
    if (movie.ended) movie.currentTime = 0;
    movie.play().catch(() => updatePlay());
  } else movie.pause();
}
function updatePlay() {
  play.textContent = movie.ended ? "다시 재생" : movie.paused ? "재생" : "일시정지";
  play.setAttribute("aria-label", "수확 영상 " + play.textContent);
}
play.addEventListener("click", toggleFilm);
["play", "pause", "ended"].forEach(event => movie.addEventListener(event, updatePlay));

function selectScene(index) {
  if (current === index) return;
  if (wipe) wipe.cancel();
  const previous = scenes[current];
  const next = scenes[index];
  const forward = index > current;
  current = index;
  previous.inert = true;
  previous.setAttribute("aria-hidden", "true");
  previous.style.zIndex = "0";
  next.hidden = false;
  next.inert = false;
  next.removeAttribute("aria-hidden");
  next.style.zIndex = "1";
  choices.forEach((choice, i) => choice.setAttribute("aria-pressed", String(i === index)));
  document.querySelector(".counter b").textContent = String(index + 1).padStart(2, "0");
  if (index === 0) movie.pause();
  else if (!reduced.matches) movie.play().catch(updatePlay);
  if (reduced.matches) {
    previous.hidden = true;
  } else {
    wipe = next.animate([
      { clipPath: forward ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)" },
      { clipPath: "inset(0 0 0 0)" }
    ], { duration: 780, easing: ease });
    wipe.onfinish = () => {
      if (current === index) previous.hidden = true;
    };
  }
  animateType(next);
}
choices.forEach((choice, index) => choice.addEventListener("click", () => selectScene(index)));
let touch = null;
screen.addEventListener("touchstart", event => {
  const point = event.touches[0];
  touch = event.touches.length === 1 ? [point.clientX, point.clientY] : null;
}, { passive: true });
screen.addEventListener("touchcancel", () => { touch = null; });
screen.addEventListener("touchend", event => {
  if (!touch) return;
  const point = event.changedTouches[0];
  const dx = point.clientX - touch[0];
  const dy = point.clientY - touch[1];
  touch = null;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) selectScene(1 - current);
}, { passive: true });
new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) movie.pause(); }).observe(screen);
const panorama = document.querySelector(".journal-panorama video");
const panoramaToggle = document.querySelector(".panorama-toggle");

function followViewport(video) {
  let inView = false;
  let pausedByVisitor = false;
  function syncPlayback() {
    if (!inView || document.hidden || reduced.matches) {
      video.pause();
    } else if (!pausedByVisitor) {
      video.play().catch(() => { /* Native or custom play controls remain available. */ });
    }
  }
  video.addEventListener("pause", () => {
    if (inView && !document.hidden && !reduced.matches && !video.ended) pausedByVisitor = true;
  });
  video.addEventListener("play", () => { pausedByVisitor = false; });
  const observer = new IntersectionObserver(([entry]) => {
    const visible = entry.isIntersecting && entry.intersectionRatio >= 0.05;
    if (inView === visible) return;
    inView = visible;
    syncPlayback();
  }, { threshold:[0, 0.05] });
  observer.observe(video);
  document.addEventListener("visibilitychange", syncPlayback);
  reduced.addEventListener("change", syncPlayback);
}
followViewport(journalMovie);
followViewport(panorama);
function reflectPanoramaState() {
  panoramaToggle.classList.toggle("is-playing", !panorama.paused);
  panoramaToggle.setAttribute("aria-label", panorama.paused ? "풍경 영상 재생" : "풍경 영상 일시정지");
}
panoramaToggle.addEventListener("click", () => {
  if (panorama.paused) panorama.play().catch(reflectPanoramaState);
  else panorama.pause();
});
panorama.addEventListener("play", reflectPanoramaState);
panorama.addEventListener("pause", reflectPanoramaState);
document.addEventListener("visibilitychange", () => { if (document.hidden) movie.pause(); });
reduced.addEventListener("change", () => {
  if (!reduced.matches) return;
  movie.pause();
  if (wipe) wipe.finish();
  scenes.forEach(scene => scene.querySelectorAll("strong").forEach(line => line.getAnimations().forEach(a => a.cancel())));
});
const track = document.querySelector(".rail-track");
const phrase = track.firstElementChild;
for (let i = 0; i < 9; i++) track.append(phrase.cloneNode(true));
if (CSS.supports("animation-timeline: scroll()")) {
  track.classList.add("scroll-track");
}
animateType(scenes[0]);
