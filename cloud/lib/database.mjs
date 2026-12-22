export async function dbCall(method = 'GET', body, head = false, access = process.env.JOURNAL_EDGE_KEY) {
  const url = process.env.SUPABASE_URL,
    anon = process.env.SUPABASE_ANON_KEY
  if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url) || !anon || !access)
    throw Error('Missing configuration')
  return fetch(url + '/functions/v1/journal-gateway' + (head ? '?head=1' : ''), {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + anon,
      apikey: anon,
      'x-iseeyou-key': access,
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(17500),
  })
}
