import test from 'node:test'
import assert from 'node:assert/strict'
import { fillRiverLuminaires, neonSchedule, riverLuminaires } from '../src/river-night.js'

test('Pudong exterior show fades into midnight, never resumes before dawn', () => {
  for (const h of [0,.001,2,5,7,12,17,24]) assert.equal(neonSchedule(h),0)
  for (const h of [19,21,23.75]) assert.equal(neonSchedule(h),1)
  assert.ok(neonSchedule(23.90)>neonSchedule(23.97))
  assert.ok(neonSchedule(23.999)<.001)
})
test('reflections refer to mapped landmark anchors, with optional absent landmarks masked', () => {
  const coords=riverLuminaires()
  fillRiverLuminaires(coords,[{landmark:'pearl',xy:[-499,487],height_m:468}])
  assert.deepEqual(coords[0].toArray(),[-499,-487,468,32])
  assert.ok(coords.slice(1).every(v=>v.w===0))
})
