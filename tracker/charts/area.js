// AREA CHART: what you finished on each day. The long range shows weeks instead, because
// 84 single days would be too jagged to read.
// Exercises are stacked on lessons, so the top edge is the total of the day.

let range = 30; // days, changed with the buttons above the chart

// Adds up groups of `size` days. Each group carries the date of its first day.
function groupDays(days, size) {
  const groups = [];
  for (let i = 0; i < days.length; i += size) {
    const part = days.slice(i, i + size);
    const sum = (kind) => part.reduce((total, day) => total + day[kind], 0); // lesson 08
    groups.push({ date: part[0].date, lesson: sum("lesson"), exercise: sum("exercise") });
  }
  return groups;
}

// A smooth line through the points that never swings above or below them (a monotone
// cubic). A simple curve would dip under zero between two days.
function smoothPath(points) {
  const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const tangents = points.map((_, i) => {
    const before = slopes[i - 1] ?? slopes[i];
    const after = slopes[i] ?? slopes[i - 1];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after); // flat at every peak
  });
  return points
    .map(([x, y], i) => {
      if (i === 0) return `M${x},${y}`;
      const [previousX, previousY] = points[i - 1];
      const third = (x - previousX) / 3;
      return `C${previousX + third},${previousY + tangents[i - 1] * third} ${x - third},${y - tangents[i] * third} ${x},${y}`;
    })
    .join("");
}

function drawArea() {
  const isWeekly = range > 31;
  const days = groupDays(activity(range), isWeekly ? 7 : 1); // one entry for each point
  const period = isWeekly ? `${range / 7} weeks` : `${range} days`;
  const width = widthOf("area-chart");
  const height = 240;
  const box = { left: 28, right: 12, top: 12, bottom: 26 };
  const max = niceMax(Math.max(...days.map((day) => day.lesson + day.exercise)));

  const x = (index) => box.left + (index / (days.length - 1)) * (width - box.left - box.right);
  const y = (value) => height - box.bottom - (value / max) * (height - box.top - box.bottom);

  const lessons = days.map((day, i) => [x(i), y(day.lesson)]);
  const totals = days.map((day, i) => [x(i), y(day.lesson + day.exercise)]);
  const baseline = days.map((_, i) => [x(i), y(0)]);

  // Between an upper and a lower line: go along the top, and come back along the bottom.
  const between = (upper, lower) => `${smoothPath(upper)}L${smoothPath([...lower].reverse()).slice(1)}Z`;

  const gradient = (id, color) =>
    svg("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 },
      svg("stop", { offset: "5%", "stop-color": color, "stop-opacity": 0.35 }),
      svg("stop", { offset: "95%", "stop-color": color, "stop-opacity": 0.05 }));

  const grid = [0, 1, 2, 3, 4].map((step) => {
    const value = (max / 4) * step;
    return svg("g", {},
      svg("line", { x1: box.left, x2: width - box.right, y1: y(value), y2: y(value), class: "grid" }),
      label(box.left - 8, y(value) + 4, value, { "text-anchor": "end" }));
  });

  // As many dates as fit, counted back from today, so that today is always named.
  const every = Math.ceil(days.length / Math.max(2, Math.floor(width / 90)));
  const format = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
  const dates = days.flatMap((day, i) => {
    const fromEnd = days.length - 1 - i;
    if (fromEnd % every !== 0 || x(i) < box.left + 14) return [];
    return [label(x(i), height - 6, fromEnd === 0 ? (isWeekly ? "This week" : "Today") : format.format(day.date), { "text-anchor": fromEnd === 0 ? "end" : "middle" })];
  });

  const cursor = svg("line", { y1: box.top, y2: height - box.bottom, class: "cursor", visibility: "hidden" });
  const dots = [svg("circle", { r: 4, class: "dot lesson", visibility: "hidden" }), svg("circle", { r: 4, class: "dot exercise", visibility: "hidden" })];

  const finished = days.reduce((sum, day) => sum + day.lesson + day.exercise, 0);
  const chart = mount("area-chart", width, height, `${finished} parts finished in the last ${period}`,
    svg("defs", {}, gradient("fill-lesson", "var(--chart-1)"), gradient("fill-exercise", "var(--chart-2)")),
    ...grid,
    svg("path", { d: between(lessons, baseline), fill: "url(#fill-lesson)" }),
    svg("path", { d: between(totals, lessons), fill: "url(#fill-exercise)" }),
    svg("path", { d: smoothPath(lessons), class: "line lesson" }),
    svg("path", { d: smoothPath(totals), class: "line exercise" }),
    ...dates, cursor, ...dots);

  // ── Crosshair and tooltip ───────────────────────────────────
  let active = days.length - 1;
  const select = (index, clientY) => {
    active = Math.min(days.length - 1, Math.max(0, index));
    const day = days[active];
    cursor.setAttribute("x1", x(active));
    cursor.setAttribute("x2", x(active));
    [lessons[active], totals[active]].forEach(([dotX, dotY], i) => {
      dots[i].setAttribute("cx", dotX);
      dots[i].setAttribute("cy", dotY);
    });
    for (const node of [cursor, ...dots]) node.setAttribute("visibility", "visible");

    const bounds = chart.getBoundingClientRect();
    const title = isWeekly ? `Week from ${format.format(day.date)}` : new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(day.date);
    tooltip.show(bounds.left + x(active), clientY ?? bounds.top + height / 2, title, [
      { name: "Lessons", value: day.lesson, color: "var(--chart-1)" },
      { name: "Exercises", value: day.exercise, color: "var(--chart-2)" },
    ]);
  };
  const clear = () => {
    tooltip.hide();
    for (const node of [cursor, ...dots]) node.setAttribute("visibility", "hidden");
  };

  chart.setAttribute("tabindex", "0"); // reachable with the Tab key
  chart.addEventListener("pointermove", (event) => {
    const position = event.clientX - chart.getBoundingClientRect().left - box.left;
    select(Math.round((position / (width - box.left - box.right)) * (days.length - 1)), event.clientY);
  });
  chart.addEventListener("pointerleave", clear);
  chart.addEventListener("focus", () => { if (chart.matches(":focus-visible")) select(active); });
  chart.addEventListener("blur", clear);
  chart.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault(); // do not scroll the page
    select(active + step);
  });

  // ── The sentence above the chart ────────────────────────────
  const before = activity(range, addDays(new Date(), -range)).reduce((sum, day) => sum + day.lesson + day.exercise, 0);
  const difference = finished - before;
  let text = `${finished} finished in ${period}`;
  if (finished === 0) text = "Tick a lesson to start";
  else if (before > 0 && difference === 0) text += `, same as the ${period} before`;
  else if (before > 0) text += `, ${Math.abs(difference)} ${difference > 0 ? "more" : "fewer"} than the ${period} before`;
  document.getElementById("area-insight").textContent = text;
}
