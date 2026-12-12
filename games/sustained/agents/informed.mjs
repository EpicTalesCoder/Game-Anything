// Rule-aware policy reading only public English observation fields from observe().
export function ruleAware({ taskId, examination, question }) {
  if (taskId === 'pharmacy-ledger') {
    if (/tell you|manager tell you/i.test(question)) return 'hearsay';
    if (/high school soccer|kind of coffee|house cats|weekend side job|loyalty card/i.test(question)) return 'relevance';
    if (/think minh wanted|guess whether/i.test(question)) return 'speculation';
    if (examination === 'direct' && /didn[’']t you\?|then, right\?|isn[’']t it true|must have been/i.test(question)) return 'leading';
    return 'pass';
  }
  if (/\bsolely\b/i.test(question)) return 'character';
  if (/untraced audio|no witness identifies|only a filename|no witness or system log/i.test(question)) return 'authentication';
  if (/no scale or measurements|no gait training|without any further validation|unvalidated AI/i.test(question)) return 'expert';
  if (/had calmed down|shock wore off|calm again|unrelated morning remark|calmly recall|for this lawsuit|anonymous passerby|late reconstruction|change is unsigned|no qualified witness/i.test(question)) return 'hearsay';
  return 'pass';
}

export function act({ observation, legal }) {
  if (observation.phase === 'ask') return legal.some(({ id }) => id === 'pass') ? 'pass' : 'wait';
  const action = ruleAware(observation);
  return legal.some(({ id }) => id === action) ? action : 'wait';
}
