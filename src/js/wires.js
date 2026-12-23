const SVG = "http://www.w3.org/2000/svg";

// Joins the blocks of each diagram with curved wires. A label names the blocks it
// connects: <span class="wire" data-from="core" data-to="pi obs">.
export function initWires() {
  document.querySelectorAll(".flow").forEach((flow) => {
    const svg = document.createElementNS(SVG, "svg");
    svg.classList.add("wires");
    svg.setAttribute("aria-hidden", "true");
    flow.append(svg);
    // The labels change their width with the language and when the font arrives.
    const observer = new ResizeObserver(() => draw(flow, svg));
    [flow, ...flow.querySelectorAll(".wire")].forEach((element) => observer.observe(element));
  });
}

function draw(flow, svg) {
  const area = flow.getBoundingClientRect();
  const port = (name, side) => {
    const box = flow.querySelector(`[data-node="${name}"]`).getBoundingClientRect();
    return { x: box.left + box.width / 2 - area.left, y: box[side] - area.top };
  };
  const cables = [];
  const labels = [];
  const ports = new Map();

  flow.querySelectorAll(".wire").forEach((label) => {
    const middles = [];
    for (const from of label.dataset.from.split(" ")) {
      for (const to of label.dataset.to.split(" ")) {
        const a = port(from, "bottom");
        const b = port(to, "top");
        const bend = (b.y - a.y) * 0.6;
        cables.push(`M${a.x},${a.y} C${a.x},${a.y + bend} ${b.x},${b.y - bend} ${b.x},${b.y}`);
        [a, b].forEach((point) => ports.set(`${point.x},${point.y}`, point));
        middles.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      }
    }

    const average = (key) => middles.reduce((sum, point) => sum + point[key], 0) / middles.length;
    const half = label.offsetWidth / 2;
    const x = Math.min(Math.max(average("x"), half), area.width - half);
    labels.push({ label, x, y: average("y"), half, height: label.offsetHeight });
  });

  separate(labels);
  labels.forEach(({ label, x, y }) => {
    label.style.left = `${x}px`;
    label.style.top = `${y}px`;
    label.style.visibility = "visible";
  });

  svg.replaceChildren(
    ...cables.map((d) => shape("path", { d, class: "cable" })),
    ...cables.map((d) => shape("path", { d, class: "current" })),
    ...[...ports.values()].map(({ x, y }) => shape("circle", { cx: x, cy: y, r: 4 }))
  );
}

// On narrow screens two labels side by side can touch: move them apart.
function separate(labels) {
  const gap = 4;
  labels.forEach((a, index) => {
    labels.slice(index + 1).forEach((b) => {
      const [left, right] = a.x <= b.x ? [a, b] : [b, a];
      const overlap = left.x + left.half + gap - (right.x - right.half);
      if (overlap <= 0 || Math.abs(a.y - b.y) >= (a.height + b.height) / 2) return;
      left.x -= overlap / 2;
      right.x += overlap / 2;
    });
  });
}

function shape(name, attributes) {
  const element = document.createElementNS(SVG, name);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}
