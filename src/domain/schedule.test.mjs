import assert from 'node:assert/strict';
import test from 'node:test';
import { getDayType, isThirdSaturday } from './schedule.ts';

test('classifies ordinary Saturdays in Asia/Kolkata', () => {
  assert.equal(getDayType(new Date('2026-11-14T12:00:00Z')), 'SATURDAY');
});

test('classifies third Saturdays as college holidays', () => {
  const date = new Date('2026-11-21T12:00:00Z');
  assert.equal(getDayType(date), 'THIRD_SATURDAY_HOLIDAY');
  assert.equal(isThirdSaturday(date), true);
});

test('classifies weekdays and Sundays', () => {
  assert.equal(getDayType(new Date('2026-11-16T12:00:00Z')), 'WEEKDAY');
  assert.equal(getDayType(new Date('2026-11-15T12:00:00Z')), 'SUNDAY');
});

test('explicit holiday override takes precedence', () => {
  assert.equal(getDayType(new Date('2026-11-16T12:00:00Z'), true), 'HOLIDAY');
});
