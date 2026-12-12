// Reproducible, illustrative background artwork inspired by the contour-field
// technique in MengTo/Skills. It does not represent measured MBK geography.
import { writeFileSync } from "node:fs";

const width = 1440;
const height = 540;
const columns = 96;
const rows = 36;
const levels = Array.from({ length: 19 }, (_, index) => 0.08 + index * 0.045);
const gaussian = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
const field = (x, y) =>
  0.76 * gaussian(x, y, 0.74, 0.47, 0.35, 0.34) +
  0.55 * gaussian(x, y, 0.18, 0.4, 0.28, 0.32) -
  0.38 * gaussian(x, y, 0.47, 0.79, 0.21, 0.25) +
  0.075 * Math.sin(x * 13 + y * 6);

const grid = Array.from({ length: rows + 1 }, (_, row) =>
  Array.from({ length: columns + 1 }, (_, column) => {
    const x = column / columns;
    const y = row / rows;
    return { x: x * width, y: y * height, value: field(x, y) };
  }),
);

function intersections(triangle, level) {
  const crossing = [];
  for (const [first, second] of [[0, 1], [1, 2], [2, 0]]) {
    const a = triangle[first];
    const b = triangle[second];
    if ((a.value < level) === (b.value < level)) continue;
    const t = (level - a.value) / (b.value - a.value);
    crossing.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return crossing.length === 2 ? crossing : null;
}

const lines = levels.map((level, index) => {
  const parts = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = grid[row][column];
      const b = grid[row][column + 1];
      const c = grid[row + 1][column + 1];
      const d = grid[row + 1][column];
      for (const triangle of [[a, b, c], [a, c, d]]) {
        const pair = intersections(triangle, level);
        if (pair) parts.push(`M${pair[0].x.toFixed(1)} ${pair[0].y.toFixed(1)}L${pair[1].x.toFixed(1)} ${pair[1].y.toFixed(1)}`);
      }
    }
  }
  return `<path d="${parts.join("")}" stroke="#9dd5d3" stroke-opacity="${index % 4 === 0 ? "0.46" : "0.23"}" stroke-width="${index % 4 === 0 ? "1.1" : "0.7"}"/>`;
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${lines.join("")}</g></svg>`;
writeFileSync(new URL("../public/contour-field.svg", import.meta.url), svg);
