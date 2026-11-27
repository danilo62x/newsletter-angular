import { PLANS } from './mock'
import type {
  AbVariant,
  Automation,
  Block,
  Campaign,
  CampaignPerformance,
  CampaignRates,
  CampaignStatus,
  GrowthPoint,
  HourStat,
  LinkClick,
  Plan,
  Segment,
  SegmentCondition,
  SeriesPoint,
  SubStatus,
  Subscriber,
} from './types'

// ---- Lookups ------------------------------------------------------------

export function campaignById(list: Campaign[], id: number): Campaign | undefined {
  return list.find((c) => c.id === id)
}

export function campaignBySlug(list: Campaign[], slug: string): Campaign | undefined {
  return list.find((c) => c.slug === slug)
}

export function subscriberById(list: Subscriber[], id: number): Subscriber | undefined {
  return list.find((s) => s.id === id)
}

export function segmentById(list: Segment[], id: number | null): Segment | undefined {
  if (id === null) return undefined
  return list.find((s) => s.id === id)
}

export function automationById(list: Automation[], id: number): Automation | undefined {
  return list.find((a) => a.id === id)
}

/** Slug simples, usado no editor e nos endereços das edições. */
export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

// ---- Taxas: sempre derivadas, nunca gravadas ----------------------------

/** Divisão segura: `null` quando não há denominador (rascunho, por exemplo). */
function ratio(part: number, total: number): number | null {
  if (!total || total <= 0) return null
  return part / total
}

/**
 * Todas as taxas de uma campanha.
 * Campanha que ainda não foi enviada não tem taxa — devolve `null` em tudo,
 * e a interface mostra "—" em vez de 0%.
 */
export function rates(c: Campaign): CampaignRates {
  if (c.status !== 'enviada' || c.sent <= 0) {
    return { openRate: null, clickRate: null, ctor: null, unsubRate: null, bounceRate: null }
  }
  return {
    openRate: ratio(c.opened, c.sent),
    clickRate: ratio(c.clicked, c.sent),
    ctor: ratio(c.clicked, c.opened),
    unsubRate: ratio(c.unsubscribed, c.sent),
    bounceRate: ratio(c.bounced, c.sent),
  }
}

