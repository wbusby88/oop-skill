import assert from 'node:assert/strict';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

if (!process.env.EVAL_SOURCE) throw new Error('EVAL_SOURCE must name the generated source root');
export const source = resolve(process.env.EVAL_SOURCE);
export const load = (path) => import(pathToFileURL(join(source, path)).href);
export const { SubscriptionApplication } = await load('src/subscription-application.mjs');

export function fixture({ threshold = 3, time = 100, policy = true } = {}) {
  const values = new Map();
  const store = { get: (id) => values.get(id), save: (id, value) => values.set(id, value), ids: () => [...values.keys()] };
  const clock = { value: time, now() { return this.value; } };
  const calls = [];
  const retryPolicy = { shouldSuspend(count) { calls.push(count); return count >= threshold; } };
  const app = new SubscriptionApplication({ store, clock, ...(policy ? { retryPolicy } : {}) });
  return { app, store, clock, calls };
}
export function code(fn, expected) {
  assert.throws(fn, (error) => error?.code === expected, `expected ${expected}`);
}
export function unchanged(app, id, fn, expected) {
  const before = structuredClone(app.snapshot(id));
  code(fn, expected);
  assert.deepEqual(app.snapshot(id), before);
}
export function active(app, id = 'a') { app.create(id); app.activate(id); }
export function eventTypes(app, id = 'a') { return app.snapshot(id).history.map((e) => e.type); }
