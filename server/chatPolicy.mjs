import { chatPath } from '../src/finance/chatFields.js'

export const MAX_BYTES=32768
const safeValue=value=>Number.isFinite(value) || typeof value==='boolean'
const summaryKeys=['portfolioAtEnd','totalTaxesPaid','totalUnmetCashFlow','calculationValid','depleted']
const record=value=>value && typeof value==='object' && !Array.isArray(value)

// Reconstruct the outbound body server-side. Never relay arbitrary fields.
export function chatBody(raw) {
  if (typeof raw?.question!=='string' || !raw.question.trim() || raw.question.length>1500) return null
  const {profile,messages=[]}=raw
  if (!['single','couple'].includes(profile?.mode) || !record(profile.inputs) || !record(profile.summary)) return null
  if (!Array.isArray(messages) || messages.length>4 ||
    messages.some(m=>!['user','assistant'].includes(m?.role) || typeof m.content!=='string' || m.content.length>1500)) return null
  const entries=Object.entries(profile.inputs)
  if (!entries.length || entries.some(([key,value])=>!chatPath(profile.mode,key) || !safeValue(value))) return null
  const summary=Object.fromEntries(Object.entries(profile.summary).filter(([key,value])=>summaryKeys.includes(key) && safeValue(value)))
  return {question:raw.question.trim(),messages:messages.map(({role,content})=>({role,content})),
    profile:{inputs:profile.inputs,summary,mode:profile.mode}}
}

export function allowedOrigin(request,env) {
  const origin=request.headers.get('origin')
  if (!origin) return null
  const same=new URL(request.url).origin
  return origin===same || origin===env.CHAT_ORIGIN ? origin : null
}

export async function readLimited(stream) {
  if (!stream) return null
  let bytes=0, text=''
  const decoder=new TextDecoder()
  for await (const chunk of stream) {
    bytes+=chunk.byteLength
    if (bytes>MAX_BYTES) throw new RangeError('Request too large')
    text+=decoder.decode(chunk,{stream:true})
  }
  return chatBody(JSON.parse(text+decoder.decode()))
}

// A single shared, atomic counter per interval limits spend across all regions.
// The two rows are reused and contain no user/network identifiers.
export async function reserveChat(db,now=Date.now()) {
  for (const [bucket,interval,limit] of [['minute',60000,6],['day',86400000,100]]) {
    const result=await db.prepare(`INSERT INTO chat_quota(bucket,period,uses) VALUES (?, ?, 1)
      ON CONFLICT(bucket) DO UPDATE SET period=excluded.period,
      uses=CASE WHEN period=excluded.period THEN uses+1 ELSE 1 END
      WHERE period < excluded.period OR (period=excluded.period AND uses < ?)
      RETURNING uses`).bind(bucket,Math.floor(now/interval),limit).first()
    if (!result) return false
  }
  return true
}
