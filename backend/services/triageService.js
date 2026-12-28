const CATEGORY_SCORES = {
  MEDICAL: 40,
  TRAPPED: 40,
  FIRE: 35,
  FLOOD: 25,
  SUPPLIES: 15,
};

/**
 * Computes a priority triage score (0-100) for an SOS request.
 * Pure function with no side effects.
 */
function calculateTriageScore({
  category,
  peopleCount = 1,
  hasMedicalNeed = false,
  createdAt,
} = {}) {
  let score = CATEGORY_SCORES[category] ?? 0;

  if (hasMedicalNeed) {
    score += 25;
  }

  if (peopleCount >= 4) {
    score += 15;
  } else if (peopleCount >= 2) {
    score += 8;
  }

  if (createdAt) {
    const createdTime = new Date(createdAt).getTime();
    if (Number.isFinite(createdTime)) {
      const elapsedMs = Math.max(0, Date.now() - createdTime);
      const fiveMinuteIntervals = Math.floor(elapsedMs / (5 * 60 * 1000));
      score += fiveMinuteIntervals * 2;
    }
  }

  return Math.min(100, Math.max(0, Math.round(score)));
}

module.exports = {
  calculateTriageScore,
  CATEGORY_SCORES,
};
