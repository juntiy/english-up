// GPC 掌握度模型（改进清单 ⑤）与字母助记渐隐（⑥）的前端实现。
// 与 kids-week1/data/gpc_mastery.py、mnemonic-fade-rules.json 同源同公式。
// 数据文件由 data/build_mnemonics.py --sync 同步到 docs/.vitepress/theme/data/。
import scope from '../data/gpc-scope.json'
import fadeRules from '../data/mnemonic-fade-rules.json'
import mnemonics from '../data/letter-mnemonics.json'
import pool from '../data/drill-pool.json'
import { useProgress } from './useProgress'

export interface GpcStat {
  g: string
  p: string
  w: number
  seen: number
  correct: number
  wrong: number
  streak: number
  lastSeen: string | null
  lastWrong: string | null
  mastery: number
  status: 'learning' | 'fading' | 'mastered'
  fade: number
}

export interface Attribution {
  word: string
  quality: number
  week: number
  date: string
  parts: string[]
  primary: string | null
  reason: string
}

export interface GpcMasteryState {
  version: number
  lastWeek: number
  gpc: Record<string, GpcStat>
  history: Attribution[]
}

export interface DrillCard { word: string; type: string; family: string; parts: string[]; minWeek: number }

const GPC: Record<string, { p: string; w: number }> = {}
for (const r of scope.gpc) GPC[r.g] = { p: r.p, w: r.w }
const PLAIN = Object.keys(GPC).filter((g) => !g.includes('_')).sort((a, b) => b.length - a.length)
const STEPS = fadeRules.steps
const MNS: Record<string, typeof mnemonics.items[number]> = {}
for (const it of mnemonics.items) MNS[it.g] = it

function today(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 与 check_decodability.graphemes 一致：最长匹配切字素 + magic e 的 split digraph */
export function graphemesOf(word: string): string[] {
  const w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (!w) return []
  if (w.length > 3 && w.endsWith('e') && 'aeiou'.includes(w[w.length - 3]) &&
      !'aeiou'.includes(w[w.length - 2])) {
    const split = w[w.length - 3] + '_e'
    if (GPC[split]) return [...tokenize(w.slice(0, -3)), split, ...tokenize(w[w.length - 2])]
  }
  return tokenize(w)
}

function tokenize(s: string): string[] {
  const out: string[] = []
  let i = 0
  while (i < s.length) {
    let hit = ''
    for (const g of PLAIN) {
      if (s.startsWith(g, i)) { hit = g; break }
    }
    if (hit) { out.push(hit); i += hit.length } else { out.push('?' + s[i]); i += 1 }
  }
  return out
}

export function newStat(g: string): GpcStat {
  return { g, p: GPC[g].p, w: GPC[g].w, seen: 0, correct: 0, wrong: 0, streak: 0,
           lastSeen: null, lastWrong: null, mastery: 0, status: 'learning', fade: 1 }
}

/** 公式：0.6*(correct+1)/(attempts+2) + 0.4*min(streak,5)/5；连对不足不许完全淡出 */
export function recomputeGpc(s: GpcStat): GpcStat {
  const a = s.correct + s.wrong
  s.mastery = 0.6 * (s.correct + 1) / (a + 2) + 0.4 * Math.min(s.streak, 5) / 5
  let step = STEPS.find((x) => s.mastery >= x.min && s.mastery < x.max) || STEPS[STEPS.length - 1]
  if (step.id === 'mastered' && (s.streak < 3 || a < 4)) step = STEPS[2]
  if (a < 2) step = STEPS[0]
  s.status = step.id as GpcStat['status']
  s.fade = step.opacity
  return s
}

export function defaultGpcMastery(): GpcMasteryState {
  return { version: 1, lastWeek: 1, gpc: {}, history: [] }
}

export function useGpcMastery() {
  const { state, persist } = useProgress()

  function ensure(): GpcMasteryState {
    if (!state.value.gpcMastery) state.value.gpcMastery = defaultGpcMastery()
    return state.value.gpcMastery!
  }

  /** 一次整词复习 → 字素级归因。答错只把主因记到一个字素，其余仅计曝光。 */
  function observe(word: string, quality: number, week: number, note = ''): Attribution {
    const gm = ensure()
    const parts = graphemesOf(word).filter((g) => GPC[g] && GPC[g].w <= week)
    const date = today()
    let primary: string | null = null
    let reason: string

    for (const g of parts) {
      const s = (gm.gpc[g] ||= newStat(g))
      s.seen += 1
      s.lastSeen = date
    }
    if (quality >= 3) {
      for (const g of parts) { gm.gpc[g].correct += 1; gm.gpc[g].streak += 1 }
      reason = `答对，词内 ${parts.length} 个字素各记 1 次正确`
    } else {
      primary = parts.reduce<string | null>((best, g) => {
        if (!best) return g
        const a = gm.gpc[g], b = gm.gpc[best]
        return (GPC[g].w > GPC[best].w || (GPC[g].w === GPC[best].w && a.mastery < b.mastery)) ? g : best
      }, null)
      for (const g of parts) {
        const s = gm.gpc[g]
        if (g === primary) { s.wrong += 1; s.streak = 0; s.lastWrong = date }
      }
      reason = primary
        ? `答错，主因归到 ${primary}（${GPC[primary].p}，第 ${GPC[primary].w} 周引入）；其余字素只记曝光`
        : '答错，但词内没有已学字素可归因'
    }
    for (const g of parts) recomputeGpc(gm.gpc[g])
    gm.lastWeek = Math.max(gm.lastWeek, week)
    const attr: Attribution = { word: word.toLowerCase(), quality, week, date, parts, primary, reason, note }
    gm.history.push(attr)
    persist()
    return attr
  }

  function statOf(g: string): GpcStat { return ensure().gpc[g] || newStat(g) }
  function fadeOf(g: string): number { return statOf(g).fade }
  function mnemonicOf(g: string) { return MNS[g] }

  function weakGpcs(week: number, limit = 4): GpcStat[] {
    return Object.keys(GPC).filter((g) => GPC[g].w <= week)
      .map((g) => statOf(g))
      .sort((a, b) => (a.mastery - b.mastery) || (b.wrong - a.wrong) || (GPC[b.g].w - GPC[a.g].w))
      .slice(0, limit)
  }

  /** 按薄弱字素推具体复习卡，且保证每个词只含当周已学 GPC */
  function recommend(week: number, limit = 3, perGpc = 3) {
    const cards = (pool.items as DrillCard[]).filter((x) => x.minWeek <= week)
    return weakGpcs(week, limit).map((s) => {
      const cands = cards.filter((x) => x.parts.includes(s.g))
        .sort((a, b) => (a.type === 'pseudo' ? 1 : 0) - (b.type === 'pseudo' ? 1 : 0) ||
                        a.word.length - b.word.length)
      return { g: s.g, p: s.p, mastery: s.mastery, status: s.status, fade: s.fade,
               cards: cands.slice(0, perGpc) }
    })
  }

  return { state, ensure, observe, statOf, fadeOf, mnemonicOf, weakGpcs, recommend,
           graphemesOf, recomputeGpc, defaultGpcMastery }
}
