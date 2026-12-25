import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const raw = readFileSync(new URL('../assets/art.bin', import.meta.url))
const { groups } = JSON.parse(readFileSync(new URL('../assets/scene.json', import.meta.url)))
test('Track stays below the platform, including wooden sleepers', () => {
  const track = groups.filter(([key]) => key === 'track')
  assert.ok(track.some(([, material]) => material === 'Old-growth cedar'))
  for (const [, material, n, , offset] of track) {
    for (let i = 0; i < n; i++) {
      const y = raw.readFloatLE(offset + 16 * i + 4)
      assert.ok(y < 0, material + ' at height ' + y + ' must not float in front of the office')
    }
  }
})
