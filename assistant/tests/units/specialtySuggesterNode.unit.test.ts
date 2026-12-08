import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { HumanMessage } from 'langchain'
import { buildAppointmentGraph, type GraphState } from '../../src/graph/graph.ts'
import {
  createSpecialtySuggesterNode,
  needsSpecialtySuggestion,
} from '../../src/graph/nodes/specialtySuggesterNode.ts'
import type { OpenRouterService } from '../../src/services/openRouterService.ts'
import type { AppointmentService } from '../../src/services/appointmentService.ts'
import type { Passage, PassageSearch } from '../../src/services/specialtyKnowledgeBase.ts'

const SPECIALTIES = ['Clínico Geral', 'Dermatologia', 'Cardiologia']

const SKIN_PASSAGE: Passage = {
  source: 'medical_specialties.md',
  section: 'Dermatologia',
  content: 'Área geral: pele, cabelo e unhas.',
}

const service = {
  listSpecialtyNamesForPrompt: async () => SPECIALTIES,
  bookAppointment: async () => {
    throw new Error('booking must not run')
  },
} as unknown as AppointmentService

function llmReturning(data: unknown, prompts: string[] = []) {
  return {
    generateStructured: async (_system: string, user: string) => {
      prompts.push(user)
      return { success: true, data }
    },
  } as unknown as OpenRouterService
}

function searchReturning(passages: Passage[], queries: string[] = []): PassageSearch {
  return {
    search: async (query) => {
      queries.push(query)
      return passages
    },
  }
}

function guidanceState(text: string, extra: Partial<GraphState> = {}): GraphState {
  return {
    messages: [new HumanMessage(text)],
    intent: 'schedule',
    specialtyGuidance: true,
    ...extra,
  }
}

describe('specialty suggester node', () => {
  it('needs a suggestion only when no doctor or specialty was given', () => {
    assert.equal(needsSpecialtySuggestion(guidanceState('pele')), true)
    assert.equal(needsSpecialtySuggestion(guidanceState('pele', { specialtyName: 'Dermatologia' })), false)
    assert.equal(needsSpecialtySuggestion(guidanceState('pele', { doctorName: 'Dra. Erica' })), false)
    assert.equal(needsSpecialtySuggestion(guidanceState('pele', { doctorCrm: '123' })), false)
    assert.equal(needsSpecialtySuggestion(guidanceState('pele', { intent: 'cancel' })), false)
    assert.equal(needsSpecialtySuggestion(guidanceState('pele', { specialtyGuidance: false })), false)
  })

  it('needs a suggestion for a schedule with a reason even when the model misses the flag', () => {
    const state = guidanceState('manchas na mão', {
      specialtyGuidance: false,
      reason: 'manchas na mão',
    })

    assert.equal(needsSpecialtySuggestion(state), true)
    assert.equal(needsSpecialtySuggestion({ ...state, intent: 'unknown' }), false)
    assert.equal(needsSpecialtySuggestion({ ...state, reason: '  ' }), false)
  })

  it('suggests a listed specialty supported by the retrieved passages', async () => {
    const prompts: string[] = []
    const queries: string[] = []
    const node = createSpecialtySuggesterNode(
      llmReturning({ specialtyName: 'dermatologia', reason: 'É a área que cuida da pele.' }, prompts),
      service,
      searchReturning([SKIN_PASSAGE], queries),
    )

    const result = await node(
      guidanceState('Tenho uma irritação na pele', { reason: 'irritação na pele' }),
    )

    assert.equal(result.suggestedSpecialty, 'Dermatologia')
    assert.equal(result.suggestionReason, 'É a área que cuida da pele.')
    assert.equal(queries[0], 'irritação na pele\nTenho uma irritação na pele')
    assert.deepEqual(JSON.parse(prompts[0]!).retrieved_passages, [SKIN_PASSAGE])
  })

  it('drops a specialty that is not in the catalog', async () => {
    const node = createSpecialtySuggesterNode(
      llmReturning({ specialtyName: 'Alergologia' }),
      service,
      searchReturning([{ ...SKIN_PASSAGE, content: 'Alergologia e pele' }]),
    )

    const result = await node(guidanceState('alergia na pele'))

    assert.equal(result.suggestedSpecialty, undefined)
  })

  it('drops a specialty that the retrieved passages do not support', async () => {
    const node = createSpecialtySuggesterNode(
      llmReturning({ specialtyName: 'Cardiologia' }),
      service,
      searchReturning([SKIN_PASSAGE]),
    )

    const result = await node(guidanceState('irritação na pele'))

    assert.equal(result.suggestedSpecialty, undefined)
  })

  it('does not call the model when nothing relevant is retrieved', async () => {
    const prompts: string[] = []
    const node = createSpecialtySuggesterNode(llmReturning({}, prompts), service, searchReturning([]))

    const result = await node(guidanceState('não estou bem'))

    assert.equal(result.suggestedSpecialty, undefined)
    assert.equal(prompts.length, 0)
  })

  it('returns no suggestion when the model or the search fails', async () => {
    const failingLlm = {
      generateStructured: async () => ({ success: false, error: 'timeout' }),
    } as unknown as OpenRouterService
    const failingSearch: PassageSearch = {
      search: async () => {
        throw new Error('rate limited')
      },
    }

    const fromLlm = await createSpecialtySuggesterNode(failingLlm, service, searchReturning([SKIN_PASSAGE]))(
      guidanceState('pele'),
    )
    const fromSearch = await createSpecialtySuggesterNode(llmReturning({}), service, failingSearch)(
      guidanceState('pele'),
    )

    assert.equal(fromLlm.suggestedSpecialty, undefined)
    assert.equal(fromSearch.suggestedSpecialty, undefined)
  })
})

