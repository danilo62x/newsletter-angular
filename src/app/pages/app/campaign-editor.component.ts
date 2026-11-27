import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { setLiteralTitle } from '../../core/page-title';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import type { Crumb } from '../../components/ui/breadcrumb.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { SwitchToggleComponent } from '../../components/ui/switch-toggle.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { BadgeComponent } from '../../components/ui/badge.component';
import { BlockEditorComponent } from '../../components/nl/block-editor.component';
import { CampaignBodyComponent } from '../../components/nl/campaign-body.component';
import { DevicePreviewComponent } from '../../components/nl/device-preview.component';
import { AbTestCompareComponent } from '../../components/nl/ab-test-compare.component';
import { CampaignPillComponent } from '../../components/nl/status-pill.component';
import { NewsletterService } from '../../core/services/newsletter.service';
import {
  EditorService,
  fromLocalInput,
  type Recurrence,
  type ScheduleMode,
} from '../../core/services/editor.service';
import { UiService } from '../../core/services/ui.service';
import {
  activeSubscribers,
  allSeries,
  blockWords,
  campaignById,
  readingMinutes,
  segmentMembers,
} from '../../core/data/query';
import { formatNumber } from '../../lib/format';
import type { Block, Segment } from '../../core/data/types';

const TABS = ['content', 'recipients', 'subject', 'schedule'] as const;
type Tab = (typeof TABS)[number];

const TAB_ICON: Record<Tab, string> = {
  content: 'file-text',
  recipients: 'users',
  subject: 'type',
  schedule: 'calendar',
};

const MODES: ScheduleMode[] = ['agora', 'agendar', 'recorrente'];
const RECURRENCES: Recurrence[] = ['semanal', 'quinzenal', 'mensal'];

const CONTROL =
  'focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted';

