// JB Nova Scout · voz a texto (Cloudflare Worker + Workers AI Whisper)
// Variable binding requerida: AI  (Workers AI)
const ALLOWED = ['https://jbnovatec.github.io', 'https://jbnovatec.com', 'https://www.jbnovatec.com'];
const PROMPT = 'Reporte de scouting de béisbol. Posiciones: short stop, primera base, segunda base, tercera base, receptor, jardinero central, jardinero izquierdo, jardinero derecho. Términos: exit velo, gap-to-gap, avg, plus, fastball, slider, changeup, curveball, backhand, footwork, home a primera, 60 yardas, showcase, OFP, signable, mph, bate rápido, brazo, poder, velocidad, defensa.';

function b64(buf) {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}

export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '';
    const ok = ALLOWED.includes(o) || o.startsWith('http://localhost') || o.startsWith('http://127.0.0.1');
    const cors = {
      'Access-Control-Allow-Origin': ok ? o : ALLOWED[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return new Response('JB Nova Scout STT', { headers: cors });
    if (o && !ok) return new Response('forbidden', { status: 403, headers: cors });
    const buf = await req.arrayBuffer();
    if (buf.byteLength < 2000) return Response.json({ text: '' }, { headers: cors });
    if (buf.byteLength > 3000000) return new Response('too large', { status: 413, headers: cors });
    try {
      const out = await env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio: b64(buf), language: 'es', initial_prompt: PROMPT });
      return Response.json({ text: (out.text || '').trim() }, { headers: cors });
    } catch (e) {
      return Response.json({ text: '', error: String(e) }, { status: 500, headers: cors });
    }
  }
};
