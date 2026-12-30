// Plan coordinates in metres. X is forward along length; Y is right across width.
export function localAxes(angleDeg) {
  const a = (angleDeg * Math.PI) / 180;
  return { width: [Math.cos(a), -Math.sin(a)], length: [Math.sin(a), Math.cos(a)] };
}

export function toSite(frame, x, y, z = 0) {
  const axes = localAxes(frame.angleDeg);
  return {
    east: frame.east + x * axes.length[0] + y * axes.width[0],
    north: frame.north + x * axes.length[1] + y * axes.width[1],
    z: (frame.z ?? 0) + z,
  };
}

// Start the grid at a footprint corner. Only internal lines are needed:
// the boundary closes the final, possibly partial, row and column.
export function metreGrid(length, width) {
  const lines = [];
  for (let x = 1; x < length; x++)
    lines.push([
      [x, 0],
      [x, width],
    ]);
  for (let y = 1; y < width; y++)
    lines.push([
      [0, y],
      [length, y],
    ]);
  return lines;
}
