import { Injectable, effect, signal } from '@angular/core';
import type { Block, BlockType, Campaign, CampaignStatus } from '../data/types';

export type ScheduleMode = 'agora' | 'agendar' | 'recorrente';
export type Recurrence = 'semanal' | 'quinzenal' | 'mensal';

export interface EditorDraft {
  id: number | null;
  title: string;
  slug: string;
  subject: string;
  preheader: string;
  /** Variante B do assunto. Vazia quando o teste A/B está desligado. */
  subjectB: string;
  abEnabled: boolean;
  blocks: Block[];
  segmentId: number | null;
  series: string | null;
  tags: string[];
  status: CampaignStatus;
  scheduleMode: ScheduleMode;
  /** Data e hora locais no formato do input `datetime-local`. */
  scheduledAt: string;
  recurrence: Recurrence;
}

const STORAGE_KEY = 'nl-editor';

/** `datetime-local` a partir de um ISO (ou de agora, quando não houver). */
export function toLocalInput(iso?: string | null): string {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

/** ISO a partir do valor de um `datetime-local`. */
export function fromLocalInput(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

const empty = (): EditorDraft => ({
  id: null,
  title: '',
  slug: '',
  subject: '',
  preheader: '',
  subjectB: '',
  abEnabled: false,
  blocks: [{ type: 'paragraph', text: '' }],
  segmentId: null,
  series: null,
  tags: [],
  status: 'rascunho',
  scheduleMode: 'agendar',
  scheduledAt: toLocalInput(),
  recurrence: 'semanal',
});

/** Bloco vazio do tipo pedido, já com os campos que aquele tipo usa. */
export function emptyBlock(type: BlockType): Block {
  if (type === 'list') return { type, items: [''] };
  if (type === 'image') return { type, seed: 'edicao-nova', text: '' };
  if (type === 'link') return { type, label: '', href: 'https://', text: '' };
  if (type === 'button') return { type, label: '', href: '/assinar' };
  if (type === 'divider') return { type };
  return { type, text: '' };
}

interface Persisted {
  draft: EditorDraft;
  dirty: boolean;
}

function load(): Persisted {
  const fallback: Persisted = { draft: empty(), dirty: false };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: Partial<Persisted> } & Partial<Persisted>;
      const s = parsed.state ?? parsed;
      return { draft: { ...fallback.draft, ...(s.draft ?? {}) }, dirty: s.dirty ?? false };
    }
  } catch {}
  return fallback;
}

@Injectable({ providedIn: 'root' })
export class EditorService {
  private initial = load();

  readonly draft = signal<EditorDraft>(this.initial.draft);
  readonly dirty = signal(this.initial.dirty);

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ draft: this.draft(), dirty: this.dirty() }));
      } catch {}
    });
  }

  loadFrom(campaign: Campaign) {
    this.draft.set({
      id: campaign.id,
      title: campaign.title,
      slug: campaign.slug,
      subject: campaign.subject,
      preheader: campaign.preheader,
      subjectB: campaign.subjectB ?? '',
      abEnabled: campaign.subjectB !== null,
      blocks: campaign.blocks.map((b) => ({ ...b })),
      segmentId: campaign.segmentId,
      series: campaign.series,
      tags: [...campaign.tags],
      status: campaign.status,
      scheduleMode: campaign.status === 'agendada' ? 'agendar' : 'agora',
      scheduledAt: toLocalInput(campaign.scheduledAt),
      recurrence: 'semanal',
    });
    this.dirty.set(false);
  }

  startNew() {
    this.draft.set({ ...empty(), blocks: [{ type: 'paragraph', text: '' }], scheduledAt: toLocalInput() });
    this.dirty.set(false);
  }

  patch(patch: Partial<EditorDraft>) {
    this.draft.update((d) => ({ ...d, ...patch }));
    this.dirty.set(true);
  }

  setBlock(index: number, block: Block) {
    this.draft.update((d) => ({ ...d, blocks: d.blocks.map((b, i) => (i === index ? block : b)) }));
    this.dirty.set(true);
  }

  addBlock(block: Block, at?: number) {
    this.draft.update((d) => {
      const blocks = [...d.blocks];
      blocks.splice(at ?? blocks.length, 0, block);
      return { ...d, blocks };
    });
    this.dirty.set(true);
  }

  removeBlock(index: number) {
    this.draft.update((d) => {
      const blocks = d.blocks.filter((_, i) => i !== index);
      return { ...d, blocks: blocks.length ? blocks : [{ type: 'paragraph', text: '' }] };
    });
    this.dirty.set(true);
  }

  moveBlock(index: number, direction: -1 | 1) {
    this.draft.update((d) => {
      const blocks = [...d.blocks];
      const target = index + direction;
      if (target < 0 || target >= blocks.length) return d;
      [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
      return { ...d, blocks };
    });
    this.dirty.set(true);
  }

  toggleAb(enabled: boolean) {
    this.draft.update((d) => ({ ...d, abEnabled: enabled, subjectB: enabled ? d.subjectB : '' }));
    this.dirty.set(true);
  }

  markClean() {
    this.dirty.set(false);
  }

  reset() {
    this.draft.set(empty());
    this.dirty.set(false);
  }
}
