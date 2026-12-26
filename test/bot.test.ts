// Runs the bot's commands the way Discord would call them, against the
// published @randsum packages this starter installs.
import { describe, expect, test } from 'bun:test'
import { commandMap, dispatchInteraction } from '@randsum/discord'
import { InteractionResponseType, InteractionType } from 'discord-api-types/v10'
import type { APIInteraction } from 'discord-api-types/v10'
import { commands as list } from '../src/bot'

const commands = commandMap(list)

async function reply(name: string, options: readonly unknown[]): Promise<string> {
  const payload: unknown = {
    type: InteractionType.ApplicationCommand,
    data: { name, options },
    user: { username: 'tester' }
  }
  const response = await dispatchInteraction(payload as APIInteraction, commands)
  expect(response?.type).toBe(InteractionResponseType.ChannelMessageWithSource)
  return JSON.stringify(response)
}

describe('the starter bot', () => {
  test('has /roll and /dh', () => {
    expect([...commands.keys()]).toEqual(['roll', 'dh'])
  })

  test('answers /roll and /dh', async () => {
    expect(await reply('roll', [{ name: 'notation', type: 3, value: '4d6L' }])).not.toContain(
      'Something went wrong'
    )
    expect(await reply('dh', [{ name: 'difficulty', type: 4, value: 12 }])).not.toContain(
      'Something went wrong'
    )
  })

  test('/roll takes as many pools as a message holds, and refuses more', async () => {
    const roll = (value: string): Promise<string> =>
      reply('roll', [{ name: 'notation', type: 3, value }])
    const full = await roll('4d6Lx7')
    expect(full).not.toContain('At most')
    // Every component has a numeric type, and so does the response around them
    expect(full.match(/"type":\d/g)?.length ?? 0).toBeLessThanOrEqual(41)
    expect(full.match(/"custom_id"/g)).toHaveLength(1)
    expect(await roll('4d6Lx8')).toContain('At most 7 pools')
    expect(await roll('101d6')).toContain('At most 100 dice')
  })
})
