/**
 * MateFlat Preference-Based Flatmate Matching Formula
 *
 * Weights sum to 100% and can be adjusted in MATCH_WEIGHTS below.
 * Missing or unspecified preferences are never treated as confirmed matches.
 */
export const MATCH_WEIGHTS = {
  budget: 25,
  location: 25,
  sleepingSchedule: 15,
  foodPreference: 10,
  cleanlinessPreference: 10,
  smokingPreference: 10,
  moveInDate: 5,
};

export const MATCH_DISCLAIMER =
  'Compatibility scores highlight shared preferences only and do not guarantee a successful living arrangement.';

const FOOD_LABELS = {
  veg: 'Vegetarian',
  non_veg: 'Non-Vegetarian',
  eggetarian: 'Eggetarian',
  vegan: 'Vegan',
  no_preference: 'No food preference',
};

const SLEEP_LABELS = {
  early_bird: 'Early Bird',
  night_owl: 'Night Owl',
  flexible: 'Flexible schedule',
};

const CLEANLINESS_LABELS = {
  very_tidy: 'Very Tidy',
  moderate: 'Moderate cleanliness',
  relaxed: 'Relaxed cleanliness',
};

const SMOKING_LABELS = {
  non_smoker: 'Non-smoker',
  occasional: 'Occasional smoker',
  smoker: 'Smoker',
  no_preference: 'No smoking preference',
};

const scoreBudget = (viewer, candidate) => {
  const vMin = Number(viewer?.minBudget);
  const vMax = Number(viewer?.maxBudget);
  const cMin = Number(candidate?.minBudget);
  const cMax = Number(candidate?.maxBudget);

  if (
    !Number.isFinite(vMin) ||
    !Number.isFinite(vMax) ||
    !Number.isFinite(cMin) ||
    !Number.isFinite(cMax) ||
    vMin <= 0 ||
    cMin <= 0 ||
    vMax < vMin ||
    cMax < cMin
  ) {
    return {
      score: 0,
      status: 'missing',
      difference: 'Budget range not fully specified by both users',
    };
  }

  const overlapStart = Math.max(vMin, cMin);
  const overlapEnd = Math.min(vMax, cMax);

  if (overlapEnd >= overlapStart) {
    const overlapSpan = overlapEnd - overlapStart;
    const unionSpan = Math.max(vMax, cMax) - Math.min(vMin, cMin);

    let score = 1;
    if (unionSpan > 0) {
      score = overlapSpan === 0 ? 0.65 : Math.min(1, 0.55 + 0.45 * (overlapSpan / unionSpan));
    }

    return {
      score,
      status: 'match',
      match: `Compatible monthly budgets (overlap ₹${overlapStart.toLocaleString('en-IN')} – ₹${overlapEnd.toLocaleString('en-IN')})`,
    };
  }

  const gap = overlapStart - overlapEnd;
  const avgMidpoint = ((vMin + vMax) / 2 + (cMin + cMax) / 2) / 2;

  let score = 0;
  if (avgMidpoint > 0) {
    if (gap <= avgMidpoint * 0.15) score = 0.35;
    else if (gap <= avgMidpoint * 0.3) score = 0.15;
  }

  return {
    score,
    status: 'diff',
    difference: `Budget ranges differ (₹${cMin.toLocaleString('en-IN')}–₹${cMax.toLocaleString('en-IN')} vs your ₹${vMin.toLocaleString('en-IN')}–₹${vMax.toLocaleString('en-IN')})`,
  };
};

const scoreLocation = (viewer, candidate) => {
  const vLocs = Array.isArray(viewer?.preferredLocations)
    ? viewer.preferredLocations.map((l) => String(l).trim()).filter(Boolean)
    : [];
  const cLocs = Array.isArray(candidate?.preferredLocations)
    ? candidate.preferredLocations.map((l) => String(l).trim()).filter(Boolean)
    : [];

  if (vLocs.length === 0 || cLocs.length === 0) {
    return {
      score: 0,
      status: 'missing',
      difference: 'Preferred Bengaluru locations not specified by both users',
    };
  }

  const viewerMap = new Map(vLocs.map((loc) => [loc.toLowerCase(), loc]));
  const shared = [];
  const seen = new Set();

  for (const loc of cLocs) {
    const key = loc.toLowerCase();
    if (viewerMap.has(key) && !seen.has(key)) {
      seen.add(key);
      shared.push(viewerMap.get(key));
    }
  }

  if (shared.length > 0) {
    const denominator = Math.min(viewerMap.size, new Set(cLocs.map((l) => l.toLowerCase())).size);
    const score = Math.min(1, 0.65 + 0.35 * (shared.length / denominator));
    return {
      score,
      status: 'match',
      match: `Shared Bengaluru area${shared.length > 1 ? 's' : ''}: ${shared.join(', ')}`,
    };
  }

  return {
    score: 0,
    status: 'diff',
    difference: `Different preferred areas (${cLocs.slice(0, 2).join(', ')})`,
  };
};

