// Connects everything. One rule: whenever the data changes, draw it all again.

function drawCharts() {
  drawArea();
  drawBar();
  drawRadar();
  drawRadial();
}
function draw() {
  drawNumbers();
  drawNext();
  drawList();
  drawCharts();
}

store.listeners.push(draw); // every tick ends up here
draw();

// The buttons for 7 days, 30 days and 12 weeks
for (const button of document.querySelectorAll("[data-range]")) {
  button.addEventListener("click", () => {
    range = Number(button.dataset.range);
    for (const other of document.querySelectorAll("[data-range]")) other.setAttribute("aria-pressed", other === button);
    drawArea();
  });
}

// The charts fit the width of the window. Wait until resizing pauses (debounce, lesson 15).
let resizeTimer;
addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(drawCharts, 100);
});

// The page was left open over night: "today" is another day now.
let drawnOn = dayKey(new Date());
document.addEventListener("visibilitychange", () => {
  if (document.hidden || drawnOn === dayKey(new Date())) return;
  drawnOn = dayKey(new Date());
  draw();
});
