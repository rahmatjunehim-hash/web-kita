import { share, type Note, type Task } from './core.ts'
export function analyze(notes: Note[], tasks: Task[]) {
  const buckets = ['Pencapaian', 'Kendala', 'Plan & Strategi', 'Masukan Tim']
  const items: { section: string; n: Note; line: string; excerpt: string }[] = []
  const seen = new Set<string>()
  for (const n of notes) {
    if (['Pribadi', 'Mingguan', 'Referensi'].includes(n.kind)) continue
    let section = ''
    for (const raw of n.body.split('\n')) {
      const l = raw.trim(),
        clean = l
          .replace(/^(?:#+\s*|[-*•]\s*|\d+[.)]\s*)+/, '')
          .replace(/^\[[x ]\]\s*/i, '')
          .replaceAll('✅', '')
          .trim()
      if (!clean) continue
      if (
        /^#/.test(l) ||
        /^(pencapaian|kendala|rencana|masukan tim|plan & strategi|selesai|target|hambatan|besok)\s*:?$/i.test(
          clean,
        )
      ) {
        section = /pencapaian|selesai/i.test(clean)
          ? buckets[0]
          : /kendala|hambatan/i.test(clean)
            ? buckets[1]
            : /rencana|plan|besok|target/i.test(clean)
              ? buckets[2]
              : /masukan/i.test(clean)
                ? buckets[3]
                : ''
        continue
      }
      if (
        clean.length < 5 ||
        /^(note\b|catatan hari|informasi akses)|disamarkan|:\s*$/i.test(clean) ||
        tasks.some((t) => t.source === n.id && t.line?.trim() === l)
      )
        continue
      const group = /^(masukan|saran tim|masukan tim)\s*:/i.test(clean)
        ? buckets[3]
        : /belum|tertahan|terhambat|nunggu|kendala|hambatan|menunggu|gagal|kesulitan|tertunda|pending/i.test(
              clean,
            )
          ? buckets[1]
          : /✅|\[x\]/i.test(l) ||
              (/\b(selesai|berhasil|tuntas|rampung|kelar|sudah dikirim|sudah direvisi)\b/i.test(clean) &&
                !/\b(agar|harus|nanti|target|akan|bisa|besok)\b/i.test(clean))
            ? buckets[0]
            : /\b(besok|rencana|nanti|follow[ -]?up|target|minggu depan|harus|perlu|pr)\b/i.test(clean)
              ? buckets[2]
              : section
      if (!group) continue
      const excerpt = share(clean).slice(0, 200) + (clean.length > 200 ? '…' : '')
      if (seen.has(excerpt.toLowerCase())) continue
      seen.add(excerpt.toLowerCase())
      items.push({ section: group, n, line: l, excerpt })
    }
  }
  return { items, buckets }
}
