// ===== Boletim — Newsletter & E-mail marketing — domínio =====

export type CampaignStatus = 'rascunho' | 'agendada' | 'enviada'

export type SubStatus = 'ativo' | 'cancelado' | 'rejeitado'

export type Plan = 'gratis' | 'mensal' | 'anual'

export type SubSource = 'site' | 'importado' | 'indicacao' | 'evento'

export type BlockType =
  | 'paragraph'
  | 'heading'
  | 'quote'
  | 'list'
  | 'image'
  | 'link'
  | 'divider'
  | 'button'

/** Bloco do corpo da edição — o mesmo objeto é editado no app e lido no site. */
export interface Block {
  type: BlockType
  /** paragraph / heading / quote / image (legenda) / link (resumo do cartão) */
  text?: string
  /** list */
  items?: string[]
  /** image — semente da imagem determinística */
  seed?: string
  /** link / button */
  href?: string
  /** link (título do cartão) / button (texto do botão) */
  label?: string
}

export interface Subscriber {
  id: number
  name: string
  email: string
  avatar: string
  status: SubStatus
  plan: Plan
  tags: string[]
  source: SubSource
  joinedAt: string
  canceledAt: string | null
  opens: number
  clicks: number
  lastOpenAt: string | null
}

export interface Campaign {
  id: number
  slug: string
  title: string
  subject: string
  preheader: string
  /** Variante B do assunto — quando existe, a campanha rodou teste A/B. */
  subjectB: string | null
  blocks: Block[]
  status: CampaignStatus
  segmentId: number | null
  scheduledAt: string | null
  sentAt: string | null
  sent: number
  opened: number
  clicked: number
  unsubscribed: number
  bounced: number
  series: string | null
  tags: string[]
}

export type ConditionField = 'plano' | 'tags' | 'abriu' | 'inscricao' | 'origem' | 'status'

export type ConditionOperator =
  | 'igual'
  | 'diferente'
  | 'contem'
  | 'nao-contem'
  | 'ultimos-dias'
  | 'antes-de'
  | 'depois-de'

export interface SegmentCondition {
  field: ConditionField
  operator: ConditionOperator
  value: string
}

export interface Segment {
  id: number
  name: string
  color: string
  conditions: SegmentCondition[]
}

export interface AutomationStep {
  id: number
  /** Espera desde o passo anterior (ou desde o gatilho, no primeiro). */
  waitDays: number
  campaignTitle: string
  subject: string
  sent: number
  opened: number
}

export type AutomationTrigger = 'inscricao' | 'plano-pago' | 'tag'

export interface Automation {
  id: number
  name: string
  trigger: AutomationTrigger
  active: boolean
  steps: AutomationStep[]
}

export interface LinkClick {
  url: string
  label: string
  clicks: number
}

// ---- Derivados usados nas telas -----------------------------------------

export interface SeriesPoint {
  label: string
  value: number
}

/** Um mês da série de crescimento — tudo derivado da lista de assinantes. */
export interface GrowthPoint {
  label: string
  novos: number
  cancelados: number
  total: number
}

/** Taxas de uma campanha. `null` quando ela ainda não foi enviada. */
export interface CampaignRates {
  openRate: number | null
  clickRate: number | null
  ctor: number | null
  unsubRate: number | null
  bounceRate: number | null
}

/** Uma variante do teste A/B de assunto, já com a taxa e a marcação de vencedora. */
export interface AbVariant {
  key: 'A' | 'B'
  subject: string
  sent: number
  opened: number
  openRate: number
  winner: boolean
}

/** Desempenho por hora do dia (melhores horários de envio). */
export interface HourStat {
  hour: number
  sent: number
  opened: number
  openRate: number
}

/** Linha de "abertura e cliques por campanha" nos relatórios. */
export interface CampaignPerformance {
  campaign: Campaign
  rates: CampaignRates
}