const scoreFood = (viewer, candidate) => {
  const vFood = viewer?.foodPreference;
  const cFood = candidate?.foodPreference;

  if (!vFood || !cFood) {
    return {
      score: 0,
      status: 'missing',
      difference: 'Food preference missing on one profile',
    };
  }

  if (vFood === cFood) {
    return {
      score: 1,
      status: 'match',
      match: `Same food preference (${FOOD_LABELS[cFood] || cFood})`,
    };
  }

  if (vFood === 'no_preference' || cFood === 'no_preference') {
    return {
      score: 0.75,
      status: 'match',
      match: `Flexible food preferences (${FOOD_LABELS[cFood] || cFood})`,
    };
  }

  const pair = [vFood, cFood].sort().join(':');
  if (pair === 'vegan:veg') {
    return {
      score: 0.7,
      status: 'match',
      match: 'Compatible plant-based food preferences',
    };
  }
  if (pair === 'eggetarian:non_veg') {
    return {
      score: 0.65,
      status: 'match',
      match: 'Compatible food preferences (Eggetarian / Non-Veg)',
    };
  }
  if (pair === 'eggetarian:veg') {
    return {
      score: 0.5,
      status: 'diff',
      difference: `Slightly different food habits (${FOOD_LABELS[cFood]} vs ${FOOD_LABELS[vFood]})`,
    };
  }

  return {
    score: 0.15,
    status: 'diff',
    difference: `Different food preferences (${FOOD_LABELS[cFood] || cFood} vs ${FOOD_LABELS[vFood] || vFood})`,
  };
};

const scoreSleepingSchedule = (viewer, candidate) => {
  const vSleep = viewer?.sleepingSchedule;
  const cSleep = candidate?.sleepingSchedule;

  if (!vSleep || !cSleep) {
    return {
      score: 0,
      status: 'missing',
      difference: 'Sleeping schedule missing on one profile',
    };
  }

  if (vSleep === cSleep) {
    return {
      score: 1,
      status: 'match',
      match: `Matching daily routine (${SLEEP_LABELS[cSleep] || cSleep})`,
    };
  }

  if (vSleep === 'flexible' || cSleep === 'flexible') {
    return {
      score: 0.75,
      status: 'match',
      match: `Adaptable sleeping routine (${SLEEP_LABELS[cSleep] || cSleep})`,
    };
  }

  return {
    score: 0.2,
    status: 'diff',
    difference: `Different sleep schedules (${SLEEP_LABELS[cSleep]} vs ${SLEEP_LABELS[vSleep]})`,
  };
};

const scoreCleanliness = (viewer, candidate) => {
  const vClean = viewer?.cleanlinessPreference;
  const cClean = candidate?.cleanlinessPreference;

  if (!vClean || !cClean) {
    return {
      score: 0,
      status: 'missing',
      difference: 'Cleanliness preference missing on one profile',
    };
  }

  if (vClean === cClean) {
    return {
      score: 1,
      status: 'match',
      match: `Aligned cleanliness standard (${CLEANLINESS_LABELS[cClean] || cClean})`,
    };
  }

  const order = { very_tidy: 0, moderate: 1, relaxed: 2 };
  if (
    order[vClean] !== undefined &&
    order[cClean] !== undefined &&
    Math.abs(order[vClean] - order[cClean]) === 1
  ) {
    return {
      score: 0.6,
      status: 'match',
      match: 'Reasonably aligned cleanliness habits',
    };
  }

  return {
    score: 0.15,
    status: 'diff',
    difference: `Different cleanliness expectations (${CLEANLINESS_LABELS[cClean]} vs ${CLEANLINESS_LABELS[vClean]})`,
  };
};

const scoreSmoking = (viewer, candidate) => {
  const vSmoke = viewer?.smokingPreference;
  const cSmoke = candidate?.smokingPreference;

  if (!vSmoke || !cSmoke) {
    return {
      score: 0,
      status: 'missing',
      difference: 'Smoking preference missing on one profile',
    };
  }

  if (vSmoke === cSmoke) {
    return {
      score: 1,
      status: 'match',
      match: `Matching smoking preference (${SMOKING_LABELS[cSmoke] || cSmoke})`,
    };
  }

  if (vSmoke === 'no_preference' || cSmoke === 'no_preference') {
    return {
      score: 0.75,
      status: 'match',
      match: 'Flexible smoking preference',
    };
  }

  const pair = [vSmoke, cSmoke].sort().join(':');
  if (pair === 'occasional:smoker') {
    return {
      score: 0.6,
      status: 'diff',
      difference: `Slightly different smoking habits (${SMOKING_LABELS[cSmoke]} vs ${SMOKING_LABELS[vSmoke]})`,
    };
  }
  if (pair === 'non_smoker:occasional') {
    return {
      score: 0.3,
      status: 'diff',
      difference: `Different smoking preferences (${SMOKING_LABELS[cSmoke]} vs ${SMOKING_LABELS[vSmoke]})`,
    };
  }

  return {
    score: 0,
    status: 'diff',
    difference: `Incompatible smoking preferences (${SMOKING_LABELS[cSmoke]} vs ${SMOKING_LABELS[vSmoke]})`,
  };
};

