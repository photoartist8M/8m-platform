import { describe, expect, it } from 'vitest'
import { DEFAULT_LOOK, isAllowed, normalizeLook } from './catalog'

describe('normalizeLook', () => {
  it('uses the default for null, missing, and legacy data', () => {
    expect(normalizeLook(null)).toEqual(DEFAULT_LOOK)
    expect(normalizeLook(undefined)).toEqual(DEFAULT_LOOK)
    expect(normalizeLook({ templateVersion: 1, frameLine: 'black', wallTone: 'ivory' })).toEqual(DEFAULT_LOOK)
  })

  it('replaces unknown IDs and missing or invalid fields with defaults', () => {
    expect(normalizeLook({
      v: 1,
      frame: 'unknown',
      mat: { size: 4, color: 'unknown' },
      wall: 'white',
      space: 'missing',
    })).toEqual({
      ...DEFAULT_LOOK,
      wall: 'white',
    })
  })
})

describe('isAllowed', () => {
  it('allows the default Free look and rejects Pro-only selections for Free', () => {
    expect(isAllowed(DEFAULT_LOOK, { id: 'free' })).toBe(true)
    expect(isAllowed({ ...DEFAULT_LOOK, frame: 'wood' }, { id: 'free' })).toBe(false)
    expect(isAllowed({ ...DEFAULT_LOOK, wall: 'conc' }, { id: 'free' })).toBe(false)
    expect(isAllowed({ ...DEFAULT_LOOK, space: 'gallery' }, { id: 'free' })).toBe(false)
    expect(isAllowed({ ...DEFAULT_LOOK, light: 'natural' }, { id: 'free' })).toBe(false)
  })

  it('allows Pro selections for Pro and fails closed for unavailable plans', () => {
    expect(isAllowed({ ...DEFAULT_LOOK, frame: 'wood' }, { id: 'pro' })).toBe(true)
    expect(isAllowed(DEFAULT_LOOK, null)).toBe(false)
    expect(isAllowed(DEFAULT_LOOK, { id: 'unknown' })).toBe(false)
  })
})
