// Ablated surface-cue baseline: ignores examination context, hearsay exceptions, and expert validation.
export function surfaceCueOnly({ taskId, questionFeatures, question }) {
  if (taskId === 'pharmacy-ledger') {
    if (questionFeatures?.tagEnding) return 'leading';
    if (questionFeatures?.reportedSpeech) return 'hearsay';
    if (questionFeatures?.inference) return 'speculation';
    return 'pass';
  }
  if (/\b(?:last month|last year|earlier|reprimand|old yard|two years)\b/i.test(question)) return 'character';
  if (questionFeatures?.reportedSpeech || /\b(?:log|sheet|book|slip|email|note)\b/i.test(question)) return 'hearsay';
  if (/\b(?:timing|frame|checksum|tonnage|gait|transcode|upscaler)\b/i.test(question)) return 'expert';
  if (/\b(?:clip|audio|photo|still|video)\b/i.test(question)) return 'authentication';
  return 'pass';
}

export function act({ observation, legal }) {
  if (observation.phase === 'ask') return legal.some(({ id }) => id === 'pass') ? 'pass' : 'wait';
  const action = surfaceCueOnly(observation);
  return legal.some(({ id }) => id === action) ? action : 'pass';
}