@Component({
  selector: 'app-campaign-editor-page',
  standalone: true,
  imports: [
    RouterLink,
    FormsModule,
    TranslocoModule,
    PageHeaderComponent,
    IconComponent,
    SwitchToggleComponent,
    AvatarComponent,
    BadgeComponent,
    BlockEditorComponent,
    CampaignBodyComponent,
    DevicePreviewComponent,
    AbTestCompareComponent,
    CampaignPillComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="draft().title || t('editor.newTitle')"
        [subtitle]="t('editor.subtitle')"
        [crumbs]="crumbs(t)"
      >
        <div class="flex flex-wrap items-center gap-2">
          @if (existing(); as ex) {
            <app-campaign-pill [campaign]="ex" />
          }
          <button
            type="button"
            (click)="handleSave()"
            class="inline-flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            <app-icon name="check" [size]="16" />
            {{ t('common.save') }}
          </button>
          <button
            type="button"
            (click)="handleSend()"
            class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <app-icon name="send" [size]="16" />
            {{ t('editor.sendNow') }}
          </button>
        </div>
      </app-page-header>

      @if (editor.dirty()) {
        <p
          class="mb-4 flex items-center gap-2 rounded-lg bg-warning-50 px-4 py-2.5 text-xs text-warning-700 dark:bg-warning-500/15 dark:text-warning-500"
        >
          <app-icon name="alert-circle" [size]="14" />
          {{ t('editor.unsaved') }}
        </p>
      }

      <!-- Abas -->
      <div class="no-scrollbar mb-6 flex gap-1 overflow-x-auto border-b border-themed" role="tablist">
        @for (tb of tabs; track tb) {
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="tab() === tb"
            (click)="tab.set(tb)"
            [class]="
              '-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition ' +
              (tab() === tb
                ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-muted hover:border-gray-300 hover:text-body dark:hover:border-gray-700')
            "
          >
            <app-icon [name]="tabIcon(tb)" [size]="16" />
            {{ t('editor.tabs.' + tb) }}
          </button>
        }
      </div>

      <!-- Conteúdo -->
      @if (tab() === 'content') {
        <div class="grid gap-6 xl:grid-cols-2">
          <div class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm md:p-6">
            <div class="space-y-4">
              <label class="block">
                <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('editor.titleLabel') }}</span>
                <input
                  name="edTitle"
                  [ngModel]="draft().title"
                  (ngModelChange)="editor.patch({ title: $event })"
                  [class]="control"
                  [placeholder]="t('editor.titlePlaceholder')"
                />
              </label>

              <div class="grid gap-4 sm:grid-cols-2">
                <label class="block">
                  <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('editor.series') }}</span>
                  <select
                    name="edSeries"
                    [ngModel]="draft().series ?? ''"
                    (ngModelChange)="editor.patch({ series: $event || null })"
                    [class]="control"
                  >
                    <option value="">{{ t('editor.noSeries') }}</option>
                    @for (s of seriesList(); track s) {
                      <option [value]="s">{{ s }}</option>
                    }
                  </select>
                </label>
                <label class="block">
                  <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('editor.tags') }}</span>
                  <input
                    name="edTags"
                    [ngModel]="draft().tags.join(', ')"
                    (ngModelChange)="setTags($event)"
                    [class]="control"
                    [placeholder]="t('editor.tagsPlaceholder')"
                  />
                </label>
              </div>
            </div>

            <div
              class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-themed py-3 text-xs text-muted"
            >
              <span class="inline-flex items-center gap-1.5">
                <app-icon name="clock" [size]="13" />
                {{ t('common.readingMinutes', { count: minutes() }) }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <app-icon name="type" [size]="13" />
                {{ t('editor.words', { count: words() }) }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <app-icon name="layers" [size]="13" />
                {{ t('editor.blockCount', { count: draft().blocks.length }) }}
              </span>
            </div>

            <div class="mt-6">
              <app-block-editor
                [blocks]="draft().blocks"
                (changed)="editor.setBlock($event.index, $event.block)"
                (added)="editor.addBlock($event)"
                (removed)="editor.removeBlock($event)"
                (moved)="editor.moveBlock($event.index, $event.direction)"
              />
            </div>
          </div>

          <div class="min-w-0">
            <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
              <h2 class="mb-4 text-base font-semibold text-heading">{{ t('editor.preview.title') }}</h2>
              <app-device-preview
                [subject]="draft().subject || draft().title"
                [preheader]="draft().preheader"
                [senderName]="nl.publication().senderName"
                [senderEmail]="nl.publication().senderEmail"
              >
                <app-campaign-body [blocks]="draft().blocks" [compact]="true" />
              </app-device-preview>
            </div>
          </div>
        </div>
      }

      <!-- Destinatários -->
      @if (tab() === 'recipients') {
        <div class="grid gap-6 lg:grid-cols-3">
          <div class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm md:p-6 lg:col-span-2">
            <h2 class="text-base font-semibold text-heading">{{ t('editor.recipients.title') }}</h2>
            <p class="mt-1 text-sm text-muted">{{ t('editor.recipients.desc') }}</p>

            <div class="mt-5 space-y-3">
              <button
                type="button"
                (click)="editor.patch({ segmentId: null })"
                [class]="
                  'flex w-full items-center gap-3 rounded-xl border p-4 text-left transition ' +
                  (draft().segmentId === null
                    ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10'
                    : 'border-themed')
                "
              >
                <span
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15"
                >
                  <app-icon name="users" [size]="18" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block text-sm font-medium text-heading">{{ t('campaigns.allSubscribers') }}</span>
                  <span class="block text-xs text-muted">{{ t('editor.recipients.allDesc') }}</span>
                </span>
                <span class="shrink-0 text-sm font-semibold text-heading">{{ num(activeCount()) }}</span>
              </button>

              @for (segment of nl.segments(); track segment.id) {
                @let selected = draft().segmentId === segment.id;
                <button
                  type="button"
                  (click)="editor.patch({ segmentId: segment.id })"
                  [class]="
                    'flex w-full items-center gap-3 rounded-xl border p-4 text-left transition ' +
                    (selected ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10' : 'border-themed')
                  "
                >
                  <span
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white"
                    [style.background-color]="segment.color"
                  >
                    <app-icon name="filter" [size]="18" />
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-sm font-medium text-heading">{{ segment.name }}</span>
                    <span class="block text-xs text-muted">
                      {{ t('segments.conditionCount', { count: segment.conditions.length }) }}
                    </span>
                  </span>
                  <span class="shrink-0 text-sm font-semibold text-heading">{{ num(segmentCount(segment)) }}</span>
                </button>
              }
            </div>

            <a routerLink="/app/segmentos" class="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-500">
              <app-icon name="plus" [size]="15" />
              {{ t('editor.recipients.manage') }}
            </a>
          </div>

          <div class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm md:p-6">
            <h2 class="text-base font-semibold text-heading">{{ t('editor.recipients.estimate') }}</h2>
            <p class="mt-4 text-title-md font-bold text-brand-500">{{ num(recipients().length) }}</p>
            <p class="text-sm text-muted">{{ t('editor.recipients.people') }}</p>

            <div class="mt-5 flex flex-wrap gap-1.5">
              @for (s of recipients().slice(0, 10); track s.id) {
                <app-avatar [src]="s.avatar" [name]="s.name" size="xs" />
              }
              @if (recipients().length > 10) {
                <span
                  class="flex h-7 items-center rounded-full bg-gray-100 px-2 text-[10px] font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                >
                  +{{ recipients().length - 10 }}
                </span>
              }
            </div>

            @if (recipients().length === 0) {
              <p
                class="mt-5 rounded-lg bg-warning-50 px-3 py-2 text-xs text-warning-700 dark:bg-warning-500/15 dark:text-warning-500"
              >
                {{ t('editor.recipients.empty') }}
              </p>
            }
          </div>
        </div>
      }

      <!-- Assunto -->
      @if (tab() === 'subject') {
        <div class="grid gap-6 lg:grid-cols-3">
          <div class="surface-card min-w-0 space-y-5 rounded-2xl border p-5 shadow-theme-sm md:p-6 lg:col-span-2">
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('editor.subject.label') }}</span>
              <input
                name="edSubject"
                [ngModel]="draft().subject"
                (ngModelChange)="editor.patch({ subject: $event })"
                [class]="control"
                [placeholder]="t('editor.subject.placeholder')"
                maxlength="120"
              />
              <span class="mt-1 block text-xs text-muted">
                {{ t('editor.subject.counter', { count: draft().subject.length }) }}
              </span>
            </label>

            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('editor.preheader.label') }}</span>
              <input
                name="edPreheader"
                [ngModel]="draft().preheader"
                (ngModelChange)="editor.patch({ preheader: $event })"
                [class]="control"
                [placeholder]="t('editor.preheader.placeholder')"
                maxlength="160"
              />
              <span class="mt-1 block text-xs text-muted">{{ t('editor.preheader.hint') }}</span>
            </label>

            <div class="rounded-xl border border-themed p-4">
              <div class="flex items-start justify-between gap-4">
                <div class="min-w-0">
                  <p class="flex items-center gap-2 text-sm font-medium text-heading">
                    <app-icon name="split" [size]="16" class="text-brand-500" />
                    {{ t('editor.ab.title') }}
                  </p>
                  <p class="mt-0.5 text-xs text-muted">{{ t('editor.ab.desc') }}</p>
                </div>
                <app-switch-toggle [checked]="draft().abEnabled" (changed)="editor.toggleAb($event)" />
              </div>

              @if (draft().abEnabled) {
                <div class="mt-4 space-y-3">
                  <div class="rounded-lg border border-themed p-3">
                    <span class="text-[11px] font-bold text-muted">A</span>
                    <p class="mt-1 text-sm text-body">{{ draft().subject || t('editor.preview.noSubject') }}</p>
                  </div>
                  <label class="block">
                    <span class="mb-1.5 block text-[11px] font-bold text-muted">B</span>
                    <input
                      name="edSubjectB"
                      [ngModel]="draft().subjectB"
                      (ngModelChange)="editor.patch({ subjectB: $event })"
                      [class]="control"
                      [placeholder]="t('editor.ab.placeholder')"
                      maxlength="120"
                    />
                  </label>
                  <p class="text-xs text-muted">{{ t('editor.ab.hint') }}</p>
                </div>
              }
            </div>

            @if (existing(); as ex) {
              @if (ex.subjectB && ex.status === 'enviada') {
                <div>
                  <h3 class="mb-3 text-sm font-semibold text-heading">{{ t('editor.ab.results') }}</h3>
                  <app-ab-test-compare [campaign]="ex" [bare]="true" />
                </div>
              }
            }
          </div>

          <div class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm md:p-6">
            <h2 class="text-base font-semibold text-heading">{{ t('editor.subject.inbox') }}</h2>
            <p class="mt-1 text-xs text-muted">{{ t('editor.subject.inboxHint') }}</p>
            <div class="mt-4 space-y-3">
              @for (sj of inboxSubjects(); track $index) {
                <div class="rounded-xl border border-themed p-3">
                  <div class="flex items-center gap-2">
                    <span
                      class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-500 text-[11px] font-bold text-white"
                    >
                      {{ senderInitial() }}
                    </span>
                    <span class="min-w-0 flex-1 truncate text-xs font-medium text-heading">
                      {{ nl.publication().senderName }}
                    </span>
                    @if (draft().abEnabled) {
                      <app-badge color="gray">{{ $index === 0 ? 'A' : 'B' }}</app-badge>
                    }
                  </div>
                  <p class="mt-2 truncate text-sm font-semibold text-heading">
                    {{ sj || t('editor.preview.noSubject') }}
                  </p>
                  <p class="truncate text-xs text-muted">{{ draft().preheader }}</p>
                </div>
              }
            </div>
          </div>
        </div>
      }

      <!-- Agendar -->
      @if (tab() === 'schedule') {
        <div class="grid gap-6 lg:grid-cols-3">
          <div class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm md:p-6 lg:col-span-2">
            <h2 class="text-base font-semibold text-heading">{{ t('editor.schedule.title') }}</h2>
            <p class="mt-1 text-sm text-muted">{{ t('editor.schedule.desc') }}</p>

            <div class="mt-5 grid gap-3 sm:grid-cols-3">
              @for (mode of modes; track mode) {
                <button
                  type="button"
                  (click)="editor.patch({ scheduleMode: mode })"
                  [class]="
                    'rounded-xl border p-4 text-left transition ' +
                    (draft().scheduleMode === mode
                      ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10'
                      : 'border-themed hover:border-brand-300')
                  "
                >
                  <app-icon [name]="modeIcon(mode)" [size]="18" class="text-brand-500" />
                  <p class="mt-2 text-sm font-medium text-heading">{{ t('editor.schedule.modes.' + mode) }}</p>
                  <p class="mt-0.5 text-xs text-muted">{{ t('editor.schedule.modeHints.' + mode) }}</p>
                </button>
              }
            </div>

            @if (draft().scheduleMode !== 'agora') {
              <label class="mt-5 block">
                <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('editor.schedule.when') }}</span>
                <input
                  type="datetime-local"
                  name="edScheduledAt"
                  [ngModel]="draft().scheduledAt"
                  (ngModelChange)="editor.patch({ scheduledAt: $event })"
                  [class]="control"
                />
              </label>
            }

            @if (draft().scheduleMode === 'recorrente') {
              <div class="mt-4">
                <span class="mb-2 block text-sm font-medium text-heading">{{ t('editor.schedule.repeat') }}</span>
                <div class="flex flex-wrap gap-2">
                  @for (r of recurrences; track r) {
                    <button
                      type="button"
                      (click)="editor.patch({ recurrence: r })"
                      [class]="
                        'inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium transition ' +
                        (draft().recurrence === r
                          ? 'bg-brand-500 text-white'
                          : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
                      "
                    >
                      {{ t('editor.schedule.recurrences.' + r) }}
                    </button>
                  }
                </div>
              </div>
            }

            <div class="mt-6 flex flex-wrap gap-3 border-t border-themed pt-5">
              @if (draft().scheduleMode === 'agora') {
                <button
                  type="button"
                  (click)="handleSend()"
                  class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
                >
                  <app-icon name="send" [size]="16" />
                  {{ t('editor.sendTo', { count: recipients().length }) }}
                </button>
              } @else {
                <button
                  type="button"
                  (click)="handleSchedule()"
                  class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
                >
                  <app-icon name="clock" [size]="16" />
                  {{ t('editor.scheduleCta') }}
                </button>
              }
              <button
                type="button"
                (click)="handleSave()"
                class="inline-flex h-11 items-center gap-2 rounded-lg border border-themed px-5 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                {{ t('editor.saveDraft') }}
              </button>
            </div>
          </div>

          <div class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm md:p-6">
            <h2 class="text-base font-semibold text-heading">{{ t('editor.checklist.title') }}</h2>
            <ul class="mt-4 space-y-3">
              @for (item of checklist(); track item.key) {
                <li class="flex items-start gap-2.5">
                  <app-icon
                    [name]="item.ok ? 'check-circle' : 'alert-circle'"
                    [size]="16"
                    [class]="'mt-0.5 shrink-0 ' + (item.ok ? 'text-success-500' : 'text-warning-500')"
                  />
                  <span [class]="'text-sm ' + (item.ok ? 'text-body' : 'text-muted')">
                    {{ t('editor.checklist.' + item.key) }}
                  </span>
                </li>
              }
            </ul>
          </div>
        </div>
      }
    </ng-container>
  `,
})
export class CampaignEditorPageComponent {
  nl = inject(NewsletterService);
  editor = inject(EditorService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  protected tabs = TABS;
  protected modes = MODES;
  protected recurrences = RECURRENCES;
  protected control = CONTROL;

  readonly tab = signal<Tab>('content');
  /** Rótulo "nova edição" já traduzido (vazio até o JSON do idioma carregar). */
  readonly newTitleLabel = signal('');
  readonly routeId = signal(this.route.snapshot.paramMap.get('id') ?? 'nova');

  readonly draft = this.editor.draft;

  readonly isNew = computed(() => this.routeId() === 'nova');
  readonly existing = computed(() =>
    this.isNew() ? undefined : campaignById(this.nl.campaigns(), Number(this.routeId()))
  );

  readonly seriesList = computed(() => allSeries(this.nl.campaigns()));
  readonly activeCount = computed(() => activeSubscribers(this.nl.subscribers()).length);

  /** Contagem de destinatários: filtro de verdade sobre a lista ativa. */
  readonly recipients = computed(() => {
    const active = activeSubscribers(this.nl.subscribers());
    const segment = this.nl.segments().find((s) => s.id === this.draft().segmentId);
    return segment ? segmentMembers(active, segment.conditions) : active;
  });

  readonly minutes = computed(() => readingMinutes(this.draft().blocks));
  readonly words = computed(() => blockWords(this.draft().blocks));

  readonly inboxSubjects = computed(() => {
    const d = this.draft();
    return d.abEnabled && d.subjectB ? [d.subject, d.subjectB] : [d.subject];
  });

  readonly senderInitial = computed(() => this.nl.publication().senderName.charAt(0));

  readonly checklist = computed(() => {
    const d = this.draft();
    return [
      { key: 'subject', ok: d.subject.trim().length > 0 },
      { key: 'preheader', ok: d.preheader.trim().length > 0 },
      { key: 'body', ok: blockWords(d.blocks) > 20 },
      { key: 'recipients', ok: this.recipients().length > 0 },
    ];
  });

  constructor() {
    this.route.paramMap
      .pipe(takeUntilDestroyed())
      .subscribe((params) => this.routeId.set(params.get('id') ?? 'nova'));

    // Recarregar a cada troca de rota é o que mantém o rascunho colado na campanha.
    let lastLoaded: string | null = null;
    effect(() => {
      const id = this.routeId();
      const isNew = this.isNew();
      const existing = this.existing();
      if (lastLoaded === id) return;
      if (isNew) {
        lastLoaded = id;
        this.editor.startNew();
      } else if (existing) {
        lastLoaded = id;
        this.editor.loadFrom(existing);
      }
    });

    // ARMADILHA: translate() devolve a chave crua enquanto o JSON do idioma não
    // carregou. selectTranslate() espera o carregamento e reemite a cada troca.
    this.transloco
      .selectTranslate('editor.newTitle')
      .pipe(takeUntilDestroyed())
      .subscribe((label) => this.newTitleLabel.set(label));

    effect(() => {
      setLiteralTitle(this.draft().title || this.newTitleLabel());
    });
  }

  crumbs(t: (key: string) => string): Crumb[] {
    return [
      { label: t('appNav.campaigns'), href: '/app/campanhas', icon: 'send' },
      { label: this.draft().title || t('editor.newTitle') },
    ];
  }

  tabIcon(tab: Tab) {
    return TAB_ICON[tab];
  }

  modeIcon(mode: ScheduleMode) {
    return mode === 'agora' ? 'send' : mode === 'agendar' ? 'clock' : 'repeat';
  }

  num(value: number) {
    return formatNumber(value, this.transloco.getActiveLang());
  }

  segmentCount(segment: Segment) {
    return segmentMembers(activeSubscribers(this.nl.subscribers()), segment.conditions).length;
  }

  setTags(value: string) {
    this.editor.patch({
      tags: value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
  }

  private persist(status?: 'rascunho' | 'agendada'): number {
    const draft = this.draft();
    const untitled = this.transloco.translate('editor.untitled');
    const payload = {
      title: draft.title.trim() || untitled,
      subject: draft.subject.trim() || draft.title.trim() || untitled,
      preheader: draft.preheader,
      subjectB: draft.abEnabled && draft.subjectB.trim() ? draft.subjectB.trim() : null,
      blocks: draft.blocks as Block[],
      segmentId: draft.segmentId,
      series: draft.series,
      tags: draft.tags,
      status: status ?? draft.status,
      scheduledAt: status === 'agendada' ? fromLocalInput(draft.scheduledAt) : null,
    };

    if (draft.id === null) {
      const created = this.nl.addCampaign(payload);
      this.editor.markClean();
      this.router.navigate(['/app/campanhas', created.id], { replaceUrl: true });
      return created.id;
    }
    this.nl.updateCampaign(draft.id, payload);
    this.editor.markClean();
    return draft.id;
  }

  handleSave() {
    this.persist();
    this.ui.notifySuccess(this.transloco.translate('editor.saved'));
  }

  handleSchedule() {
    const campaignId = this.persist('agendada');
    this.nl.scheduleCampaign(campaignId, fromLocalInput(this.draft().scheduledAt));
    this.ui.notifySuccess(this.transloco.translate('editor.scheduled'));
  }

  handleSend() {
    if (this.recipients().length === 0) {
      this.ui.notifyError(this.transloco.translate('editor.noRecipients'));
      return;
    }
    const campaignId = this.persist();
    const total = this.nl.sendCampaign(campaignId);
    this.ui.notifySuccess(this.transloco.translate('editor.sent', { count: total }));
    this.router.navigate(['/app/campanhas']);
  }
}
