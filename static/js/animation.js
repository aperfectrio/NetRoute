// animation.js - play/pause/resume/next/reset logic shared by the algorithm
// exploration and the packet transmission, plus packet speed settings.

// Speed settings: milliseconds the packet takes to cross one link.
const SPEEDS = { slow: 1400, normal: 800, fast: 300 };

// Turn a route like ["A","R1","B"] into hops [{from:"A",to:"R1"}, {from:"R1",to:"B"}].
function buildHops(path) {
  const hops = [];
  for (let i = 0; i < path.length - 1; i++) hops.push({ from: path[i], to: path[i + 1] });
  return hops;
}

// Plays a list of items one by one.
// onItem(item, index, done) must call done() when that item has finished animating.
class StepPlayer {
  constructor(items, onItem, onDone, getDelay) {
    this.items = items; this.onItem = onItem; this.onDone = onDone; this.getDelay = getDelay;
    this.index = 0; this.running = false; this.busy = false; this.finished = false;
    this.timer = null; this.generation = 0;   // generation lets reset() ignore late callbacks
  }
  start() { this.reset(); this.resume(); }
  resume() { if (this.running || this.finished) return; this.running = true; if (!this.busy) this._schedule(); }
  pause() { this.running = false; clearTimeout(this.timer); }
  next() { this.pause(); this._runOne(); }    // ignored while an item is still animating
  reset() { this.pause(); this.index = 0; this.busy = false; this.finished = false; this.generation++; }

  _schedule() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (this.running) this._runOne(); }, this.getDelay());
  }
  _runOne() {
    if (this.busy || this.finished) return;
    if (this.index >= this.items.length) return this._finish();
    this.busy = true;
    const generation = this.generation;
    const i = this.index++;
    this.onItem(this.items[i], i, () => {
      if (generation !== this.generation) return;      // player was reset meanwhile
      this.busy = false;
      if (this.index >= this.items.length) this._finish();
      else if (this.running) this._schedule();
    });
  }
  _finish() { this.finished = true; this.running = false; clearTimeout(this.timer); this.onDone(); }
}

if (typeof module !== "undefined") module.exports = { SPEEDS, buildHops, StepPlayer };