const scoreMoveInDate = (viewer, candidate) => {
  const vDate = viewer?.preferredMoveInDate ? new Date(viewer.preferredMoveInDate) : null;
  const cDate = candidate?.preferredMoveInDate
    ? new Date(candidate.preferredMoveInDate)
    : null;

  if (
    !vDate ||
    !cDate ||
    Number.isNaN(vDate.getTime()) ||
    Number.isNaN(cDate.getTime())
  ) {
    return {
      score: 0,
      status: 'missing',
      difference: 'Move-in date not provided by both users',
    };
  }

  const diffDays = Math.abs(vDate.getTime() - cDate.getTime()) / (1000 * 60 * 60 * 24);

  if (diffDays <= 7) {
    return {
      score: 1,
      status: 'match',
      match: 'Move-in timelines align within the same week',
    };
  }
  if (diffDays <= 15) {
    return {
      score: 0.8,
      status: 'match',
      match: 'Move-in dates are within 2 weeks of each other',
    };
  }
  if (diffDays <= 30) {
    return {
      score: 0.55,
      status: 'match',
      match: 'Move-in dates are within 1 month',
    };
  }
  if (diffDays <= 60) {
    return {
      score: 0.25,
      status: 'diff',
      difference: `Move-in dates are ${Math.round(diffDays)} days apart`,
    };
  }

  return {
    score: 0,
    status: 'diff',
    difference: `Move-in dates are ${Math.round(diffDays)} days apart`,
  };
};

const buildExplanation = (results, overallPercentage) => {
  const highlights = [];

  if (results.budget.score >= 0.65 && results.location.score >= 0.65) {
    highlights.push('Your budgets and preferred Bengaluru locations are compatible.');
  } else if (results.budget.score >= 0.65) {
    highlights.push('Your monthly budget expectations align well.');
  } else if (results.location.score >= 0.65) {
    highlights.push('You are both looking in overlapping Bengaluru areas.');
  }

  const routineAvg =
    (results.sleepingSchedule.score +
      results.cleanlinessPreference.score +
      results.foodPreference.score +
      results.smokingPreference.score) /
    4;

  if (routineAvg >= 0.75) {
    highlights.push('Your daily routines and household preferences are also similar.');
  } else if (routineAvg >= 0.5) {
    highlights.push('Several of your lifestyle preferences align.');
  } else if (highlights.length === 0) {
    highlights.push(
      overallPercentage >= 50
        ? 'You share partial alignment on a few preferences, with notable differences to discuss.'
        : 'Your current profiles show limited preference overlap.'
    );
  }

  return highlights.join(' ');
};

/**
 * Compares two FlatmateProfile-like objects and calculates a weighted compatibility breakdown.
 *
 * @param {object} viewerProfile
 * @param {object} candidateProfile
 * @returns {{
 *   overallPercentage: number,
 *   categoryScores: Record<string, { score: number, weight: number, weightedPoints: number }>,
 *   matchingPreferences: string[],
 *   differences: string[],
 *   explanation: string,
 *   disclaimer: string
 * }}
 */
export const calculateFlatmateCompatibility = (viewerProfile, candidateProfile) => {
  const results = {
    budget: scoreBudget(viewerProfile, candidateProfile),
    location: scoreLocation(viewerProfile, candidateProfile),
    sleepingSchedule: scoreSleepingSchedule(viewerProfile, candidateProfile),
    foodPreference: scoreFood(viewerProfile, candidateProfile),
    cleanlinessPreference: scoreCleanliness(viewerProfile, candidateProfile),
    smokingPreference: scoreSmoking(viewerProfile, candidateProfile),
    moveInDate: scoreMoveInDate(viewerProfile, candidateProfile),
  };

  const categoryScores = {};
  const matchingPreferences = [];
  const differences = [];
  let totalWeightedScore = 0;

  for (const [key, result] of Object.entries(results)) {
    const weight = MATCH_WEIGHTS[key] || 0;
    const weightedPoints = result.score * weight;
    totalWeightedScore += weightedPoints;

    categoryScores[key] = {
      score: Math.round(result.score * 100),
      weight,
      weightedPoints: Number(weightedPoints.toFixed(2)),
    };

    if (result.match) matchingPreferences.push(result.match);
    if (result.difference) differences.push(result.difference);
  }

  const totalWeight = Object.values(MATCH_WEIGHTS).reduce((sum, w) => sum + w, 0) || 100;
  const overallPercentage = Math.round((totalWeightedScore / totalWeight) * 100);

  return {
    overallPercentage,
    categoryScores,
    matchingPreferences,
    differences,
    explanation: buildExplanation(results, overallPercentage),
    disclaimer: MATCH_DISCLAIMER,
  };
};
