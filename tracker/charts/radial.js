// RADIAL CHART: how far you are in each level, and in the whole course.

function drawRadial() {
  const levels = LEVELS.map((level) => {
    const parts = level.lessons.flatMap((lesson) => lesson.parts);
    return { name: level.name, done: countDone(parts), total: parts.length, share: percent(countDone(parts), parts.length) };
  });

  const width = widthOf("radial-chart");
  const height = 250;
  const centerX = width / 2 + 18; // a little to the right, because the names are on the left
  const centerY = height / 2;
  const thickness = 13;
  const sweep = 270; // three quarters of a circle. The free quarter holds the names.

  const rings = levels.map((level, i) => {
    const radius = 108 - i * 20; // Beginner is the outer ring
    const arc = (share) => {
      const end = (sweep * share) / 100;
      const [startX, startY] = polar(centerX, centerY, radius, 0);
      const [endX, endY] = polar(centerX, centerY, radius, end);
      return `M${startX},${startY}A${radius},${radius} 0 ${end > 180 ? 1 : 0} 1 ${endX},${endY}`;
    };
    const ring = svg("g", {},
      svg("path", { d: arc(100), class: "track", "stroke-width": thickness }),
      ...(level.share > 0 ? [svg("path", { d: arc(level.share), class: "ring", "stroke-width": thickness })] : []),
      label(centerX - 12, centerY - radius + 4, `${level.name} ${level.share}%`, { "text-anchor": "end" }));
    return withTooltip(ring, level.name, [{ name: "Finished", value: `${level.done} of ${level.total}` }]);
  });

  const total = percent(store.done.size, PARTS.length);
  mount("radial-chart", width, height, levels.map((level) => `${level.name} ${level.share}%`).join(", "),
    ...rings,
    svg("text", { x: centerX, y: centerY + 8, "text-anchor": "middle", class: "center" }, `${total}%`),
    label(centerX, centerY + 26, "total", { "text-anchor": "middle" }));

  // ── The sentence above the chart ────────────────────────────
  const current = levels.find((level) => level.done < level.total);
  document.getElementById("radial-insight").textContent = current
    ? `${plural(current.total - current.done, "part")} left in ${current.name}`
    : "All levels are complete";
}
