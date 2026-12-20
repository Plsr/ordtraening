const intervals = [1, 3, 7, 14];
const sessionLimit = 10;
const newWordLimit = 3;
const storagePrefix = "ordtraening:leitner:v1:";

export function readProgress(storage, word) {
  const saved = storage.getItem(storagePrefix + word);
  if (!saved) return undefined;
  try {
    const progress = JSON.parse(saved);
    if (Number.isInteger(progress?.level) && progress.level >= -1 &&
      progress.level < intervals.length && Number.isFinite(progress.dueAt) &&
      Array.isArray(progress.history)) return progress;
  } catch {
    // A damaged record can be learned again.
  }
  return undefined;
}

export function saveProgress(storage, word, progress) {
  storage.setItem(storagePrefix + word, JSON.stringify(progress));
}

export function learningWords(words, progress, now) {
  const due = words
    .filter((word) => progress[word]?.dueAt <= now)
    .sort((a, b) => progress[a].dueAt - progress[b].dueAt)
    .slice(0, sessionLimit);
  const unseen = words
    .filter((word) => !progress[word])
    .slice(0, Math.min(newWordLimit, sessionLimit - due.length));
  return [...due, ...unseen];
}

export function recordReview(previous, correct, now) {
  const level = correct ? Math.min((previous?.level ?? -1) + 1, intervals.length - 1) : -1;
  const due = new Date(now);
  due.setHours(0, 0, 0, 0);
  due.setDate(due.getDate() + intervals[Math.max(0, level)]);
  return {
    level,
    dueAt: due.getTime(),
    history: [...(previous?.history ?? []), { reviewedAt: now, correct }],
  };
}
