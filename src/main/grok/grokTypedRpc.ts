/**
 * Typed helpers for the GrokBotService methods added after 0.79.3 (v1.7.0, 664 RPCs).
 *
 * The v1.7.0 extraction lists method names only, so each helper fixes the method
 * name and the one identifier we can rely on (`agent_id`, as in the 0.79.3
 * helpers) and forwards everything else untouched through `extra`. Field names
 * inside `extra` are snake_case wire names, same as `GrokConnectClient.unary`.
 *
 * Mutating Admin* methods are deliberately not wrapped here; the read-only
 * subset below is a representative slice. Anything else still goes through the
 * generic `call` op.
 */

import type { GrokConnectClient } from './connectClient'
import { isGrokBotMethod, type GrokBotMethodName } from './grokMethodNames'

type Extra = Record<string, unknown>
type Res = Record<string, unknown>
type Unary = Pick<GrokConnectClient, 'unary'>

interface AgentReq {
  agentId: string
  extra?: Extra
}

export function createGrokTypedRpc(client: Unary) {
  const send = (method: GrokBotMethodName, body: Extra, signal?: AbortSignal) => {
    if (!isGrokBotMethod(method)) throw new Error(`Unknown GrokBotService method: ${method}`)
    return client.unary<Extra, Res>(method, body, 'grokbot', signal)
  }
  const forAgent = (method: GrokBotMethodName) => (req: AgentReq, signal?: AbortSignal) =>
    send(method, { ...(req.extra ?? {}), agent_id: req.agentId }, signal)
  const plain = (method: GrokBotMethodName) => (extra: Extra = {}, signal?: AbortSignal) =>
    send(method, extra, signal)

  return {
    avatar: {
      getClipUrls: forAgent('GetGrokBotAgentAvatarClipUrls'),
      startAnimation: forAgent('StartGrokBotAvatarAnimation')
    },
    sharing: {
      shareAgent: forAgent('ShareGrokBotAgent'),
      shareAgentInPlace: forAgent('ShareGrokBotAgentInPlace'),
      getInPlaceShareStatus: forAgent('GetGrokBotAgentInPlaceShareStatus'),
      getTeamAgentSharedState: forAgent('GetGrokBotTeamAgentSharedState'),
      updateSlackSharing: forAgent('UpdateGrokBotAgentSlackSharing'),
      shareTemplate: plain('ShareGrokBotTemplate'),
      getConnectorSharedSpaceAllowlist: plain('GetGrokBotConnectorSharedSpaceAllowlist'),
      updateConnectorSharedSpaceAllowlist: plain('UpdateGrokBotConnectorSharedSpaceAllowlist')
    },
    /** User-computer bridge and the attachment-upload steps not covered by `uploadAttachment`. */
    computerUpload: {
      listUserComputers: plain('ListGrokBotUserComputers'),
      issueUserComputerCredential: plain('IssueGrokBotUserComputerCredential'),
      pollUserComputerRequests: plain('PollGrokBotUserComputerRequests'),
      submitUserComputerResponses: plain('SubmitGrokBotUserComputerResponses'),
      withdrawUserComputerPresence: plain('WithdrawGrokBotUserComputerPresence'),
      abortAttachmentUpload: plain('AbortGrokBotAttachmentUpload'),
      uploadAgentAttachmentChunk: forAgent('UploadGrokBotAgentAttachmentChunk')
    },
    /** Read-only Admin* subset. */
    admin: {
      listTeamAgents: plain('AdminListGrokBotTeamAgents'),
      listLiveTeamAgents: plain('AdminListTeamLiveGrokBotAgents'),
      getAgentDefinition: forAgent('AdminGetGrokBotAgentDefinition'),
      getAgentResources: forAgent('AdminGetGrokBotAgentResources'),
      listAgentAccessGrants: plain('AdminListGrokBotAgentAccessGrants'),
      listSessionBoxes: plain('AdminListGrokBotSessionBoxes'),
      getSessionBox: plain('AdminGetGrokBotSessionBox'),
      listEmailInboxes: plain('AdminListGrokBotEmailInboxes'),
      getEmailLimits: plain('AdminGetGrokBotEmailLimits'),
      listAccountMigrations: plain('AdminListGrokBotAccountMigrations')
    }
  }
}

export type GrokTypedRpc = ReturnType<typeof createGrokTypedRpc>
