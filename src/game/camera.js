// Where the view's top-left corner sits in the world: centred on a focus point,
// never showing past the map edges, in whole pixels so the art stays crisp.
export function cameraFor(focusX, focusY, mapW, mapH, viewW, viewH) {
  return { x: axis(focusX, mapW, viewW), y: axis(focusY, mapH, viewH) };
}

function axis(focus, map, view) {
  if (map <= view) return 0;
  return Math.round(Math.min(Math.max(focus - view / 2, 0), map - view));
}
