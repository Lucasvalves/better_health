import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

export type Passage = {
  source: string
  section: string
  content: string
}

export type Embedder = {
  embedDocuments(texts: string[]): Promise<number[][]>
  embedQuery(text: string): Promise<number[]>
}

export type PassageSearch = {
  search(query: string): Promise<Passage[]>
}

type IndexedPassage = Passage & { vector: number[] }

const HEADING_PATTERN = /^(#{2,3})\s+(.+)$/

export function splitMarkdown(source: string, markdown: string): Passage[] {
  const passages: Passage[] = []
  let parent = ''
  let section = ''
  let lines: string[] = []

  const flush = () => {
    const content = lines.join('\n').replace(/^-{3,}$/gm, '').trim()
    if (section && content) {
      passages.push({ source, section, content })
    }
    lines = []
  }

  for (const line of markdown.split('\n')) {
    const heading = line.match(HEADING_PATTERN)
    if (!heading) {
      lines.push(line)
      continue
    }

    flush()
    const [, level, title] = heading
    if (level === '##') {
      parent = title!.trim()
      section = parent
    } else {
      section = `${parent} > ${title!.trim()}`
    }
  }

  flush()
  return passages
}

export function cosineSimilarity(left: number[], right: number[]): number {
  let dot = 0
  let leftNorm = 0
  let rightNorm = 0

  for (let index = 0; index < left.length; index++) {
    dot += left[index]! * right[index]!
    leftNorm += left[index]! ** 2
    rightNorm += right[index]! ** 2
  }

  if (leftNorm === 0 || rightNorm === 0) {
    return 0
  }

  return dot / (Math.sqrt(leftNorm) * Math.sqrt(rightNorm))
}

export class SpecialtyKnowledgeBase implements PassageSearch {
  private readonly embedder: Embedder
  private readonly directory: string
  private readonly topK: number
  private readonly minScore: number
  private index?: Promise<IndexedPassage[]>

  constructor(options: {
    embedder: Embedder
    directory: string
    topK: number
    minScore: number
  }) {
    this.embedder = options.embedder
    this.directory = options.directory
    this.topK = options.topK
    this.minScore = options.minScore
  }

  async search(query: string): Promise<Passage[]> {
    const text = query.trim()
    if (!text) {
      return []
    }

    const [index, queryVector] = await Promise.all([
      this.loadIndex(),
      this.embedder.embedQuery(text),
    ])

    return index
      .map(({ vector, ...passage }) => ({
        passage,
        score: cosineSimilarity(queryVector, vector),
      }))
      .filter(({ score }) => score >= this.minScore)
      .sort((left, right) => right.score - left.score)
      .slice(0, this.topK)
      .map(({ passage }) => passage)
  }

  private loadIndex(): Promise<IndexedPassage[]> {
    this.index ??= this.buildIndex().catch((error) => {
      this.index = undefined
      throw error
    })
    return this.index
  }

  private async buildIndex(): Promise<IndexedPassage[]> {
    const files = (await readdir(this.directory))
      .filter((file) => file.endsWith('.md'))
      .sort()

    const passages: Passage[] = []
    for (const file of files) {
      const markdown = await readFile(join(this.directory, file), 'utf8')
      passages.push(...splitMarkdown(file, markdown))
    }

    if (passages.length === 0) {
      return []
    }

    const vectors = await this.embedder.embedDocuments(
      passages.map((passage) => `${passage.section}\n${passage.content}`),
    )

    if (vectors.length !== passages.length) {
      throw new Error('Embedding provider returned an unexpected number of vectors')
    }

    return passages.map((passage, index) => ({
      ...passage,
      vector: vectors[index]!,
    }))
  }
}
