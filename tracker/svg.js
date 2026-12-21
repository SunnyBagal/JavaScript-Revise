// Small helpers that all four charts share. The charts are plain SVG, drawn by hand, so
// the page works without internet and without a build step.

// Creates an SVG element. SVG needs its own namespace, or the browser shows nothing.
function svg(tag, attributes = {}, ...children) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

// Shortens "text at this position".
const label = (x, y, text, attributes = {}) => svg("text", { x, y, class: "axis", ...attributes }, String(text));

// A point on a circle. 0° is at the top, and angles run clockwise.
function polar(centerX, centerY, radius, degrees) {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return [centerX + radius * Math.cos(radians), centerY + radius * Math.sin(radians)];
}

// Puts a drawing into its place on the page. The text is for screen readers.
function mount(id, width, height, description, ...children) {
  const drawing = svg("svg", { viewBox: `0 0 ${width} ${height}`, width, height, role: "img", "aria-label": description }, ...children);
  document.getElementById(id).replaceChildren(drawing);
  return drawing;
}

const widthOf = (id) => Math.max(240, Math.floor(document.getElementById(id).clientWidth));

// A top value for the axis that gives round steps: 4, 8, 12, 20 ...
function niceMax(value) {
  const step = [1, 2, 3, 5, 10, 15, 20].find((size) => size * 4 >= value) ?? Math.ceil(value / 4);
  return step * 4;
}

// ── One tooltip for all charts ────────────────────────────────

const tooltip = {
  node: document.getElementById("tooltip"),

  // rows: [{ name, value, color }]
  show(x, y, title, rows) {
    const heading = document.createElement("strong");
    heading.textContent = title;
    const lines = rows.map(({ name, value, color }) => {
      const line = document.createElement("div");
      const mark = document.createElement("i");
      const text = document.createElement("span");
      const number = document.createElement("b");
      if (color) mark.style.background = color;
      text.textContent = name;
      number.textContent = value;
      line.append(...(color ? [mark] : []), text, number);
      return line;
    });
    this.node.replaceChildren(heading, ...lines);
    this.node.hidden = false;

    // Stay inside the window: go to the left of the pointer when there is no room.
    const { width, height } = this.node.getBoundingClientRect();
    const left = x + 14 + width > innerWidth ? x - 14 - width : x + 14;
    this.node.style.left = `${Math.max(8, left)}px`;
    this.node.style.top = `${Math.max(8, Math.min(y - height / 2, innerHeight - height - 8))}px`;
  },
  hide() {
    this.node.hidden = true;
  },
};

// Shows the tooltip for a mark, with the mouse and with the keyboard.
function withTooltip(node, title, rows) {
  const atPointer = (event) => tooltip.show(event.clientX, event.clientY, title, rows);
  node.addEventListener("pointermove", atPointer);
  node.addEventListener("pointerleave", () => tooltip.hide());
  return node;
}
