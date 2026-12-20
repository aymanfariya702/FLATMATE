/**
 * Unit tests for the MateFlat flatmate preference matching algorithm.
 *
 * Run with Node.js:
 *   node --test tests/flatmateMatcher.test.mjs
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateFlatmateCompatibility,
  MATCH_WEIGHTS,
} from '../utils/flatmateMatcher.js';

const baseProfile = {
  preferredLocations: ['Indiranagar', 'Koramangala'],
  minBudget: 12000,
  maxBudget: 18000,
  foodPreference: 'veg',
  smokingPreference: 'non_smoker',
  sleepingSchedule: 'early_bird',
  cleanlinessPreference: 'very_tidy',
  preferredMoveInDate: '2026-12-15',
};

test('MATCH_WEIGHTS sum exactly to 100', () => {
  const sum = Object.values(MATCH_WEIGHTS).reduce((acc, val) => acc + val, 0);
  assert.equal(sum, 100);
});

test('identical profiles achieve 100% compatibility with matching preferences and no differences', () => {
  const result = calculateFlatmateCompatibility(baseProfile, { ...baseProfile });
  assert.equal(result.overallPercentage, 100);
  assert.equal(result.differences.length, 0);
  assert.ok(result.matchingPreferences.length >= 5);
  assert.ok(result.disclaimer.includes('do not guarantee'));
});

test('missing preferences are never treated as confirmed matches', () => {
  const incompleteCandidate = {
    preferredLocations: ['Indiranagar'],
    minBudget: 12000,
    maxBudget: 18000,
    // Missing food, smoking, sleep, cleanliness, move-in date
  };

  const result = calculateFlatmateCompatibility(baseProfile, incompleteCandidate);
  assert.equal(result.overallPercentage, 50);
  assert.equal(result.categoryScores.foodPreference.score, 0);
  assert.equal(result.categoryScores.smokingPreference.score, 0);
  assert.equal(result.categoryScores.sleepingSchedule.score, 0);
  assert.equal(result.categoryScores.cleanlinessPreference.score, 0);
  assert.equal(result.categoryScores.moveInDate.score, 0);
  assert.ok(
    result.differences.some((msg) => msg.toLowerCase().includes('missing'))
  );
});

test('completely incompatible profiles produce a low score and list differences', () => {
  const oppositeCandidate = {
    preferredLocations: ['Whitefield'],
    minBudget: 30000,
    maxBudget: 40000,
    foodPreference: 'non_veg',
    smokingPreference: 'smoker',
    sleepingSchedule: 'night_owl',
    cleanlinessPreference: 'relaxed',
    preferredMoveInDate: '2027-04-01',
  };

  const result = calculateFlatmateCompatibility(baseProfile, oppositeCandidate);
  assert.ok(result.overallPercentage < 15);
  assert.ok(result.differences.length >= 5);
});

test('partial budget overlap and flexible routines produce moderate-to-high score', () => {
  const partialCandidate = {
    preferredLocations: ['Koramangala', 'HSR Layout'],
    minBudget: 15000,
    maxBudget: 22000,
    foodPreference: 'no_preference',
    smokingPreference: 'non_smoker',
    sleepingSchedule: 'flexible',
    cleanlinessPreference: 'moderate',
    preferredMoveInDate: '2026-12-25',
  };

  const result = calculateFlatmateCompatibility(baseProfile, partialCandidate);
  assert.ok(result.overallPercentage >= 65 && result.overallPercentage <= 90);
  assert.ok(result.explanation.length > 10);
});
