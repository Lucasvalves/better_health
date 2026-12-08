import {
  getSystemPrompt,
  getUserPromptTemplate,
  MessageSchema,
} from '../../prompts/v1/messageGenerator.ts'
import { SAFETY_ALERT_MESSAGE } from '../../prompts/v1/safetyAlert.ts'
import {
  DEFAULT_TIME_ZONE,
  formatLocalDateTime,
} from '../../services/dateTimeResolver.ts'
import { OpenRouterService } from '../../services/openRouterService.ts'
import type { GraphState } from '../graph.ts'
import { AIMessage } from 'langchain'
import { needsSpecialtySuggestion } from './specialtySuggesterNode.ts'

const UUID_PATTERN =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

function buildSuggestionPrompt(state: GraphState): string {
  return getUserPromptTemplate({
    scenario: state.suggestedSpecialty
      ? 'specialty_suggestion'
      : 'specialty_suggestion_none',
    details: {
      suggestedSpecialty: state.suggestedSpecialty,
      suggestionReason: state.suggestionReason,
      patientName: state.patientName,
    },
  })
}

function buildActionPrompt(state: GraphState, timeZone: string): string {
  const hasSucceeded = state.actionSuccess ? 'success' : 'error'
  const scenario =
    state.intent && state.intent !== 'unknown'
      ? `${state.intent}_${hasSucceeded}`
      : 'unknown'
  const confirmed = state.appointmentData as { date?: string } | undefined
  const when = confirmed?.date ?? state.datetime
  const details = {
    doctorName: state.doctorName,
    datetime: when ? formatLocalDateTime(when, timeZone) : undefined,
    patientName: state.patientName,
    ...(state.actionSuccess
      ? {}
      : {
          error: state.actionError ?? state.error,
          missingFields: state.missingFields,
          doctorOptions: state.doctorOptions,
        }),
  }

  return getUserPromptTemplate({ scenario, details })
}

export function createMessageGeneratorNode(
  llmClient: OpenRouterService,
  timeZone: string = DEFAULT_TIME_ZONE,
) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    if (state.safetyAlert) {
      return {
        messages: [...state.messages, new AIMessage(SAFETY_ALERT_MESSAGE)],
      }
    }

    try {
      const systemPrompt = getSystemPrompt()
      const userPrompt = needsSpecialtySuggestion(state)
        ? buildSuggestionPrompt(state)
        : buildActionPrompt(state, timeZone)

      const result = await llmClient.generateStructured(
        systemPrompt,
        userPrompt,
        MessageSchema,
      )

      if (
        result.error ||
        !result.data?.message ||
        UUID_PATTERN.test(result.data.message)
      ) {
        return {
          messages: [
            ...state.messages,
            new AIMessage(
              'Desculpe, não consegui gerar a resposta agora. Tente novamente.',
            ),
          ],
        }
      }

      return {
        messages: [...state.messages, new AIMessage(result.data.message)],
      }
    } catch {
      return {
        messages: [
          ...state.messages,
          new AIMessage(
            'Ocorreu um erro ao processar sua solicitação. Tente novamente.',
          ),
        ],
      }
    }
  }
}
