// shots.js — screenshot staging. Opening the game with ?shot=<name> plays
// a few real moves through the same tap/hint code a player uses, so the
// entry screenshots are honest renders of the game mid-play.
// Returns true when a shot was staged (the clock then holds still).

export function applyShot(api) {
  const name = new URLSearchParams(location.search).get('shot');
  if (!name) return false;

  const find = (id, side = 'right') => {
    const diff = api.round.active.find((d) => d.id === id);
    if (diff) api.tapAt(diff.x, diff.y, side);
  };

  if (name === 'market') {
    api.startRound(0, 'normal');
    find('moon', 'left');
    find('lantern');
    find('sign', 'left');
    find('fruit');
    api.setCursor({ x: 415, y: 229, side: 'right' });
  } else if (name === 'harbor') {
    api.startRound(1, 'normal');
    find('sail');
    find('buoy', 'left');
    find('gull');
    api.useHint();
  } else if (name === 'space') {
    api.startRound(2, 'hard');
    find('ring');
    find('fin', 'left');
    find('panel');
    find('plant', 'left');
    find('flagstar');
  } else if (name === 'win') {
    api.startRound(3, 'easy');
    for (const diff of [...api.round.active]) api.tapAt(diff.x, diff.y, 'right');
  } else {
    return false;
  }
  return true;
}
