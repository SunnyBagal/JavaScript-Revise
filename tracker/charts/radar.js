// RADAR CHART: how much of each topic you know. A dent is a gap to work on.

function drawRadar() {
  const topics = TOPICS.map((name) => {
    const parts = LESSONS.filter((lesson) => lesson.topic === name).flatMap((lesson) => lesson.parts);
    return { name, done: countDone(parts), total: parts.length, share: percent(countDone(parts), parts.length) };
  });

  const width = widthOf("radar-chart");
  const height = 270;
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(82, width / 2 - 72); // leaves room for the names
  const angle = (i) => (360 / topics.length) * i;
  const corner = (i, share) => polar(centerX, centerY, (radius * share) / 100, angle(i));
  const polygon = (shareOf) => topics.map((topic, i) => corner(i, shareOf(topic)).join()).join(" ");

  const rings = [25, 50, 75, 100].map((share) => svg("polygon", { points: polygon(() => share), class: "grid" }));
  const spokes = topics.map((_, i) => {
    const [x2, y2] = corner(i, 100);
    return svg("line", { x1: centerX, y1: centerY, x2, y2, class: "grid" });
  });

  const names = topics.map((topic, i) => {
    const [x, y] = polar(centerX, centerY, radius + 16, angle(i));
    const side = Math.abs(x - centerX) < 2 ? "middle" : x > centerX ? "start" : "end";
    const lift = y < centerY - radius ? -8 : y > centerY + radius ? 8 : 0; // move away from the shape at top and bottom
    return svg("g", {},
      label(x, y + lift - 2, topic.name, { "text-anchor": side }),
      label(x, y + lift + 12, `${topic.share}%`, { "text-anchor": side, class: "value" }));
  });

  const dots = topics.map((topic, i) => {
    const [cx, cy] = corner(i, topic.share);
    // The visible dot is small. The invisible circle around it is easy to hit.
    return withTooltip(svg("g", {}, svg("circle", { cx, cy, r: 13, fill: "transparent" }), svg("circle", { cx, cy, r: 3.5, class: "dot lesson" })), topic.name, [
      { name: "Finished", value: `${topic.done} of ${topic.total}` },
    ]);
  });

  mount("radar-chart", width, height, topics.map((topic) => `${topic.name} ${topic.share}%`).join(", "),
    ...rings, ...spokes,
    svg("polygon", { points: polygon((topic) => topic.share), class: "radar" }),
    ...names, ...(store.done.size > 0 ? dots : []));

  // ── The sentence above the chart ────────────────────────────
  const strongest = topics.reduce((best, topic) => (topic.share > best.share ? topic : best));
  // The topic of the lesson that the "Next" card shows as well.
  const upcoming = PARTS.find((part) => !store.done.has(part.key));
  const next = upcoming && topics.find((topic) => topic.name === LESSONS.find((lesson) => lesson.parts.includes(upcoming)).topic);
  let text = "Shows which topics have gaps";
  if (!next) text = "Every topic is complete";
  else if (strongest.share > 0) text = strongest === next ? `Working on ${next.name}` : `Strongest: ${strongest.name}. Next: ${next.name}`;
  document.getElementById("radar-insight").textContent = text;
}
