import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { IconComponent } from '../../components/ui/icon-base.component';
import { EmptyStateComponent } from '../../components/ui/empty-state.component';
import { IssueCardComponent } from '../../components/nl/issue-card.component';
import { NewsletterService } from '../../core/services/newsletter.service';
import {
  allCampaignTags,
  allSeries,
  groupByMonth,
  publishedCampaigns,
  searchCampaigns,
} from '../../core/data/query';

const ALL = '__all__';

const SELECT_CLASS = 'focus-ring h-11 rounded-lg border border-themed bg-transparent px-3 text-sm text-body';

@Component({
  selector: 'app-archive-page',
  standalone: true,
  imports: [FormsModule, TranslocoModule, IconComponent, EmptyStateComponent, IssueCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8" *transloco="let t">
      <header class="max-w-2xl">
        <h1 class="text-title-sm font-bold text-heading">{{ t('archive.title') }}</h1>
        <p class="mt-3 text-sm text-muted">{{ t('archive.subtitle', { count: published().length }) }}</p>
      </header>

      <div class="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div class="relative w-full lg:max-w-sm">
          <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
            <app-icon name="search" [size]="16" />
          </span>
          <input
            name="archiveSearch"
            [ngModel]="term()"
            (ngModelChange)="term.set($event)"
            [placeholder]="t('archive.searchPlaceholder')"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent pr-3 pl-9 text-sm text-body placeholder:text-muted"
          />
        </div>
        <div class="flex flex-wrap gap-3">
          <select
            name="archiveSeries"
            [ngModel]="series()"
            (ngModelChange)="series.set($event)"
            [class]="selectClass"
            [attr.aria-label]="t('archive.series')"
          >
            <option [value]="all">{{ t('archive.allSeries') }}</option>
            @for (s of seriesList(); track s) {
              <option [value]="s">{{ s }}</option>
            }
          </select>
          <select
            name="archiveTag"
            [ngModel]="tag()"
            (ngModelChange)="tag.set($event)"
            [class]="selectClass"
            [attr.aria-label]="t('archive.tag')"
          >
            <option [value]="all">{{ t('archive.allTags') }}</option>
            @for (tg of tagList(); track tg) {
              <option [value]="tg">{{ tg }}</option>
            }
          </select>
          @if (term() || series() !== all || tag() !== all) {
            <button
              type="button"
              (click)="clear()"
              class="inline-flex h-11 items-center gap-1.5 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <app-icon name="x" [size]="15" />
              {{ t('archive.clear') }}
            </button>
          }
        </div>
      </div>

      <p class="mt-4 text-xs text-muted">{{ t('archive.results', { count: filtered().length }) }}</p>

      @if (groups().length === 0) {
        <app-empty-state icon="inbox" [title]="t('archive.emptyTitle')" [description]="t('archive.emptyDesc')">
          <button
            type="button"
            (click)="clear()"
            class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <app-icon name="refresh-cw" [size]="16" />
            {{ t('archive.clear') }}
          </button>
        </app-empty-state>
      } @else {
        <div class="mt-8 space-y-10">
          @for (group of groups(); track group.key) {
            <section>
              <h2 class="mb-4 text-sm font-semibold tracking-wider text-muted uppercase">
                {{ monthLabel(group.year, group.month) }}
              </h2>
              <div class="space-y-3">
                @for (c of group.items; track c.id) {
                  <app-issue-card [campaign]="c" variant="row" />
                }
              </div>
            </section>
          }
        </div>
      }
    </div>
  `,
})
export class ArchivePageComponent {
  private nl = inject(NewsletterService);
  private transloco = inject(TranslocoService);

  protected all = ALL;
  protected selectClass = SELECT_CLASS;

  readonly term = signal('');
  readonly series = signal(ALL);
  readonly tag = signal(ALL);

  readonly published = computed(() => publishedCampaigns(this.nl.campaigns()));
  readonly seriesList = computed(() => allSeries(this.published()));
  readonly tagList = computed(() => allCampaignTags(this.published()));

  readonly filtered = computed(() => {
    let list = searchCampaigns(this.published(), this.term());
    if (this.series() !== ALL) list = list.filter((c) => c.series === this.series());
    if (this.tag() !== ALL) list = list.filter((c) => c.tags.includes(this.tag()));
    return list;
  });

  readonly groups = computed(() => groupByMonth(this.filtered()));

  constructor() {
    usePageTitle('archive.title');
  }

  clear() {
    this.term.set('');
    this.series.set(ALL);
    this.tag.set(ALL);
  }

  monthLabel(year: number, month: number) {
    const lang = this.transloco.getActiveLang();
    return new Intl.DateTimeFormat(lang === 'pt-BR' ? 'pt-BR' : lang === 'es' ? 'es-ES' : 'en-US', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(year, month, 1));
  }
}
