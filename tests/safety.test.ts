import { expect, it } from 'vitest'
import { looksLikeCrisis } from '../src/lib/safety'
it.each(['I want to die', 'thinking about suicide', 'I don’t want to be here anymore', 'they would be better off without me', 'I keep hurting myself', 'theres no point in living', "I can't go on"])('shows help for: %s', t => expect(looksLikeCrisis(t)).toBe(true))
it.each(['I am so tired of exams', 'my phone died', 'I want to live by the sea', 'work is killing me slowly', 'I cut my hair myself today'])('stays calm for: %s', t => expect(looksLikeCrisis(t)).toBe(false))