/** Formata uma taxa como porcentagem; `null` vira o travessão. */
export function formatRate(value: number | null, lang = 'pt-BR', digits = 1): string {
  if (value === null) return '—'
  return new Intl.NumberFormat(lang === 'pt-BR' ? 'pt-BR' : lang === 'es' ? 'es-ES' : 'en-US', {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

/** Agendada com data no passado — estado derivado, não gravado. */
export function isLate(c: Campaign): boolean {
  return c.status === 'agendada' && c.scheduledAt !== null && new Date(c.scheduledAt).getTime() < Date.now()
}

// ---- Listas de campanhas ------------------------------------------------

const bySentDesc = (a: Campaign, b: Campaign) =>
  new Date(b.sentAt ?? b.scheduledAt ?? 0).getTime() - new Date(a.sentAt ?? a.scheduledAt ?? 0).getTime()

/** Edições publicadas — é o que o site público mostra. */
export function publishedCampaigns(list: Campaign[]): Campaign[] {
  return list.filter((c) => c.status === 'enviada' && c.sentAt !== null).sort(bySentDesc)
}

export function campaignsByStatus(list: Campaign[], status: CampaignStatus): Campaign[] {
  return list.filter((c) => c.status === status).sort(bySentDesc)
}

export function countByStatus(list: Campaign[], status: CampaignStatus): number {
  return list.filter((c) => c.status === status).length
}

export function scheduledCampaigns(list: Campaign[]): Campaign[] {
  return list
    .filter((c) => c.status === 'agendada')
    .sort((a, b) => new Date(a.scheduledAt ?? 0).getTime() - new Date(b.scheduledAt ?? 0).getTime())
}

export function lateCampaigns(list: Campaign[]): Campaign[] {
  return list.filter(isLate)
}

/** Séries usadas nas edições (para o filtro do arquivo). */
export function allSeries(list: Campaign[]): string[] {
  return [...new Set(list.map((c) => c.series).filter((s): s is string => Boolean(s)))].sort((a, b) =>
    a.localeCompare(b)
  )
}

export function allCampaignTags(list: Campaign[]): string[] {
  return [...new Set(list.flatMap((c) => c.tags))].sort((a, b) => a.localeCompare(b))
}

export interface MonthGroup {
  key: string
  year: number
  month: number
  items: Campaign[]
}

/** Edições agrupadas por mês de envio, do mais recente para o mais antigo. */
export function groupByMonth(list: Campaign[]): MonthGroup[] {
  const map = new Map<string, MonthGroup>()
  for (const c of list) {
    if (!c.sentAt) continue
    const d = new Date(c.sentAt)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    if (!map.has(key)) {
      map.set(key, { key, year: d.getFullYear(), month: d.getMonth(), items: [] })
    }
    map.get(key)!.items.push(c)
  }
  return [...map.values()].sort((a, b) => b.key.localeCompare(a.key))
}

/** Edições da mesma série (ou com tag em comum), fora a atual. */
export function relatedCampaigns(list: Campaign[], current: Campaign, limit = 3): Campaign[] {
  const published = publishedCampaigns(list).filter((c) => c.id !== current.id)
  const score = (c: Campaign) =>
    (c.series && c.series === current.series ? 10 : 0) + c.tags.filter((t) => current.tags.includes(t)).length
  return published
    .map((c) => ({ c, s: score(c) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.c)
}

// ---- Corpo em blocos ----------------------------------------------------

export function blockWords(blocks: Block[]): number {
  return blocks.reduce((total, b) => {
    const text = [b.text ?? '', b.label ?? '', ...(b.items ?? [])].join(' ')
    return total + text.split(/\s+/).filter(Boolean).length
  }, 0)
}

/** Tempo de leitura da edição, a 200 palavras por minuto. */
export function readingMinutes(blocks: Block[]): number {
  return Math.max(1, Math.round(blockWords(blocks) / 200))
}

/** Primeiro parágrafo (cortado) — usado como resumo nos cartões. */
export function excerptFromBlocks(blocks: Block[], max = 160): string {
  const first = blocks.find((b) => b.type === 'paragraph' && (b.text ?? '').trim().length > 0)
  const text = (first?.text ?? '').trim()
  if (text.length <= max) return text
  return text.slice(0, max).replace(/\s+\S*$/, '') + '…'
}

/** Todos os links clicáveis do corpo (blocos `link` e `button`). */
export function bodyLinks(blocks: Block[]): { href: string; label: string }[] {
  return blocks
    .filter((b) => (b.type === 'link' || b.type === 'button') && b.href)
    .map((b) => ({ href: b.href!, label: b.label ?? b.href! }))
}

// ---- Assinantes ---------------------------------------------------------

export function subscribersByStatus(list: Subscriber[], status: SubStatus): Subscriber[] {
  return list.filter((s) => s.status === status)
}

export function activeSubscribers(list: Subscriber[]): Subscriber[] {
  return list.filter((s) => s.status === 'ativo')
}

export function payingSubscribers(list: Subscriber[]): Subscriber[] {
  return list.filter((s) => s.status === 'ativo' && s.plan !== 'gratis')
}

export function countByPlan(list: Subscriber[], plan: Plan): number {
  return list.filter((s) => s.plan === plan).length
}

export function allSubscriberTags(list: Subscriber[]): string[] {
  return [...new Set(list.flatMap((s) => s.tags))].sort((a, b) => a.localeCompare(b))
}

/** Receita recorrente mensal: mensalidade cheia + anuidade dividida por 12. */
export function monthlyRevenue(list: Subscriber[]): number {
  const price = (plan: Plan) => PLANS.find((p) => p.id === plan)?.price ?? 0
  return list
    .filter((s) => s.status === 'ativo')
    .reduce((total, s) => {
      if (s.plan === 'mensal') return total + price('mensal')
      if (s.plan === 'anual') return total + price('anual') / 12
      return total
    }, 0)
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0)
}

function inSameMonth(iso: string | null, ref: Date): boolean {
  if (!iso) return false
  const d = new Date(iso)
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth()
}

/** Inscrições do mês corrente. */
export function joinedThisMonth(list: Subscriber[]): number {
  const now = new Date()
  return list.filter((s) => inSameMonth(s.joinedAt, now)).length
}

/** Cancelamentos do mês corrente. */
export function canceledThisMonth(list: Subscriber[]): number {
  const now = new Date()
  return list.filter((s) => inSameMonth(s.canceledAt, now)).length
}

/** Saldo do mês: quem entrou menos quem saiu. */
export function netGrowthThisMonth(list: Subscriber[]): number {
  return joinedThisMonth(list) - canceledThisMonth(list)
}

/**
 * Série de crescimento dos últimos N meses — derivada das datas de inscrição
 * e de cancelamento, nunca de um total gravado.
 */
export function growthSeries(list: Subscriber[], months = 12, lang = 'pt-BR'): GrowthPoint[] {
  const locale = lang === 'pt-BR' ? 'pt-BR' : lang === 'es' ? 'es-ES' : 'en-US'
  const fmt = new Intl.DateTimeFormat(locale, { month: 'short' })
  const base = startOfMonth(new Date())
  const points: GrowthPoint[] = []

  for (let i = months - 1; i >= 0; i--) {
    const from = new Date(base.getFullYear(), base.getMonth() - i, 1)
    const to = new Date(base.getFullYear(), base.getMonth() - i + 1, 1)
    const novos = list.filter((s) => {
      const d = new Date(s.joinedAt)
      return d >= from && d < to
    }).length
    const cancelados = list.filter((s) => {
      if (!s.canceledAt) return false
      const d = new Date(s.canceledAt)
      return d >= from && d < to
    }).length
    const total = list.filter((s) => {
      const joined = new Date(s.joinedAt) < to
      const stillIn = !s.canceledAt || new Date(s.canceledAt) >= to
      return joined && stillIn
    }).length
    points.push({ label: fmt.format(from).replace('.', ''), novos, cancelados, total })
  }

  return points
}

/** Total da lista como uma série simples (para gráficos de área). */
export function totalSeries(points: GrowthPoint[]): SeriesPoint[] {
  return points.map((p) => ({ label: p.label, value: p.total }))
}

/** Quem cancelou mais recentemente. */
export function recentCancellations(list: Subscriber[], limit = 5): Subscriber[] {
  return list
    .filter((s) => s.canceledAt !== null)
    .sort((a, b) => new Date(b.canceledAt!).getTime() - new Date(a.canceledAt!).getTime())
    .slice(0, limit)
}

/** Assinantes que mais abrem. */
export function topReaders(list: Subscriber[], limit = 5): Subscriber[] {
  return [...list].sort((a, b) => b.opens - a.opens || b.clicks - a.clicks).slice(0, limit)
}

// ---- Segmentos: a contagem é sempre um filtro de verdade ----------------

function daysSince(iso: string | null): number | null {
  if (!iso) return null
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
}

/** Uma condição aplicada a um assinante. */
export function matchesCondition(sub: Subscriber, cond: SegmentCondition): boolean {
  const value = cond.value.trim()
  if (!value) return true

  switch (cond.field) {
    case 'plano':
      return cond.operator === 'diferente' ? sub.plan !== value : sub.plan === value
    case 'status':
      return cond.operator === 'diferente' ? sub.status !== value : sub.status === value
    case 'origem':
      return cond.operator === 'diferente' ? sub.source !== value : sub.source === value
    case 'tags': {
      const has = sub.tags.some((t) => t.toLowerCase() === value.toLowerCase())
      return cond.operator === 'nao-contem' ? !has : has
    }
    case 'abriu': {
      const d = daysSince(sub.lastOpenAt)
      const limit = Number(value)
      if (Number.isNaN(limit)) return true
      if (cond.operator === 'nao-contem') return d === null || d > limit
      return d !== null && d <= limit
    }
    case 'inscricao': {
      const d = daysSince(sub.joinedAt)
      const limit = Number(value)
      if (cond.operator === 'ultimos-dias') {
        return !Number.isNaN(limit) && d !== null && d <= limit
      }
      const ref = new Date(value).getTime()
      if (Number.isNaN(ref)) return true
      const joined = new Date(sub.joinedAt).getTime()
      return cond.operator === 'antes-de' ? joined < ref : joined > ref
    }
    default:
      return true
  }
}

/** Todas as condições valem ao mesmo tempo (E). */
export function matchesSegment(sub: Subscriber, conditions: SegmentCondition[]): boolean {
  return conditions.every((c) => matchesCondition(sub, c))
}

/** A lista filtrada pelo segmento — é ela que alimenta a contagem ao vivo. */
export function segmentMembers(list: Subscriber[], conditions: SegmentCondition[]): Subscriber[] {
  return list.filter((s) => matchesSegment(s, conditions))
}

export function segmentCount(list: Subscriber[], conditions: SegmentCondition[]): number {
  return segmentMembers(list, conditions).length
}

/** Destinatários de uma campanha: o segmento dela, ou a lista ativa inteira. */
export function recipientsOf(
  campaign: { segmentId: number | null },
  segments: Segment[],
  subscribers: Subscriber[]
): Subscriber[] {
  const active = activeSubscribers(subscribers)
  const segment = segmentById(segments, campaign.segmentId)
  if (!segment) return active
  return segmentMembers(active, segment.conditions)
}

// ---- Relatórios ---------------------------------------------------------

export function campaignPerformance(list: Campaign[]): CampaignPerformance[] {
  return publishedCampaigns(list).map((campaign) => ({ campaign, rates: rates(campaign) }))
}

/** Média de abertura ponderada pelos envios (não é média de porcentagens). */
export function averageOpenRate(list: Campaign[]): number | null {
  const sent = list.filter((c) => c.status === 'enviada')
  const totalSent = sent.reduce((t, c) => t + c.sent, 0)
  const totalOpened = sent.reduce((t, c) => t + c.opened, 0)
  return ratio(totalOpened, totalSent)
}

export function averageClickRate(list: Campaign[]): number | null {
  const sent = list.filter((c) => c.status === 'enviada')
  const totalSent = sent.reduce((t, c) => t + c.sent, 0)
  const totalClicked = sent.reduce((t, c) => t + c.clicked, 0)
  return ratio(totalClicked, totalSent)
}

export function averageUnsubRate(list: Campaign[]): number | null {
  const sent = list.filter((c) => c.status === 'enviada')
  const totalSent = sent.reduce((t, c) => t + c.sent, 0)
  const totalUnsub = sent.reduce((t, c) => t + c.unsubscribed, 0)
  return ratio(totalUnsub, totalSent)
}

function hashString(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

/**
 * Cliques por link — derivados do corpo das campanhas enviadas.
 * O total de cliques da campanha é repartido entre os links dela, com peso
 * decrescente: o primeiro link do corpo recebe a maior fatia.
 */
export function linkClicks(list: Campaign[], limit = 8): LinkClick[] {
  const totals = new Map<string, LinkClick>()

  for (const c of publishedCampaigns(list)) {
    const links = bodyLinks(c.blocks)
    if (links.length === 0 || c.clicked === 0) continue
    const weights = links.map((_, i) => 1 / (i + 1))
    const sum = weights.reduce((a, b) => a + b, 0)
    let assigned = 0
    links.forEach((link, i) => {
      const isLast = i === links.length - 1
      const share = isLast ? c.clicked - assigned : Math.round((c.clicked * weights[i]) / sum)
      assigned += share
      const current = totals.get(link.href)
      if (current) current.clicks += share
      else totals.set(link.href, { url: link.href, label: link.label, clicks: share })
    })
  }

  return [...totals.values()].sort((a, b) => b.clicks - a.clicks).slice(0, limit)
}

/** Desempenho por hora de envio — agrupa as campanhas enviadas pela hora. */
export function bestHours(list: Campaign[]): HourStat[] {
  const map = new Map<number, { sent: number; opened: number }>()
  for (const c of list) {
    if (c.status !== 'enviada' || !c.sentAt) continue
    const hour = new Date(c.sentAt).getHours()
    const current = map.get(hour) ?? { sent: 0, opened: 0 }
    current.sent += c.sent
    current.opened += c.opened
    map.set(hour, current)
  }
  return [...map.entries()]
    .map(([hour, v]) => ({ hour, sent: v.sent, opened: v.opened, openRate: ratio(v.opened, v.sent) ?? 0 }))
    .sort((a, b) => a.hour - b.hour)
}

/**
 * As duas variantes do teste A/B de assunto.
 * A campanha guarda o total; a divisão entre A e B é determinística por slug,
 * então a vencedora é sempre a mesma em qualquer sessão.
 */
export function abVariants(c: Campaign): AbVariant[] | null {
  if (!c.subjectB || c.status !== 'enviada' || c.sent <= 0) return null

  const sentA = Math.ceil(c.sent / 2)
  const sentB = c.sent - sentA
  const share = 0.42 + (hashString(c.slug) % 17) / 100
  const openedA = Math.min(sentA, Math.round(c.opened * share))
  const openedB = Math.min(sentB, c.opened - openedA)

  const rateA = ratio(openedA, sentA) ?? 0
  const rateB = ratio(openedB, sentB) ?? 0

  return [
    { key: 'A', subject: c.subject, sent: sentA, opened: openedA, openRate: rateA, winner: rateA >= rateB },
    { key: 'B', subject: c.subjectB, sent: sentB, opened: openedB, openRate: rateB, winner: rateB > rateA },
  ]
}

/** Campanhas que rodaram teste A/B de assunto. */
export function abCampaigns(list: Campaign[]): Campaign[] {
  return publishedCampaigns(list).filter((c) => c.subjectB !== null)
}

// ---- Automações ---------------------------------------------------------

export function automationSent(a: Automation): number {
  return a.steps.reduce((t, s) => t + s.sent, 0)
}

export function automationOpenRate(a: Automation): number | null {
  const sent = a.steps.reduce((t, s) => t + s.sent, 0)
  const opened = a.steps.reduce((t, s) => t + s.opened, 0)
  return ratio(opened, sent)
}

export function stepOpenRate(sent: number, opened: number): number | null {
  return ratio(opened, sent)
}

/** Dia em que cada passo dispara, contado desde o gatilho. */
export function stepOffsets(a: Automation): number[] {
  let acc = 0
  return a.steps.map((s) => {
    acc += s.waitDays
    return acc
  })
}

// ---- Histórico do assinante --------------------------------------------

export interface SubscriberEvent {
  key: 'joined' | 'opened' | 'clicked' | 'canceled' | 'campaign'
  at: string
  label?: string
}

/**
 * Linha do tempo do assinante — montada das datas dele e das campanhas que
 * saíram depois que ele entrou.
 */
export function subscriberTimeline(sub: Subscriber, campaigns: Campaign[], limit = 6): SubscriberEvent[] {
  const events: SubscriberEvent[] = [{ key: 'joined', at: sub.joinedAt }]

  if (sub.lastOpenAt) events.push({ key: 'opened', at: sub.lastOpenAt })
  if (sub.canceledAt) events.push({ key: 'canceled', at: sub.canceledAt })

  const joined = new Date(sub.joinedAt).getTime()
  const end = sub.canceledAt ? new Date(sub.canceledAt).getTime() : Date.now()
  for (const c of publishedCampaigns(campaigns)) {
    const at = new Date(c.sentAt!).getTime()
    if (at >= joined && at <= end) events.push({ key: 'campaign', at: c.sentAt!, label: c.title })
  }

  return events.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, limit)
}

// ---- Busca --------------------------------------------------------------

export function searchCampaigns(list: Campaign[], term: string): Campaign[] {
  const q = term.trim().toLowerCase()
  if (!q) return list
  return list.filter((c) =>
    [c.title, c.subject, c.preheader, c.series ?? '', c.tags.join(' '), excerptFromBlocks(c.blocks, 400)]
      .join(' ')
      .toLowerCase()
      .includes(q)
  )
}

export function searchSubscribers(list: Subscriber[], term: string): Subscriber[] {
  const q = term.trim().toLowerCase()
  if (!q) return list
  return list.filter((s) => [s.name, s.email, s.tags.join(' ')].join(' ').toLowerCase().includes(q))
}
