// A measured cutaway for convex footprints with one roof plane. The near
// walls and roof are removed; the retained walls meet at their inside mitres.
import { convexHull } from "./geometry.mjs";
import { fit, view } from "./sketch3d.mjs";

export function interiorSketches(model, inner, drawOpening, box) {
  const { solid, walls, openings, thicknessMm } = model;
  if (solid.kind !== "prism" || !["flat", "monopitch"].includes(solid.roof.kind)) return [];
  if (convexHull(solid.footprint).length !== walls.length) return [];
  // A corner can disappear when offsetting a very short or acute wall.
  if (!inner.every(([x, y]) => walls.every(({ from, normal }) =>
    (x - from[0]) * normal[0] + (y - from[1]) * normal[1] <= -thicknessMm + 0.01))) return [];

  const foot = ([x, y]) => ({ x, y, z: 0 });
  const head = ([x, y]) => ({ x, y, z: solid.roofHeightAt(x, y) });
  return [1, -1].map((direction) => {
    const rotate = ({ x, y, z }) => ({ x: direction * x, y: direction * y, z });
    const place = fit(Object.values(solid.nodes).map(rotate), box);
    const project = (point) => place(rotate(point));
    const polygon = (vertices, style) => {
      const coords = vertices.map(project).map(pair => pair.map(value => value.toFixed(2)).join(",")).join(" ");
      return `<polygon class="${style}" points="${coords}" />`;
    };
    const retained = walls.map(({ normal: [x, y] }) => direction * (view.into.x * x + view.into.y * y) > 1e-8);
    const faces = [], caps = [];
    walls.forEach((wall, i) => {
      if (!retained[i]) return;
      const next = (i + 1) % walls.length;
      const a = inner[i], b = inner[next];
      faces.push(polygon([foot(a), foot(b), head(b), head(a)], "sketch-face"));
      for (const opening of openings.filter(item => item.wall === wall)) {
        const quad = opening.quad.map(({x, y, z}) => project({
          x: x - wall.normal[0] * thicknessMm, y: y - wall.normal[1] * thicknessMm, z
        }));
        faces.push(drawOpening(opening, quad));
      }
      caps.push(polygon([head(wall.from), head(wall.to), head(b), head(a)], "wall-poche"));
      if (!retained[(i + walls.length - 1) % walls.length]) {
        caps.push(polygon([foot(wall.from), foot(a), head(a), head(wall.from)], "wall-poche"));
      }
      if (!retained[next]) {
        caps.push(polygon([foot(b), foot(wall.to), head(wall.to), head(b)], "wall-poche"));
      }
    });
    return polygon(inner.map(foot), "floor") + faces.join("") + caps.join("");
  });
}
