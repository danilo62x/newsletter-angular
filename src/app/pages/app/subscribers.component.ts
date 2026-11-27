import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { FilterBarComponent } from '../../components/ui/filter-bar.component';
import { EmptyStateComponent } from '../../components/ui/empty-state.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { BadgeComponent } from '../../components/ui/badge.component';
import { PaginationComponent } from '../../components/ui/pagination.component';
import { ModalComponent } from '../../components/ui/modal.component';
import { ImportCsvDialogComponent } from '../../components/nl/import-csv-dialog.component';
import { SubscriberDrawerComponent } from '../../components/nl/subscriber-drawer.component';
import {
  PlanPillComponent,
  SourcePillComponent,
  SubStatusPillComponent,
} from '../../components/nl/status-pill.component';
import { NewsletterService } from '../../core/services/newsletter.service';
import { UiService } from '../../core/services/ui.service';
import { searchSubscribers } from '../../core/data/query';
import { formatDate, formatNumber } from '../../lib/format';
import type { Plan, SubStatus, Subscriber } from '../../core/data/types';

const ALL = '__all__';
const PAGE_SIZE = 12;
const STATUSES: SubStatus[] = ['ativo', 'cancelado', 'rejeitado'];
const PLANS_LIST: Plan[] = ['gratis', 'mensal', 'anual'];

const FILTER_SELECT = 'focus-ring rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body';

