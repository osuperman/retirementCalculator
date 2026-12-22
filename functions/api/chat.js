import { generateOpenAiRetirementResponse } from '../../server/llmProviders/openai.mjs'
import { allowedOrigin, readLimited, reserveChat, MAX_BYTES } from '../../server/chatPolicy.mjs'

function reply(status,payload,origin) {
  return new Response(status===204 ? null : JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type':'application/json',
      'Cache-Control':'no-store',
      'Vary':'Origin',
      ...(origin ? {
        'Access-Control-Allow-Origin':origin,
        'Access-Control-Allow-Headers':'Authorization, Content-Type',
        'Access-Control-Allow-Methods':'POST',
      } : {}),
    },
  })
}

export function onRequestOptions({request,env}) {
  const origin=allowedOrigin(request,env)
  return origin ? reply(204,null,origin) : reply(403,{error:'Origin denied.'})
}

export async function onRequestPost({request,env}) {
  const origin=allowedOrigin(request,env)
  const fail=(status,error)=>reply(status,{error},origin)
  if (!origin) return fail(403,'Origin denied.')
  if (!env.OPENAI_API_KEY || !env.CHAT_ACCESS_TOKEN || !env.CHAT_QUOTA || (env.LLM_PROVIDER || 'openai')!=='openai') {
    return fail(503,'Private chat is not configured.')
  }
  if (request.headers.get('authorization')!=='Bearer '+env.CHAT_ACCESS_TOKEN) {
    return fail(401,'Enter the private chat access code supplied by the site owner.')
  }
  if (request.headers.get('content-type')?.split(';')[0]!=='application/json') return fail(415,'JSON required.')
  if (Number(request.headers.get('content-length'))>MAX_BYTES) return fail(413,'Request too large.')
  let body
  try {
    body=await readLimited(request.body)
  } catch (error) {
    return fail(error instanceof RangeError ? 413 : 400,'Invalid chat request.')
  }
  if (!body) return fail(400,'Check the question, plan and message length.')
  try {
    if (!await reserveChat(env.CHAT_QUOTA)) return fail(429,'Chat limit reached. Please try later.')
    const result=await generateOpenAiRetirementResponse({
      apiKey:env.OPENAI_API_KEY,model:env.OPENAI_MODEL || 'gpt-5.4-mini',...body,
    })
    return reply(200,result,origin)
  } catch { return fail(503,'Chat service unavailable. Please try later.') }
}
