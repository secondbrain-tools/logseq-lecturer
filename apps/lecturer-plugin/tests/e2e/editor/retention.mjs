export function retained(states, actions, level, source) {
  return (
    states.length === 5 &&
    actions.length === 5 &&
    actions.every((a) => a.frame != null) &&
    states.every(
      (s, i) =>
        s[2] === 'TEXTAREA' &&
        s[3] &&
        s[3] !== source &&
        s[3] === states[0][3] &&
        s[4] != null &&
        Number(s[4]) === level + (i % 2) &&
        s[5] === 'test'
    )
  );
}
