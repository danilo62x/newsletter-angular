import { Injectable, effect, signal } from '@angular/core';
import { AUTOMATIONS, CAMPAIGNS, PUBLICATION, SEGMENTS, SUBSCRIBERS, nlImage } from '../data/mock';
import { recipientsOf, slugify } from '../data/query';
import type {
  Automation,
  Block,
  Campaign,
  CampaignStatus,
  Plan,
  Segment,
  SubSource,
  SubStatus,
  Subscriber,
} from '../data/types';

const STORAGE_KEY = 'nl-data';

const nextId = (rows: { id: number }[]) => (rows.length ? Math.max(...rows.map((r) => r.id)) + 1 : 1);

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface Publication {
  name: string;
  domain: string;
  senderName: string;
  senderEmail: string;
  replyTo: string;
  address: string;
}

/** Resultado da caixa de assinatura pública e do formulário de novo assinante. */
export type SubscribeResult = 'ok' | 'invalido' | 'duplicado';

export interface NewSubscriberInput {
  name: string;
  email: string;
  plan?: Plan;
  tags?: string[];
  source?: SubSource;
}

/** Uma linha do CSV já mapeada para os campos do assinante. */
export interface ImportRow {
  name: string;
  email: string;
  tags: string[];
}

export interface ImportSummary {
  imported: number;
  duplicated: number;
  invalid: number;
}

export interface NewCampaignInput {
  title: string;
  subject: string;
  preheader: string;
  subjectB: string | null;
  blocks: Block[];
  segmentId: number | null;
  series: string | null;
  tags: string[];
  status: CampaignStatus;
  scheduledAt: string | null;
}

interface Persisted {
  campaigns: Campaign[];
  subscribers: Subscriber[];
  segments: Segment[];
  automations: Automation[];
  publication: Publication;
}

const seed = (): Persisted => ({
  campaigns: CAMPAIGNS.map((c) => ({ ...c, blocks: c.blocks.map((b) => ({ ...b })), tags: [...c.tags] })),
  subscribers: SUBSCRIBERS.map((s) => ({ ...s, tags: [...s.tags] })),
  segments: SEGMENTS.map((s) => ({ ...s, conditions: s.conditions.map((c) => ({ ...c })) })),
  automations: AUTOMATIONS.map((a) => ({ ...a, steps: a.steps.map((s) => ({ ...s })) })),
  publication: { ...PUBLICATION },
});

function load(): Persisted {
  const fallback = seed();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: Partial<Persisted> } & Partial<Persisted>;
      const s = parsed.state ?? parsed;
      return { ...fallback, ...s };
    }
  } catch {}
  return fallback;
}

/** Slug único dentro da lista de campanhas. */
function uniqueSlug(list: Campaign[], base: string, ignoreId?: number): string {
  const root = slugify(base) || 'edicao';
  let slug = root;
  let i = 2;
  while (list.some((c) => c.slug === slug && c.id !== ignoreId)) {
    slug = `${root}-${i++}`;
  }
  return slug;
}

@Injectable({ providedIn: 'root' })
export class NewsletterService {
  private initial = load();

