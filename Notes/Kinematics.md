---
status: draft
created: 2023-08-20
modified: 2026-04-15
---
#Physics
# Kinematics Simulator

This is a visual vertical-motion simulator. Press play to watch a ball rise and fall under constant acceleration.

## Live visual simulator (runs in page)

<div id="kinematics-sim">
  <div class="row">
    <label for="k-y0">Initial Height y0 (m)</label>
    <input id="k-y0" type="number" step="0.1" value="0" />
  </div>
  <div class="row">
    <label for="k-v0">Initial Vertical Velocity v0 (m/s)</label>
    <input id="k-v0" type="number" step="0.1" value="14" />
  </div>
  <div class="row">
    <label for="k-a">Acceleration a (m/s²)</label>
    <input id="k-a" type="number" step="0.1" value="-9.81" />
  </div>
  <div class="row">
    <label for="k-duration">Simulation Duration (s)</label>
    <input id="k-duration" type="number" step="0.1" min="0.5" value="4.0" />
  </div>
  <div id="kinematics-canvas-wrap">
    <canvas id="kinematics-canvas" width="860" height="320"></canvas>
  </div>
  <div class="controls">
    <button id="k-play" type="button">Play</button>
    <button id="k-pause" type="button">Pause</button>
    <button id="k-reset" type="button">Reset</button>
    <button id="k-apply" type="button">Apply Inputs</button>
  </div>
  <div class="time-row">
    <label for="k-time-slider">Time Scrubber</label>
    <input id="k-time-slider" type="range" min="0" max="4" value="0" step="0.01" />
  </div>
  <div id="kinematics-status">Ready.</div>
  <div id="kinematics-output">Set inputs and press Play.</div>
</div>

<script src="/static/kinematics-sim.js"></script>
