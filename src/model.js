export function positionAt(part, byId, amount) {
  const factor = part.parent ? Math.max(0, amount * 2 - 1) : Math.min(1, amount * 2);
  const inherited = part.parent ? displacement(byId.get(part.parent), byId, amount) : [0, 0, 0];
  return part.home.map((value, axis) => value + inherited[axis] + part.offset[axis] * factor);
}

function displacement(part, byId, amount) {
  return positionAt(part, byId, amount).map((value, axis) => value - part.home[axis]);
}

export function scopedParts(parts, selected) {
  const visible = new Set([selected]);
  for (const part of parts) {
    let parent = part.parent;
    while (parent) {
      if (parent === selected) {
        visible.add(part.id);
        break;
      }
      parent = parts.find(candidate => candidate.id === parent)?.parent;
    }
  }
  return visible;
}
