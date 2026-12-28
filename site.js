"use strict";
const root = document.documentElement;
const nets = document.querySelectorAll(".net");          // 첫 화면과 맨 끝에 하나씩
const shot = document.querySelector(".screen");
const note = document.querySelector(".try");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const STEPS = [0, 650, 1900, 2650];     // 질문, 답, 전표, 원인이 나오는 때 (ms). 답과 전표 사이에 인터넷이 꺼진다
const CUT = 1250;                       // 처음 한 번, 답하는 도중에 인터넷을 끄는 때
const BACK = 700;                       // 맨 끝 스위치가 보이고 나서 인터넷이 다시 켜지는 때
const INVITE = note.textContent;
let timers = [], cut;

function answer() {
  timers.forEach(clearTimeout);
  timers = calm.matches ? [] : STEPS.map((at, step) => setTimeout(() => { shot.dataset.step = step; }, at));
}

function paint(online) {
  root.classList.toggle("online", online);
  nets.forEach((net) => { net.ariaChecked = String(online); });
  note.textContent = navigator.onLine ? INVITE : "지금 정말로 인터넷이 끊겨 있습니다.";
}

/* 불은 누른 스위치 자리에서 화면 끝까지 번진다 */
function light(online, net = nets[0]) {
  if (online === root.classList.contains("online") || !document.startViewTransition || calm.matches) return paint(online);
  const box = net.getBoundingClientRect(), [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  for (const [name, value] of [["--x", x], ["--y", y], ["--far", far]]) root.style.setProperty(name, `${value}px`);
  document.startViewTransition(() => paint(online));
}

/* 맨 끝에 닿으면 처음에 꺼졌던 인터넷이 혼자 다시 켜진다 */
const ending = new IntersectionObserver(([seen]) => {
  clearTimeout(cut);
  if (!seen.isIntersecting || root.classList.contains("online") || !navigator.onLine || calm.matches) return;
  cut = setTimeout(() => { ending.disconnect(); light(true, nets[1]); }, BACK);
}, { threshold: 1, rootMargin: "0px 0px -20%" });

function flip(online, net) {
  clearTimeout(cut);
  net === nets[1] ? ending.disconnect() : ending.observe(nets[1]);        // 맨 끝에서 직접 끈 사람에게 다시 켜 보이지 않는다
  answer();
  light(online, net);
}

paint(root.classList.contains("online"));
if (root.classList.contains("online")) {
  shot.dataset.step = 0;
  document.fonts.ready.then(() => { answer(); cut = setTimeout(() => { light(false); ending.observe(nets[1]); }, CUT); });
}
nets.forEach((net) => net.addEventListener("click", () => flip(!root.classList.contains("online"), net)));
addEventListener("offline", () => flip(false));
addEventListener("online", () => flip(true));

/* 질문이 화면 가운데로 올라오면 그 답으로 바꾼다 */
const asks = [...document.querySelectorAll(".talk li")];
const answers = document.querySelector(".talk .frames");
const line = matchMedia("(max-width: 1000px)").matches ? 82 : 62;   // 작은 화면은 답이 위에 붙어 있어 질문이 아래에서 올라온다
const reading = new IntersectionObserver((seen) => {
  const now = seen.find((entry) => entry.isIntersecting);
  if (!now) return;
  asks.forEach((ask) => ask.classList.toggle("on", ask === now.target));
  answers.dataset.step = asks.indexOf(now.target);
}, { rootMargin: `-${line}% 0px -${100 - line}%` });
asks.forEach((ask) => reading.observe(ask));
answers.dataset.step = 0;
asks[0].classList.add("on");

/* 마지막 장면의 링크 셋은 마우스와 가까울수록 커진다 */
const dock = document.querySelector(".dock");
const REACH = 140;                      // 이만큼 안으로 들어오면 커지기 시작한다 (px)
if (!calm.matches) {
  dock.addEventListener("mousemove", (event) => [...dock.children].forEach((link) => {
    const box = link.getBoundingClientRect();
    link.style.setProperty("--near", Math.max(0, 1 - Math.abs(event.clientX - box.x - box.width / 2) / REACH));
  }));
  dock.addEventListener("mouseleave", () => [...dock.children].forEach((link) => link.style.removeProperty("--near")));
}
