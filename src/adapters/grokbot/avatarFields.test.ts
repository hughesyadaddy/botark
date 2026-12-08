import { describe, expect, it } from 'vitest'
import { extractAgents } from './GrokBotAdapter'

describe('extractAgents avatar image fields', () => {
  it('reads top-level camelCase avatar image fields', () => {
    const [agent] = extractAgents({
      agents: [
        {
          id: 'agent-1',
          name: 'Grok Bot',
          avatarDataUrl: 'data:image/png;base64,AAAA',
          avatarUrl: 'https://example.com/avatar.png',
          profilePictureUrl: 'https://example.com/profile.png'
        }
      ]
    })
    expect(agent).toMatchObject({
      avatarDataUrl: 'data:image/png;base64,AAAA',
      avatarUrl: 'https://example.com/avatar.png',
      profilePictureUrl: 'https://example.com/profile.png'
    })
  })

  it('reads top-level snake_case avatar image fields', () => {
    const [agent] = extractAgents({
      agents: [
        {
          id: 'agent-1',
          name: 'Grok Bot',
          avatar_data_url: 'data:image/webp;base64,BBBB',
          avatar_url: 'https://example.com/a.png',
          profile_picture_url: 'https://example.com/p.png'
        }
      ]
    })
    expect(agent).toMatchObject({
      avatarDataUrl: 'data:image/webp;base64,BBBB',
      avatarUrl: 'https://example.com/a.png',
      profilePictureUrl: 'https://example.com/p.png'
    })
  })

  it('falls back to nested AvatarLinks fields', () => {
    const [agent] = extractAgents({
      agents: [
        {
          id: 'agent-1',
          name: 'Grok Bot',
          AvatarLinks: {
            avatarDataUrl: 'data:image/png;base64,LINKS',
            avatar_url: 'https://example.com/links.png',
            profilePictureUrl: 'https://example.com/links-profile.png'
          }
        }
      ]
    })
    expect(agent).toMatchObject({
      avatarDataUrl: 'data:image/png;base64,LINKS',
      avatarUrl: 'https://example.com/links.png',
      profilePictureUrl: 'https://example.com/links-profile.png'
    })
  })

  it('reads nested AvatarImage inside AvatarLinks', () => {
    const [agent] = extractAgents({
      agents: [
        {
          id: 'agent-1',
          name: 'Grok Bot',
          avatarLinks: {
            AvatarImage: {
              avatar_data_url: 'data:image/png;base64,IMG',
              avatarUrl: 'https://example.com/img.png',
              profile_picture_url: 'https://example.com/img-profile.png'
            }
          }
        }
      ]
    })
    expect(agent).toMatchObject({
      avatarDataUrl: 'data:image/png;base64,IMG',
      avatarUrl: 'https://example.com/img.png',
      profilePictureUrl: 'https://example.com/img-profile.png'
    })
  })

  it('prefers top-level fields over nested AvatarLinks', () => {
    const [agent] = extractAgents({
      agents: [
        {
          id: 'agent-1',
          name: 'Grok Bot',
          avatar_url: 'https://example.com/top.png',
          AvatarLinks: { avatar_url: 'https://example.com/nested.png' }
        }
      ]
    })
    expect(agent?.avatarUrl).toBe('https://example.com/top.png')
  })

  it('leaves avatar image fields unset when the row has none', () => {
    const [agent] = extractAgents({
      agents: [{ id: 'agent-1', name: 'Grok Bot', avatarShape: 'blob', avatarColor: 'blue' }]
    })
    expect(agent?.avatarDataUrl).toBeUndefined()
    expect(agent?.avatarUrl).toBeUndefined()
    expect(agent?.profilePictureUrl).toBeUndefined()
    expect(agent?.avatarShape).toBe('blob')
  })

  it('ignores empty strings and non-string avatar values', () => {
    const [agent] = extractAgents({
      agents: [
        {
          id: 'agent-1',
          name: 'Grok Bot',
          avatar_url: '',
          avatarDataUrl: 123,
          profilePictureUrl: null,
          AvatarLinks: 'not-an-object'
        }
      ]
    })
    expect(agent?.avatarUrl).toBeUndefined()
    expect(agent?.avatarDataUrl).toBeUndefined()
    expect(agent?.profilePictureUrl).toBeUndefined()
  })
})
