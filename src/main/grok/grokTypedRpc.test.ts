import { describe, expect, it, vi } from 'vitest'
import { createGrokTypedRpc } from './grokTypedRpc'
import { GROK_BOT_V170_METHODS, isGrokBotMethod } from './grokMethodNames'

function setup() {
  const unary = vi.fn(async (..._args: unknown[]) => ({ ok: true }))
  return { unary, rpc: createGrokTypedRpc({ unary } as never) }
}

describe('v1.7.0 method names', () => {
  it('has 664 unique methods and rejects unknown names', () => {
    expect(GROK_BOT_V170_METHODS).toHaveLength(664)
    expect(new Set(GROK_BOT_V170_METHODS).size).toBe(664)
    expect(isGrokBotMethod('ShareGrokBotAgent')).toBe(true)
    expect(isGrokBotMethod('NotARealMethod')).toBe(false)
  })
})

describe('createGrokTypedRpc', () => {
  it('sends agent-scoped calls with agent_id and extra fields on grokbot', async () => {
    const { unary, rpc } = setup()
    await rpc.avatar.getClipUrls({ agentId: 'a1', extra: { foo: 'bar' } })
    expect(unary).toHaveBeenCalledWith(
      'GetGrokBotAgentAvatarClipUrls',
      { foo: 'bar', agent_id: 'a1' },
      'grokbot',
      undefined
    )
  })

  it('agent_id from the request wins over extra', async () => {
    const { unary, rpc } = setup()
    await rpc.sharing.shareAgentInPlace({ agentId: 'real', extra: { agent_id: 'spoof' } })
    expect(unary.mock.calls[0]![1]).toEqual({ agent_id: 'real' })
  })

  it('passes unscoped bodies through and forwards the abort signal', async () => {
    const { unary, rpc } = setup()
    const signal = new AbortController().signal
    await rpc.computerUpload.listUserComputers({ limit: 5 }, signal)
    expect(unary).toHaveBeenCalledWith('ListGrokBotUserComputers', { limit: 5 }, 'grokbot', signal)
  })

  it('every helper targets a method in the v1.7.0 list', async () => {
    const { unary, rpc } = setup()
    for (const family of [rpc.avatar, rpc.sharing, rpc.computerUpload, rpc.admin]) {
      for (const fn of Object.values(family)) await (fn as (r: never) => Promise<unknown>)({ agentId: 'a' } as never)
    }
    const names = unary.mock.calls.map((c) => c[0] as string)
    expect(names.length).toBeGreaterThanOrEqual(25)
    for (const n of names) expect(isGrokBotMethod(n)).toBe(true)
  })

  it('wraps only read-only Admin methods', () => {
    const { rpc } = setup()
    for (const k of Object.keys(rpc.admin)) expect(k).toMatch(/^(list|get)/)
  })
})
