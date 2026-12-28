"use strict";
/* 직접 눌러 보는 세 곳. 금액은 모두 화면 속 가상 회사의 것이다 */

/* 손익분석과 같은 계산. tests/test_site.mjs 가 프로그램이 낸 값과 맞춰 본다 */
const BOOK = { sales: 2761548300, variable: 1773306370, fixed: 653555147 };
const LOW = 1.2e9, HIGH = 3.7e9, FROM = -50, TO = 30;      // 그래프의 세로 범위(원)와 가로 범위(%)

function outlook(change, moved = 0) {                       // moved: 고정비에서 변동비로 옮긴 금액
  const sales = BOOK.sales * (1 + change / 100), rate = (BOOK.variable + moved) / BOOK.sales, fixed = BOOK.fixed - moved;
  const cost = sales * rate + fixed, even = fixed / (1 - rate);
  return { sales, cost, profit: sales - cost, even, safe: (sales - even) / sales * 100 };
}

function won(amount) {
  const all = Math.round(Math.abs(amount) / 1e4), [big, small] = [Math.floor(all / 1e4), all % 1e4];
  return [big && `${big.toLocaleString("ko")}억`, (small || !big) && `${small.toLocaleString("ko")}만원`].filter(Boolean).join(" ") + (small || !big ? "" : "원");
}
/* 여기까지 화면 없이 돈다 */

/* 마감일: 누른 날의 업무를 아래에 펼친다 */
{
  const days = [...document.querySelectorAll(".plot button")], [title, list] = document.querySelector(".tasks").children;
  days.forEach((day) => day.addEventListener("click", () => {
    days.forEach((other) => { other.ariaPressed = String(other === day); });
    const names = day.dataset.tasks.split("|");
    title.textContent = `1월 ${day.lastElementChild.textContent}일 마감 ${names.length}개`;
    list.replaceChildren(...names.map((name) => Object.assign(document.createElement("li"), { textContent: name })));
  }));
}

/* 매출 변동: 손익분기점 도표 위에서 매출을 움직인다 */
{
  const plan = document.querySelector(".plan"), slide = plan.querySelector("input[type=range]"), part = (name) => plan.querySelector(name);
  const x = (sales) => ((sales / BOOK.sales - 1) * 100 - FROM) / (TO - FROM) * 100, y = (amount) => (HIGH - amount) / (HIGH - LOW) * 100;
  const line = (name, ...spots) => part(name).setAttribute("d", `M${spots.map((spot) => spot.join(" ")).join("L")}`);

  const draw = () => {
    const change = slide.valueAsNumber, moved = [...plan.querySelectorAll(".mixed input:checked")].reduce((sum, pick) => sum + Number(pick.value), 0);
    const [now, first, last] = [change, FROM, TO].map((at) => outlook(at, moved)), cross = [x(now.even), y(now.even)], here = x(now.sales);
    line(".sales", [0, y(first.sales)], [100, y(last.sales)]);
    line(".cost", [0, y(first.cost)], [100, y(last.cost)]);
    line(".loss", [0, y(first.sales)], cross, [0, y(first.cost)]);
    line(".gain", cross, [100, y(last.sales)], [100, y(last.cost)]);
    line(".now", [here, 100], [here, y(Math.max(now.sales, now.cost))]);
    line(".gap", [here, y(now.sales)], [here, y(now.cost)]);
    part(".sales-name").style.top = `${y(last.sales)}%`;
    part(".cost-name").style.top = `${y(last.cost)}%`;
    Object.assign(part(".even").style, { left: `${cross[0]}%`, top: `${cross[1]}%` });
    part(".even b").textContent = won(now.even);

    const loss = now.profit < 0;
    plan.classList.toggle("red", loss);
    part(".change").textContent = change ? `매출이 ${Math.abs(change)}% ${change > 0 ? "늘면" : "줄면"}` : "매출이 그대로일 때";
    part(".which").textContent = loss ? "영업손실" : "영업이익";
    part(".profit").textContent = won(now.profit);
    part(".v-sales").textContent = won(now.sales);
    part(".v-cost").textContent = won(now.cost);
    part(".v-rate").textContent = `${(now.profit / now.sales * 100).toFixed(1)}%`;
    part(".v-safe").textContent = `${now.safe.toFixed(1)}%`;
    slide.setAttribute("aria-valuetext", `${part(".change").textContent} ${part(".which").textContent} ${won(now.profit)}`);
  };
  plan.addEventListener("input", draw);
  draw();
}

/* 다섯 문제: 한 문제씩 보여 주고, 고르면 답과 문단을 편다 */
{
  const quiz = document.querySelector(".quiz"), cards = [...quiz.querySelectorAll("li")], count = quiz.querySelector(".turn"), next = quiz.querySelector(":scope > .pill");
  let at = 0, right = 0;

  const show = (to) => {
    at = to;
    cards.forEach((card, i) => card.classList.toggle("on", i === at));
    count.textContent = `${cards.length}문제 중 ${at + 1}번`;
    next.hidden = true;
  };
  cards.forEach((card) => card.querySelectorAll(".pick button").forEach((pick) => pick.addEventListener("click", () => {
    if (card.classList.contains("told")) return;
    const hit = pick.value === card.dataset.right;
    right += hit;
    card.classList.add("told");
    pick.classList.add("picked");
    card.querySelector(".verdict").textContent = hit ? "맞습니다." : `답은 '${card.dataset.right === "1" ? "네" : "아니요"}'입니다.`;
    const last = at === cards.length - 1;
    if (last) count.textContent = `${cards.length}문제 중 ${right}문제를 맞혔습니다.`;
    next.textContent = last ? "다시 풀기" : "다음 문제";
    next.hidden = false;
  })));
  next.addEventListener("click", () => {
    const again = at === cards.length - 1;
    if (again) {
      right = 0;
      cards.forEach((card) => { card.classList.remove("told"); card.querySelector(".verdict").textContent = ""; card.querySelector(".picked").classList.remove("picked"); });
    }
    show(again ? 0 : at + 1);
    cards[at].querySelector("h3").focus({ preventScroll: true });
  });
  quiz.classList.add("live");
  show(0);
}
