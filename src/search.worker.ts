import { normalize, title, type Note } from './core'
let index: { id: string; normal: string; raw: string; tag: string; date: string; kind: string }[] = [],
  aliases = ''
self.onmessage = (e) => {
  const { notes, q, seq } = e.data
  if (notes) {
    aliases = e.data.aliases
    index = notes.map((n: Note) => {
      const raw = [title(n), n.body, n.source, n.tag, n.kind, n.date].join('\n').toLowerCase()
      return { raw, normal: normalize(raw, aliases), id: n.id, tag: n.tag, date: n.date, kind: n.kind }
    })
    return
  }
  const terms: string[] = q.toLowerCase().match(/"[^"]+"|\S+/g) || []
  const test = terms.filter((t) => t.includes(':'))
  const words = terms.filter((t) => !t.includes(':'))
  const phrase = normalize(words.join(' '), aliases)
  const tokens = phrase.split(' ')
  const results = index.filter(
    (n) =>
      test.every((t) => {
        const [k, v] = t.split(':')
        if (k === 'setelah') return n.date >= v
        if (k === 'sebelum') return !!n.date && n.date <= v
        if (k === 'proyek') return n.tag.toLowerCase() === v
        if (k === 'jenis') return n.kind.toLowerCase() === v
        return n.raw.includes(v)
      }) &&
      (words.some((w) => w.startsWith('"'))
        ? words.every((w) => n.raw.includes(w.replaceAll('"', '')))
        : n.normal.includes(phrase) || tokens.every((w) => n.normal.includes(w))),
  )
  results.sort(
    (a, b) => Number(b.raw.includes(q.toLowerCase())) - Number(a.raw.includes(q.toLowerCase())),
  )
  self.postMessage({ seq, ids: results.map((n) => n.id) })
}
