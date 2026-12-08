const CRM_PATTERN =
  /\bcrm(?![a-z])\s*(?:n[º°o.]*\s*)?:?\s*(\d{3,7}(?:\s*[-/]\s*[a-z]{2}\b)?)/i

export function findCrmInText(text: string): string | undefined {
  const match = text.match(CRM_PATTERN)
  return match ? match[1]!.replace(/\s+/g, '').toUpperCase() : undefined
}
