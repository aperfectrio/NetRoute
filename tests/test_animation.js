// Run with: node tests/test_animation.js  (tests the pause/resume/next/reset logic and hop building)
const assert = require("assert");
const { buildHops, StepPlayer } = require("../static/js/animation.js");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makePlayer(items, seen, onDone = () => {}) {
  return new StepPlayer(items, (item, i, done) => { seen.push(item); done(); }, onDone, () => 5);
}

(async () => {
  // The packet follows exactly the returned route, hop by hop.
  const route = ["A", "R2", "R3", "R5", "B"];
  assert.deepStrictEqual(buildHops(route).map((h) => [h.from, h.to]),
    [["A", "R2"], ["R2", "R3"], ["R3", "R5"], ["R5", "B"]]);
  assert.deepStrictEqual(buildHops(["A"]), []);

  // Start plays everything in order, then calls onDone.
  let seen = [], finished = false;
  let p = makePlayer([1, 2, 3], seen, () => (finished = true));
  p.start(); await sleep(60);
  assert.deepStrictEqual(seen, [1, 2, 3]); assert.ok(finished);

  // Pause stops playback, resume continues it.
  seen = []; p = makePlayer([1, 2, 3, 4], seen); p.start(); await sleep(8); p.pause();
  const countAtPause = seen.length; await sleep(40);
  assert.strictEqual(seen.length, countAtPause); assert.ok(countAtPause < 4);
  p.resume(); await sleep(60); assert.deepStrictEqual(seen, [1, 2, 3, 4]);

  // Next advances exactly one item and stays paused.
  seen = []; p = makePlayer(["a", "b", "c"], seen); p.next(); p.next();
  await sleep(30); assert.deepStrictEqual(seen, ["a", "b"]);

  // Reset starts over from the first item.
  p.reset(); p.next(); assert.deepStrictEqual(seen, ["a", "b", "a"]);

  // A reset while an item is still animating ignores its late callback.
  let late; seen = [];
  p = new StepPlayer([1, 2], (item, i, done) => { seen.push(item); late = done; }, () => {}, () => 5);
  p.next(); p.reset(); late(); p.next();
  assert.deepStrictEqual(seen, [1, 1]);
  console.log("All animation tests passed");
})().catch((e) => { console.error(e); process.exit(1); });
