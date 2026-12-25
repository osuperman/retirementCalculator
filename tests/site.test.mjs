import test from 'node:test'
import assert from 'node:assert/strict'
import { isPlannerSite } from '../src/site.js'

const site = 'https://osuperman.github.io/retirementCalculator/'

test('allow the published planner and its navigation URLs', () => {
  for (const suffix of ['', 'index.html', '?view=summary#year']) {
    assert.equal(isPlannerSite(new URL(site + suffix), site), true)
  }
})

test('reject saved files, mirrors, other projects and local servers', () => {
  for (const url of [
    'file:///C:/retirementCalculator/index.html',
    'http://localhost:4173/retirementCalculator/',
    'https://osuperman.github.io.example.org/retirementCalculator/',
    'https://osuperman.github.io/retirementCalculator-copy/',
    'http://osuperman.github.io/retirementCalculator/',
    'https://osuperman.github.io:8080/retirementCalculator/',
  ]) assert.equal(isPlannerSite(new URL(url), site), false, url)
})
