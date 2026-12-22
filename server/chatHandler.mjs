import { generateOpenAiRetirementResponse } from './llmProviders/openai.mjs'
import { readLimited, MAX_BYTES } from './chatPolicy.mjs'

let minute=0
let requests=0

export async function handleChatRequest(req,res,config) {
  const send=(status,payload)=>{
    res.statusCode=status
    res.setHeader('Content-Type','application/json')
    res.setHeader('Cache-Control','no-store')
    res.end(JSON.stringify(payload))
  }
  const fail=(status,error)=>send(status,{error})
  if (req.method!=='POST') return fail(405,'Only POST is supported.')
  const host=req.headers.host
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
      req.headers.origin!==(req.socket.encrypted ? 'https://' : 'http://')+host) return fail(403,'Local origin required.')
  if (!config.openaiApiKey || config.provider!=='openai') return fail(503,'Chat is not configured.')
  if (req.headers['content-type']?.split(';')[0]!=='application/json') return fail(415,'JSON required.')
  if (Number(req.headers['content-length'])>MAX_BYTES) return fail(413,'Request too large.')
  let body
  try {
    body=await readLimited(req.iterator({destroyOnReturn:false}))
  } catch (error) {
    return fail(error instanceof RangeError ? 413 : 400,'Invalid chat request.')
  }
  if (!body) return fail(400,'Check the question, plan and message length.')
  const now=Math.floor(Date.now()/60000)
  if (now!==minute) { minute=now; requests=0 }
  if (++requests>6) return fail(429,'Chat limit reached. Please try later.')
  try {
    const result=await generateOpenAiRetirementResponse({
      apiKey:config.openaiApiKey,model:config.openaiModel,...body,
    })
    send(200,result)
  } catch { fail(503,'Chat service unavailable. Please try later.') }
}
