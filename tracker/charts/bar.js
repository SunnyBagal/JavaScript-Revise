// BAR CHART: on which weekdays you study. It shows your habit, over all time.

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function drawBar() {
  const totals = WEEKDAYS.map((name) => ({ name, lesson: 0, exercise: 0 }));
  for (const [key, date] of store.done) {
    // getDay starts with Sunday = 0. Moving it by 6 makes Monday the first one.
    totals[(date.getDay() + 6) % 7][partByKey.get(key).kind]++;
  }
  const count = (day) => day.lesson + day.exercise;

  const width = widthOf("bar-chart");
  const height = 230;
  const bottom = 26;
  const top = 24;
  const max = Math.max(4, ...totals.map(count));
  const slot = width / 7;
  const thickness = Math.min(24, slot * 0.6);

  const bars = totals.map((day, i) => {
    const center = slot * i + slot / 2;
    const size = (count(day) / max) * (height - top - bottom);
    const y = height - bottom - size;
    const left = center - thickness / 2;
    const corner = Math.min(4, size); // rounded at the top, straight at the bottom
    const shape = `M${left},${height - bottom}V${y + corner}Q${left},${y} ${left + corner},${y}H${left + thickness - corner}Q${left + thickness},${y} ${left + thickness},${y + corner}V${height - bottom}Z`;

    const column = svg("g", {},
      // An invisible area over the whole column, so that thin bars are easy to hit
      svg("rect", { x: slot * i, y: 0, width: slot, height, fill: "transparent" }),
      ...(size > 0 ? [svg("path", { d: shape, class: "bar" }), label(center, y - 8, count(day), { "text-anchor": "middle", class: "value" })] : []),
      label(center, height - 6, day.name.slice(0, 3), { "text-anchor": "middle" }));
    return withTooltip(column, day.name, [
      { name: "Lessons", value: day.lesson },
      { name: "Exercises", value: day.exercise },
    ]);
  });

  mount("bar-chart", width, height, totals.map((day) => `${day.name} ${count(day)}`).join(", "),
    svg("line", { x1: 0, x2: width, y1: height - bottom, y2: height - bottom, class: "grid" }), ...bars);

  // ── The sentence above the chart ────────────────────────────
  const best = Math.max(...totals.map(count));
  const top3 = totals.filter((day) => count(day) === best).map((day) => day.name);
  let text = "Shows your strongest weekday";
  if (best > 0 && top3.length === 1) text = `You finish most on ${top3[0]}s`;
  else if (best > 0 && top3.length === 2) text = `You finish most on ${top3[0]}s and ${top3[1]}s`;
  else if (best > 0) text = "Evenly spread over the week";
  document.getElementById("bar-insight").textContent = text;
}
