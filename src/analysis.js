export const levels = ['low', 'medium', 'high', 'critical']
export const types = ['phishing','impersonation','financial_fraud','marketplace_scam','fake_prize','romance_scam','job_scam','investment_scam','malware','other','unknown']
export function riskLevel(score) { return score < 25 ? 'low' : score < 50 ? 'medium' : score < 75 ? 'high' : 'critical' }
export function validateAnalysis(a) {
  if (!a || !Number.isInteger(a.risk_score) || a.risk_score < 0 || a.risk_score > 100 || a.risk_level !== riskLevel(a.risk_score) || !types.includes(a.scam_type) || !['low','medium','high'].includes(a.confidence)) throw new Error('Respuesta de análisis inválida')
  for (const key of ['summary','explanation']) if (typeof a[key] !== 'string' || !a[key].trim() || a[key].length > 6000) throw new Error('Respuesta de análisis inválida')
  if (!Array.isArray(a.signals) || a.signals.length > 15 || a.signals.some(s => !s || typeof s.name !== 'string' || !s.name || s.name.length > 300 || typeof s.evidence !== 'string' || !s.evidence || s.evidence.length > 2000 || !['low','medium','high'].includes(s.severity))) throw new Error('Señales inválidas')
  if (!Array.isArray(a.recommendations) || !a.recommendations.length || a.recommendations.length > 10 || a.recommendations.some(r => typeof r !== 'string' || !r.trim() || r.length > 2000)) throw new Error('Recomendaciones inválidas')
  return a
}

// Model evidence must be an actual excerpt, not an invented characteristic.
export function groundEvidence(analysis, message) {
  const normalize = text => text.toLocaleLowerCase('es').replace(/\s+/g,' ').trim()
  const unquote = text => text.trim().replace(/^["“”«»']|["“”«»']$/g,'').trim()
  const source = normalize(message)
  const signals = analysis.signals.map(signal=>({...signal,evidence:unquote(signal.evidence)})).filter(signal => signal.evidence && source.includes(normalize(signal.evidence)))
  if (analysis.risk_score >= 50 && !signals.length) throw new Error('No grounded evidence for high risk')
  return {...analysis,signals}
}

export function normalizeModelAnalysis(value) {
  // The score thresholds belong to the application; the model's label may drift.
  if (!value || !Number.isInteger(value.risk_score) || value.risk_score<0 || value.risk_score>100 || !levels.includes(value.risk_level)) throw new Error('Invalid model score')
  return validateAnalysis({...value,risk_level:riskLevel(value.risk_score)})
}