  readonly campaigns = signal<Campaign[]>(this.initial.campaigns);
  readonly subscribers = signal<Subscriber[]>(this.initial.subscribers);
  readonly segments = signal<Segment[]>(this.initial.segments);
  readonly automations = signal<Automation[]>(this.initial.automations);
  readonly publication = signal<Publication>(this.initial.publication);

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            campaigns: this.campaigns(),
            subscribers: this.subscribers(),
            segments: this.segments(),
            automations: this.automations(),
            publication: this.publication(),
          })
        );
      } catch {}
    });
  }

  // ---- Campanhas ---------------------------------------------------------

  addCampaign(data: NewCampaignInput): Campaign {
    const campaign: Campaign = {
      ...data,
      id: nextId(this.campaigns()),
      slug: uniqueSlug(this.campaigns(), data.title),
      sentAt: null,
      sent: 0,
      opened: 0,
      clicked: 0,
      unsubscribed: 0,
      bounced: 0,
    };
    this.campaigns.update((arr) => [...arr, campaign]);
    return campaign;
  }

  updateCampaign(id: number, patch: Partial<Campaign>) {
    this.campaigns.update((arr) =>
      arr.map((c) => {
        if (c.id !== id) return c;
        const next = { ...c, ...patch };
        if (patch.title && patch.title !== c.title) {
          next.slug = uniqueSlug(arr, patch.title, id);
        }
        return next;
      })
    );
  }

  removeCampaign(id: number) {
    this.campaigns.update((arr) => arr.filter((c) => c.id !== id));
  }

  duplicateCampaign(id: number): Campaign | undefined {
    const source = this.campaigns().find((c) => c.id === id);
    if (!source) return undefined;
    const copy: Campaign = {
      ...source,
      id: nextId(this.campaigns()),
      slug: uniqueSlug(this.campaigns(), `${source.title} copia`),
      title: `${source.title} (cópia)`,
      status: 'rascunho',
      scheduledAt: null,
      sentAt: null,
      sent: 0,
      opened: 0,
      clicked: 0,
      unsubscribed: 0,
      bounced: 0,
      blocks: source.blocks.map((b) => ({ ...b })),
      tags: [...source.tags],
    };
    this.campaigns.update((arr) => [...arr, copy]);
    return copy;
  }

  /** Agenda a campanha para a data informada. */
  scheduleCampaign(id: number, at: string) {
    this.campaigns.update((arr) =>
      arr.map((c) => (c.id === id ? { ...c, status: 'agendada' as CampaignStatus, scheduledAt: at } : c))
    );
  }

  /** Volta a campanha agendada para rascunho. */
  unscheduleCampaign(id: number) {
    this.campaigns.update((arr) =>
      arr.map((c) => (c.id === id ? { ...c, status: 'rascunho' as CampaignStatus, scheduledAt: null } : c))
    );
  }

  /** Envia agora: grava os números absolutos; as taxas continuam derivadas. */
  sendCampaign(id: number): number {
    const campaign = this.campaigns().find((c) => c.id === id);
    if (!campaign) return 0;
    const total = recipientsOf(campaign, this.segments(), this.subscribers()).length;
    this.campaigns.update((arr) =>
      arr.map((c) =>
        c.id === id
          ? {
              ...c,
              status: 'enviada' as CampaignStatus,
              sentAt: new Date().toISOString(),
              scheduledAt: null,
              sent: total,
              // Acabou de sair: ninguém abriu ainda. As taxas continuam
              // sendo calculadas a partir destes números.
              opened: 0,
              clicked: 0,
              unsubscribed: 0,
              bounced: 0,
            }
          : c
      )
    );
    return total;
  }

  // ---- Assinantes --------------------------------------------------------

  subscribe(email: string, name?: string, plan: Plan = 'gratis'): SubscribeResult {
    return this.addSubscriber({ name: name ?? email.split('@')[0], email, plan, source: 'site' });
  }

  addSubscriber(data: NewSubscriberInput): SubscribeResult {
    const email = data.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return 'invalido';
    if (this.subscribers().some((s) => s.email.toLowerCase() === email)) return 'duplicado';
    const raw = (data.name || email.split('@')[0]).trim();
    const name = raw
      .split(/[\s._-]+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    const subscriber: Subscriber = {
      id: nextId(this.subscribers()),
      name: name || email,
      email,
      avatar: nlImage(`assinante-${email}`, 120, 120),
      status: 'ativo',
      plan: data.plan ?? 'gratis',
      tags: data.tags ?? [],
      source: data.source ?? 'site',
      joinedAt: new Date().toISOString(),
      canceledAt: null,
      opens: 0,
      clicks: 0,
      lastOpenAt: null,
    };
    this.subscribers.update((arr) => [...arr, subscriber]);
    return 'ok';
  }

  importSubscribers(rows: ImportRow[]): ImportSummary {
    const summary: ImportSummary = { imported: 0, duplicated: 0, invalid: 0 };
    for (const row of rows) {
      const result = this.addSubscriber({
        name: row.name,
        email: row.email,
        tags: row.tags,
        source: 'importado',
      });
      if (result === 'ok') summary.imported++;
      else if (result === 'duplicado') summary.duplicated++;
      else summary.invalid++;
    }
    return summary;
  }

  updateSubscriber(id: number, patch: Partial<Subscriber>) {
    this.subscribers.update((arr) => arr.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  setSubscriberStatus(id: number, status: SubStatus) {
    this.subscribers.update((arr) =>
      arr.map((s) =>
        s.id === id
          ? { ...s, status, canceledAt: status === 'cancelado' ? new Date().toISOString() : null }
          : s
      )
    );
  }

  removeSubscriber(id: number) {
    this.subscribers.update((arr) => arr.filter((s) => s.id !== id));
  }

  /** Aplica uma tag em vários assinantes de uma vez. */
  tagSubscribers(ids: number[], tag: string): number {
    const clean = tag.trim();
    if (!clean) return 0;
    let changed = 0;
    this.subscribers.update((arr) =>
      arr.map((s) => {
        if (!ids.includes(s.id) || s.tags.includes(clean)) return s;
        changed++;
        return { ...s, tags: [...s.tags, clean] };
      })
    );
    return changed;
  }

  // ---- Segmentos ---------------------------------------------------------

  addSegment(data: Omit<Segment, 'id'>): Segment {
    const segment: Segment = { ...data, id: nextId(this.segments()) };
    this.segments.update((arr) => [...arr, segment]);
    return segment;
  }

  updateSegment(id: number, patch: Partial<Segment>) {
    this.segments.update((arr) => arr.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  removeSegment(id: number) {
    this.segments.update((arr) => arr.filter((s) => s.id !== id));
    this.campaigns.update((arr) => arr.map((c) => (c.segmentId === id ? { ...c, segmentId: null } : c)));
  }

  // ---- Automações --------------------------------------------------------

  toggleAutomation(id: number) {
    this.automations.update((arr) => arr.map((a) => (a.id === id ? { ...a, active: !a.active } : a)));
  }

  updateAutomation(id: number, patch: Partial<Automation>) {
    this.automations.update((arr) => arr.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }

  removeAutomation(id: number) {
    this.automations.update((arr) => arr.filter((a) => a.id !== id));
  }

  updatePublication(patch: Partial<Publication>) {
    this.publication.update((p) => ({ ...p, ...patch }));
  }

  reset() {
    const fresh = seed();
    this.campaigns.set(fresh.campaigns);
    this.subscribers.set(fresh.subscribers);
    this.segments.set(fresh.segments);
    this.automations.set(fresh.automations);
    this.publication.set(fresh.publication);
  }
}
