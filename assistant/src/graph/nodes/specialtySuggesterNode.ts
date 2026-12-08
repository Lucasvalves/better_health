import {
  getSystemPrompt,
  getUserPromptTemplate,
  SpecialtySuggestionSchema,
} from '../../prompts/v1/specialtySuggestion.ts'
import { AppointmentService } from '../../services/appointmentService.ts'
import { OpenRouterService } from '../../services/openRouterService.ts'
import type {
  Passage,
  PassageSearch,
} from '../../services/specialtyKnowledgeBase.ts'
import { pickListedSpecialty } from '../../services/specialtyMatcher.ts'
import type { GraphState } from '../graph.ts'

const NO_SUGGESTION: Partial<GraphState> = {
  suggestedSpecialty: undefined,
  suggestionReason: undefined,
}

export function needsSpecialtySuggestion(state: GraphState): boolean {
  if (
    state.intent === 'cancel' ||
    state.doctorName ||
    state.doctorCrm ||
    state.specialtyName
  ) {
    return false
  }

  return Boolean(
    state.specialtyGuidance ||
      (state.intent === 'schedule' && state.reason?.trim()),
  )
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

function isSupportedByPassages(specialty: string, passages: Passage[]): boolean {
  const wanted = normalize(specialty)
  return passages.some((passage) =>
    normalize(`${passage.section}\n${passage.content}`).includes(wanted),
  )
}

function buildQuery(state: GraphState): string {
  const input = state.messages.at(-1)!.text
  return [...new Set([state.reason, input].filter(Boolean))].join('\n')
}

export function createSpecialtySuggesterNode(
  llmClient: OpenRouterService,
  appointmentService: AppointmentService,
  knowledgeBase: PassageSearch,
) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    try {
      const query = buildQuery(state)
      const [specialties, passages] = await Promise.all([
        appointmentService.listSpecialtyNamesForPrompt(),
        knowledgeBase.search(query),
      ])

      if (passages.length === 0) {
        return NO_SUGGESTION
      }

      const result = await llmClient.generateStructured(
        getSystemPrompt(specialties),
        getUserPromptTemplate(query, passages),
        SpecialtySuggestionSchema,
      )

      if (!result.success || !result.data) {
        return NO_SUGGESTION
      }

      const specialty = pickListedSpecialty(result.data.specialtyName, specialties)
      if (!specialty || !isSupportedByPassages(specialty, passages)) {
        return NO_SUGGESTION
      }

      return {
        suggestedSpecialty: specialty,
        suggestionReason: result.data.reason?.trim() || undefined,
      }
    } catch {
      return NO_SUGGESTION
    }
  }
}
