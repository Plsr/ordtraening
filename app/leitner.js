const intervals = [1, 3, 7, 14];
const sessionLimit = 10;
const newWordLimit = 8;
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

export function recordReview(previous, correct, now, run) {
  const level = correct ? Math.min((previous?.level ?? -1) + 1, intervals.length - 1) : -1;
  const due = new Date(now);
  due.setHours(0, 0, 0, 0);
  due.setDate(due.getDate() + intervals[Math.max(0, level)]);
  return {
    level,
    dueAt: due.getTime(),
    history: [...(previous?.history ?? []), { reviewedAt: now, correct, run }],
  };
}

export function learningOverview(words, progress, now) {
  const buckets = [
    { label: "Nye ord", words: [] },
    { label: "Øv igen", words: [] },
    ...intervals.map((days) => ({ label: days === 1 ? "1 dag" : `${days} dage`, words: [] })),
  ];
  const runs = new Map();
  let due = 0;
  for (const word of words) {
    const card = progress[word];
    buckets[card ? card.level + 2 : 0].words.push(word);
    if (!card) continue;
    if (card.dueAt <= now) due++;
    for (const review of card.history) {
      if (!review?.run?.id) continue;
      const { id, startedAt, total } = review.run;
      const run = runs.get(id) ?? { id, startedAt, total, answered: 0, correct: 0 };
      run.answered++;
      if (review.correct) run.correct++;
      runs.set(id, run);
    }
  }
  return {
    buckets,
    due,
    runs: [...runs.values()].sort((a, b) => b.startedAt - a.startedAt),
  };
}
