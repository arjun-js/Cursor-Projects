const panePopups = new Map();

export function setPanePopup(paneId, win) {
  if (win && !win.closed) panePopups.set(paneId, win);
}

export function getPanePopup(paneId) {
  const win = panePopups.get(paneId);
  if (!win) return null;
  try {
    if (!win.closed) return win;
  } catch {
    return win;
  }
  panePopups.delete(paneId);
  return null;
}

/** Reclaim a named pop-out without navigating (works when minimized or ref was lost). */
export function reclaimPanePopup(paneId) {
  const name = `ups-pane-${paneId}`;
  try {
    const win = window.open('', name);
    if (win && !win.closed) {
      setPanePopup(paneId, win);
      return win;
    }
  } catch {
    // ignore
  }
  return null;
}
