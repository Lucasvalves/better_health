import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  cosineSimilarity,
  SpecialtyKnowledgeBase,
  splitMarkdown,
  type Embedder,
} from '../../src/services/specialtyKnowledgeBase.ts'

const MARKDOWN = `# Especialidades

Introdução sem seção.

## Dermatologia

Pele, cabelo e unhas.

## Regras

### Regra D — Sintomas inespecíficos

Usar Clínico Geral.

---
`

const VOCABULARY = ['pele', 'clinico', 'coracao']

function vectorFor(text: string): number[] {
  const normalized = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
  return VOCABULARY.map((word) => (normalized.includes(word) ? 1 : 0))
}

function fakeEmbedder() {
  const calls = { documents: 0, queries: 0 }
  const embedder: Embedder = {
    embedDocuments: async (texts) => {
      calls.documents += 1
      return texts.map(vectorFor)
    },
    embedQuery: async (text) => {
      calls.queries += 1
      return vectorFor(text)
    },
  }
  return { calls, embedder }
}

describe('specialty knowledge base', () => {
  let directory: string

  before(async () => {
    directory = await mkdtemp(join(tmpdir(), 'rag-'))
    await writeFile(join(directory, 'specialties.md'), MARKDOWN)
    await writeFile(join(directory, 'ignored.txt'), 'pele')
  })

  after(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('splits markdown by section and keeps the parent heading', () => {
    const passages = splitMarkdown('specialties.md', MARKDOWN)

    assert.deepEqual(passages, [
      { source: 'specialties.md', section: 'Dermatologia', content: 'Pele, cabelo e unhas.' },
      {
        source: 'specialties.md',
        section: 'Regras > Regra D — Sintomas inespecíficos',
        content: 'Usar Clínico Geral.',
      },
    ])
  })

  it('computes cosine similarity and handles empty vectors', () => {
    assert.equal(cosineSimilarity([1, 0], [1, 0]), 1)
    assert.equal(cosineSimilarity([1, 0], [0, 1]), 0)
    assert.equal(cosineSimilarity([0, 0], [1, 0]), 0)
  })

  it('returns the most similar passages above the minimum score', async () => {
    const { embedder } = fakeEmbedder()
    const knowledgeBase = new SpecialtyKnowledgeBase({ embedder, directory, topK: 3, minScore: 0.5 })

    const passages = await knowledgeBase.search('Tenho uma irritação na pele')

    assert.deepEqual(passages.map((passage) => passage.section), ['Dermatologia'])
  })

  it('returns nothing when no passage is similar enough', async () => {
    const { embedder } = fakeEmbedder()
    const knowledgeBase = new SpecialtyKnowledgeBase({ embedder, directory, topK: 3, minScore: 0.5 })

    assert.deepEqual(await knowledgeBase.search('dor no coração'), [])
    assert.deepEqual(await knowledgeBase.search('   '), [])
  })

  it('embeds the documents only once', async () => {
    const { calls, embedder } = fakeEmbedder()
    const knowledgeBase = new SpecialtyKnowledgeBase({ embedder, directory, topK: 3, minScore: 0.5 })

    await knowledgeBase.search('pele')
    await knowledgeBase.search('clínico')

    assert.equal(calls.documents, 1)
    assert.equal(calls.queries, 2)
  })

  it('builds the index again after a provider failure', async () => {
    const { calls, embedder } = fakeEmbedder()
    let failed = false
    const flaky: Embedder = {
      ...embedder,
      embedDocuments: async (texts) => {
        if (!failed) {
          failed = true
          throw new Error('rate limited')
        }
        return embedder.embedDocuments(texts)
      },
    }
    const knowledgeBase = new SpecialtyKnowledgeBase({ embedder: flaky, directory, topK: 3, minScore: 0.5 })

    await assert.rejects(knowledgeBase.search('pele'), /rate limited/)
    const passages = await knowledgeBase.search('pele')

    assert.equal(passages.length, 1)
    assert.equal(calls.documents, 1)
  })
})