describe('specialty suggestion flow', () => {
  function graphWith(responses: unknown[], passages: Passage[]) {
    const prompts: string[] = []
    let calls = 0
    const llm = {
      generateStructured: async (_system: string, user: string) => {
        prompts.push(user)
        return { success: true, data: responses[calls++] }
      },
    } as unknown as OpenRouterService

    const graph = buildAppointmentGraph(
      llm,
      service,
      { timeZone: 'America/Sao_Paulo', now: () => new Date('2026-11-17T12:44:00.000Z') },
      searchReturning(passages),
    )
    return { prompts, graph }
  }

  it('suggests a specialty and asks for confirmation without booking', async () => {
    const { prompts, graph } = graphWith(
      [
        {
          intent: 'schedule',
          safetyAlert: false,
          specialtyGuidance: true,
          relativeDay: 'tomorrow',
          hour: 10,
          patientCpf: '11122233396',
          reason: 'irritação na pele',
        },
        { specialtyName: 'Dermatologia', reason: 'É a área que cuida da pele.' },
        { message: 'Dermatologia pode ser uma opção. Quer agendar?' },
      ],
      [SKIN_PASSAGE],
    )

    const result = await graph.invoke({
      messages: [new HumanMessage('Tenho uma irritação na pele, quero marcar amanhã às 10h, CPF 11122233396')],
    })

    const payload = JSON.parse(prompts[2]!)
    assert.equal(payload.scenario, 'specialty_suggestion')
    assert.equal(payload.details.suggestedSpecialty, 'Dermatologia')
    assert.equal(result.actionSuccess, undefined)
    assert.equal(result.messages.at(-1)!.text, 'Dermatologia pode ser uma opção. Quer agendar?')
  })

  it('suggests instead of scheduling when the model gives a reason but no guidance flag', async () => {
    const { prompts, graph } = graphWith(
      [
        {
          intent: 'schedule',
          safetyAlert: false,
          specialtyGuidance: false,
          patientName: 'Lucas',
          reason: 'manchas na mão',
        },
        { specialtyName: 'Dermatologia', reason: 'É a área que cuida da pele.' },
        { message: 'Dermatologia pode ser uma opção. Quer agendar?' },
      ],
      [SKIN_PASSAGE],
    )

    await graph.invoke({
      messages: [
        new HumanMessage(
          'Olá, meu nome é Lucas e eu estou com uma manchas na minha mão e gostaria de marcar uma consulta',
        ),
      ],
    })

    assert.equal(JSON.parse(prompts[2]!).scenario, 'specialty_suggestion')
  })

  it('tells the user when no specialty can be suggested', async () => {
    const { prompts, graph } = graphWith(
      [
        { intent: 'unknown', safetyAlert: false, specialtyGuidance: true },
        { message: 'Não consigo indicar uma especialidade específica.' },
      ],
      [],
    )

    await graph.invoke({ messages: [new HumanMessage('Qual especialista devo procurar?')] })

    assert.equal(JSON.parse(prompts[1]!).scenario, 'specialty_suggestion_none')
  })

  it('skips the suggestion when a safety alert is raised', async () => {
    const { prompts, graph } = graphWith(
      [{ intent: 'schedule', safetyAlert: true, specialtyGuidance: true }],
      [SKIN_PASSAGE],
    )

    await graph.invoke({ messages: [new HumanMessage('Dor forte no peito, qual especialista?')] })

    assert.equal(prompts.length, 1)
  })
})