@Component({
  selector: 'app-subscribers-page',
  standalone: true,
  imports: [
    FormsModule,
    TranslocoModule,
    PageHeaderComponent,
    FilterBarComponent,
    EmptyStateComponent,
    IconComponent,
    AvatarComponent,
    BadgeComponent,
    PaginationComponent,
    ModalComponent,
    ImportCsvDialogComponent,
    SubscriberDrawerComponent,
    PlanPillComponent,
    SourcePillComponent,
    SubStatusPillComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('subscribers.title')"
        [subtitle]="t('subscribers.subtitle', { count: nl.subscribers().length })"
      >
        <button
          type="button"
          (click)="importOpen.set(true)"
          class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <app-icon name="upload" [size]="16" />
          {{ t('subscribers.import') }}
        </button>
      </app-page-header>

      <div class="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        @for (s of statuses; track s) {
          <button
            type="button"
            (click)="toggleStatus(s)"
            [class]="
              'surface-card rounded-2xl border p-4 text-left transition ' +
              (status() === s ? 'border-brand-500' : 'hover:border-brand-300')
            "
          >
            <p class="text-xs text-muted">{{ t('subStatuses.' + s) }}</p>
            <p class="mt-1 text-title-sm font-bold text-heading">{{ num(countByStatus(s)) }}</p>
          </button>
        }
        <div class="surface-card rounded-2xl border p-4">
          <p class="text-xs text-muted">{{ t('subscribers.paying') }}</p>
          <p class="mt-1 text-title-sm font-bold text-heading">{{ num(payingCount()) }}</p>
        </div>
      </div>

      <app-filter-bar
        [search]="term()"
        (searchChange)="onSearch($event)"
        [searchPlaceholder]="t('subscribers.searchPlaceholder')"
      >
        <label class="flex items-center gap-2 text-sm text-muted">
          <span class="whitespace-nowrap">{{ t('common.status') }}</span>
          <select
            name="statusFilter"
            [ngModel]="status()"
            (ngModelChange)="setStatus($event)"
            [class]="filterSelect"
          >
            <option [value]="all">{{ t('common.all') }}</option>
            @for (s of statuses; track s) {
              <option [value]="s">{{ t('subStatuses.' + s) }}</option>
            }
          </select>
        </label>
        <label class="flex items-center gap-2 text-sm text-muted">
          <span class="whitespace-nowrap">{{ t('subscribers.plan') }}</span>
          <select name="planFilter" [ngModel]="plan()" (ngModelChange)="setPlan($event)" [class]="filterSelect">
            <option [value]="all">{{ t('common.all') }}</option>
            @for (p of plansList; track p) {
              <option [value]="p">{{ t('plans.' + p + '.name') }}</option>
            }
          </select>
        </label>
        <div filterAction>
          @if (selected().length > 0) {
            <button
              type="button"
              (click)="tagOpen.set(true)"
              class="inline-flex h-10 items-center gap-2 rounded-lg border border-brand-500 px-4 text-sm font-medium text-brand-600 transition hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10"
            >
              <app-icon name="tag" [size]="16" />
              {{ t('subscribers.tagSelected', { count: selected().length }) }}
            </button>
          }
        </div>
      </app-filter-bar>

      @if (filtered().length === 0) {
        <div class="surface-card rounded-2xl border">
          <app-empty-state icon="users" [title]="t('subscribers.emptyTitle')" [description]="t('subscribers.emptyDesc')">
            <button
              type="button"
              (click)="resetFilters()"
              class="inline-flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <app-icon name="refresh-cw" [size]="16" />
              {{ t('archive.clear') }}
            </button>
          </app-empty-state>
        </div>
      } @else {
        <div class="surface-card overflow-hidden rounded-2xl border">
          <div class="overflow-x-auto">
            <table class="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr class="border-b border-themed">
                  <th class="px-5 py-3">
                    <input
                      type="checkbox"
                      [checked]="allOnPageSelected()"
                      (change)="toggleAll()"
                      [attr.aria-label]="t('subscribers.selectAll')"
                      class="h-4 w-4 rounded border-themed accent-brand-500"
                    />
                  </th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('subscribers.name') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('common.status') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('subscribers.plan') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('subscribers.tags') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('subscribers.engagement') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('subscribers.joined') }}</th>
                </tr>
              </thead>
              <tbody>
                @for (s of rows(); track s.id) {
                  <tr
                    class="cursor-pointer border-b border-themed last:border-0 hover:bg-gray-50 dark:hover:bg-white/5"
                    (click)="open.set(s)"
                  >
                    <td class="px-5 py-3" (click)="$event.stopPropagation()">
                      <input
                        type="checkbox"
                        [checked]="selected().includes(s.id)"
                        (change)="toggleOne(s.id)"
                        [attr.aria-label]="s.name"
                        class="h-4 w-4 rounded border-themed accent-brand-500"
                      />
                    </td>
                    <td class="px-5 py-3">
                      <div class="flex min-w-0 items-center gap-3">
                        <app-avatar [src]="s.avatar" [name]="s.name" size="sm" />
                        <div class="min-w-0">
                          <p class="truncate font-medium text-heading">{{ s.name }}</p>
                          <p class="truncate text-xs text-muted">{{ s.email }}</p>
                          <div class="mt-0.5">
                            <app-source-pill [source]="s.source" />
                          </div>
                        </div>
                      </div>
                    </td>
                    <td class="px-5 py-3">
                      <app-sub-status-pill [status]="s.status" />
                    </td>
                    <td class="px-5 py-3">
                      <app-plan-pill [plan]="s.plan" />
                    </td>
                    <td class="px-5 py-3">
                      <div class="flex max-w-[160px] flex-wrap gap-1">
                        @if (s.tags.length === 0) {
                          <span class="text-xs text-muted">—</span>
                        }
                        @for (tg of s.tags.slice(0, 2); track tg) {
                          <app-badge color="gray">{{ tg }}</app-badge>
                        }
                        @if (s.tags.length > 2) {
                          <span class="text-xs text-muted">+{{ s.tags.length - 2 }}</span>
                        }
                      </div>
                    </td>
                    <td class="px-5 py-3">
                      <span class="text-body">
                        {{ t('subscribers.opensClicks', { opens: s.opens, clicks: s.clicks }) }}
                      </span>
                      <p class="text-xs text-muted">
                        {{ s.lastOpenAt ? date(s.lastOpenAt) : t('subscribers.neverOpened') }}
                      </p>
                    </td>
                    <td class="px-5 py-3 text-body">{{ date(s.joinedAt) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-themed px-5 py-3">
            <p class="text-xs text-muted">{{ t('subscribers.results', { count: filtered().length }) }}</p>
            @if (selected().length > 0) {
              <button type="button" (click)="selected.set([])" class="text-xs font-medium text-brand-500">
                {{ t('subscribers.clearSelection') }}
              </button>
            }
          </div>
        </div>

        <div class="mt-6">
          <app-pagination [page]="current()" [totalPages]="totalPages()" (onChange)="page.set($event)" />
        </div>
      }

      <app-subscriber-drawer [subscriber]="open()" [campaigns]="nl.campaigns()" (closed)="open.set(null)" />
      <app-import-csv-dialog [open]="importOpen()" (closed)="importOpen.set(false)" />

      <app-modal
        [open]="tagOpen()"
        (closed)="tagOpen.set(false)"
        [title]="t('subscribers.bulkTagTitle')"
        [subtitle]="t('subscribers.bulkTagSubtitle', { count: selected().length })"
        size="sm"
        [hasFooter]="true"
      >
        <input
          name="bulkTag"
          [ngModel]="bulkTag()"
          (ngModelChange)="bulkTag.set($event)"
          [placeholder]="t('subscribers.newTag')"
          class="focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted"
        />
        <div modalFooter class="flex items-center justify-end gap-2">
          <button
            type="button"
            (click)="tagOpen.set(false)"
            class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="button"
            (click)="applyTag()"
            [disabled]="!bulkTag().trim()"
            class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-40"
          >
            {{ t('common.save') }}
          </button>
        </div>
      </app-modal>
    </ng-container>
  `,
})
export class SubscribersPageComponent {
  nl = inject(NewsletterService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  protected all = ALL;
  protected statuses = STATUSES;
  protected plansList = PLANS_LIST;
  protected filterSelect = FILTER_SELECT;

  readonly term = signal('');
  readonly status = signal(ALL);
  readonly plan = signal(ALL);
  readonly page = signal(1);
  readonly selected = signal<number[]>([]);
  readonly open = signal<Subscriber | null>(null);
  readonly importOpen = signal(false);
  readonly tagOpen = signal(false);
  readonly bulkTag = signal('');

  readonly filtered = computed(() => {
    let list = searchSubscribers(this.nl.subscribers(), this.term());
    if (this.status() !== ALL) list = list.filter((s) => s.status === this.status());
    if (this.plan() !== ALL) list = list.filter((s) => s.plan === this.plan());
    return [...list].sort((a, b) => new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime());
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));
  readonly current = computed(() => Math.min(this.page(), this.totalPages()));
  readonly rows = computed(() =>
    this.filtered().slice((this.current() - 1) * PAGE_SIZE, this.current() * PAGE_SIZE)
  );
  readonly allOnPageSelected = computed(() => {
    const rows = this.rows();
    return rows.length > 0 && rows.every((r) => this.selected().includes(r.id));
  });

  readonly payingCount = computed(
    () => this.nl.subscribers().filter((x) => x.status === 'ativo' && x.plan !== 'gratis').length
  );

  constructor() {
    usePageTitle('appNav.subscribers');
  }

  countByStatus(status: SubStatus) {
    return this.nl.subscribers().filter((x) => x.status === status).length;
  }

  num(value: number) {
    return formatNumber(value, this.transloco.getActiveLang());
  }
  date(iso: string) {
    return formatDate(iso, this.transloco.getActiveLang());
  }

  onSearch(value: string) {
    this.term.set(value);
    this.page.set(1);
  }

  setStatus(value: string) {
    this.status.set(value);
    this.page.set(1);
  }

  setPlan(value: string) {
    this.plan.set(value);
    this.page.set(1);
  }

  toggleStatus(s: SubStatus) {
    this.status.set(this.status() === s ? ALL : s);
    this.page.set(1);
  }

  toggleAll() {
    const rows = this.rows();
    if (this.allOnPageSelected()) {
      this.selected.update((s) => s.filter((id) => !rows.some((r) => r.id === id)));
    } else {
      this.selected.update((s) => [...new Set([...s, ...rows.map((r) => r.id)])]);
    }
  }

  toggleOne(id: number) {
    this.selected.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  applyTag() {
    const changed = this.nl.tagSubscribers(this.selected(), this.bulkTag());
    this.tagOpen.set(false);
    this.bulkTag.set('');
    this.selected.set([]);
    this.ui.notifySuccess(this.transloco.translate('subscribers.bulkTagged', { count: changed }));
  }

  resetFilters() {
    this.term.set('');
    this.status.set(ALL);
    this.plan.set(ALL);
    this.page.set(1);
  }
}
