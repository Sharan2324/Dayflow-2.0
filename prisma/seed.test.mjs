import assert from 'node:assert/strict';
import test from 'node:test';
import { routineSeeds, seedRecurringEvents, seedRoutineTemplates } from './seed-routines.ts';
import { getDayType } from '../src/domain/schedule.ts';

function mockClient() {
  const rows = { templates: new Map(), blocks: new Map(), events: new Map() };
  const keyedUpsert = (map, uniqueKey, makeId) => async ({ where, create, update }) => {
    const key = uniqueKey(where);
    const existing = map.get(key);
    if (existing) {
      const updated = { ...existing, ...update };
      map.set(key, updated);
      return updated;
    }
    const created = { id: makeId(), ...create };
    map.set(key, created);
    return created;
  };
  let nextId = 0;
  return {
    rows,
    routineTemplate: {
      upsert: keyedUpsert(rows.templates, ({ userId_dayType }) => `${userId_dayType.userId}:${userId_dayType.dayType}`, () => `template-${++nextId}`),
    },
    routineBlock: {
      upsert: keyedUpsert(rows.blocks, ({ templateId_seedKey }) => `${templateId_seedKey.templateId}:${templateId_seedKey.seedKey}`, () => `block-${++nextId}`),
    },
    recurringEvent: {
      upsert: keyedUpsert(rows.events, ({ userId_seedKey }) => `${userId_seedKey.userId}:${userId_seedKey.seedKey}`, () => `event-${++nextId}`),
    },
  };
}

test('routine and recurring seed upserts are idempotent and user scoped', async () => {
  const client = mockClient();
  client.rows.events.set('user-1:manual-null-key', {
    id: 'manual-1', userId: 'user-1', seedKey: null, title: 'Manual event',
  });

  await seedRoutineTemplates(client, 'user-1');
  await seedRecurringEvents(client, 'user-1');
  await seedRoutineTemplates(client, 'user-1');
  await seedRecurringEvents(client, 'user-1');

  assert.equal(client.rows.templates.size, 4);
  assert.equal(client.rows.blocks.size, 26);
  assert.equal(client.rows.events.size, 44); // 43 seeded plus one manual record
  assert.equal(client.rows.events.get('user-1:manual-null-key').title, 'Manual event');
  assert.ok([...client.rows.templates.values()].every((row) => row.userId === 'user-1'));
  const templateIds = new Set([...client.rows.templates.values()].map((row) => row.id));
  assert.ok([...client.rows.blocks.values()].every((row) => templateIds.has(row.templateId)));
  assert.ok([...client.rows.events.values()].filter((row) => row.seedKey).every((row) => row.userId === 'user-1'));
  const saturdayCollege = [...client.rows.events.values()].find((row) => row.title === 'College class');
  assert.equal(saturdayCollege.skipsThirdSaturday, true);
  const holiday = [...client.rows.templates.values()].find((row) => row.dayType === 'THIRD_SATURDAY_HOLIDAY');
  const sunday = [...client.rows.templates.values()].find((row) => row.dayType === 'SUNDAY');
  assert.equal([...client.rows.blocks.values()].filter((row) => row.templateId === holiday.id).length, 8);
  assert.equal([...client.rows.blocks.values()].filter((row) => row.templateId === sunday.id).length, 7);
  assert.equal(routineSeeds.length, 4);
  assert.ok([...client.rows.blocks.values()].filter((row) => row.templateId === holiday.id || row.templateId === sunday.id).every((row) => row.endMinute === null));
});

test('seeded day types align with Asia/Kolkata schedule classification', () => {
  assert.equal(getDayType(new Date('2026-11-16T12:00:00Z')), 'WEEKDAY');
  assert.equal(getDayType(new Date('2026-11-14T12:00:00Z')), 'SATURDAY');
  assert.equal(getDayType(new Date('2026-11-21T12:00:00Z')), 'THIRD_SATURDAY_HOLIDAY');
  assert.equal(getDayType(new Date('2026-11-15T12:00:00Z')), 'SUNDAY');
});
