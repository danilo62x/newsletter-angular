import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { FilterBarComponent } from '../../components/ui/filter-bar.component';
import { EmptyStateComponent } from '../../components/ui/empty-state.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { ModalComponent } from '../../components/ui/modal.component';
import { CampaignRowComponent } from '../../components/nl/campaign-row.component';
import { NewsletterService } from '../../core/services/newsletter.service';
import { UiService } from '../../core/services/ui.service';
import { countByStatus, lateCampaigns, searchCampaigns } from '../../core/data/query';
import type { CampaignStatus } from '../../core/data/types';

const ALL = '__all__';
const STATUSES: CampaignStatus[] = ['rascunho', 'agendada', 'enviada'];

const FILTER_SELECT = 'focus-ring rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body';

@Component({
  selector: 'app-campaigns-page',
  standalone: true,
  imports: [
    RouterLink,
    FormsModule,
    TranslocoModule,
    PageHeaderComponent,
    FilterBarComponent,
    EmptyStateComponent,
    IconComponent,
    ModalComponent,
    CampaignRowComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('campaigns.title')" [subtitle]="t('campaigns.subtitle')">
        <a
          routerLink="/app/campanhas/nova"
          class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <app-icon name="plus" [size]="16" />
          {{ t('campaigns.new') }}
        </a>
      </app-page-header>

      <div class="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        @for (s of statuses; track s) {
          <button
            type="button"
            (click)="status.set(status() === s ? all : s)"
            [class]="
              'surface-card rounded-2xl border p-4 text-left transition ' +
              (status() === s ? 'border-brand-500' : 'hover:border-brand-300')
            "
          >
            <p class="text-xs text-muted">{{ t('campaignStatuses.' + s) }}</p>
            <p class="mt-1 text-title-sm font-bold text-heading">{{ count(s) }}</p>
          </button>
        }
        <div
          [class]="
            'surface-card rounded-2xl border p-4 ' + (late() > 0 ? 'border-error-300 dark:border-error-500/40' : '')
          "
        >
          <p class="text-xs text-muted">{{ t('campaignStatuses.atrasada') }}</p>
          <p [class]="'mt-1 text-title-sm font-bold ' + (late() > 0 ? 'text-error-500' : 'text-heading')">
            {{ late() }}
          </p>
        </div>
      </div>

      <app-filter-bar
        [search]="term()"
        (searchChange)="term.set($event)"
        [searchPlaceholder]="t('campaigns.searchPlaceholder')"
      >
        <label class="flex items-center gap-2 text-sm text-muted">
          <span class="whitespace-nowrap">{{ t('common.status') }}</span>
          <select
            name="statusFilter"
            [ngModel]="status()"
            (ngModelChange)="status.set($event)"
            [class]="filterSelect"
          >
            <option [value]="all">{{ t('common.all') }}</option>
            @for (s of statuses; track s) {
              <option [value]="s">{{ t('campaignStatuses.' + s) }}</option>
            }
          </select>
        </label>
        <label class="flex items-center gap-2 text-sm text-muted">
          <span class="whitespace-nowrap">{{ t('campaigns.segment') }}</span>
          <select
            name="segmentFilter"
            [ngModel]="segment()"
            (ngModelChange)="segment.set($event)"
            [class]="filterSelect"
          >
            <option [value]="all">{{ t('common.all') }}</option>
            <option value="none">{{ t('campaigns.allSubscribers') }}</option>
            @for (s of nl.segments(); track s.id) {
              <option [value]="s.id">{{ s.name }}</option>
            }
          </select>
        </label>
      </app-filter-bar>

      @if (filtered().length === 0) {
        <div class="surface-card rounded-2xl border">
          <app-empty-state icon="send" [title]="t('campaigns.emptyTitle')" [description]="t('campaigns.emptyDesc')">
            <button
              type="button"
              (click)="clear()"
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
            <table class="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr class="border-b border-themed">
                  <th class="px-5 py-3 font-medium text-muted">{{ t('campaigns.campaign') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('campaigns.date') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('campaigns.recipients') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('metrics.openRate') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('metrics.clickRate') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('metrics.unsubRate') }}</th>
                  <th class="px-5 py-3 text-right font-medium text-muted">{{ t('common.actions') }}</th>
                </tr>
              </thead>
              <tbody>
                @for (c of filtered(); track c.id) {
                  <tr
                    app-campaign-row
                    [campaign]="c"
                    [segments]="nl.segments()"
                    [subscribers]="nl.subscribers()"
                    (duplicated)="duplicate($event)"
                    (removed)="toRemove.set($event)"
                  ></tr>
                }
              </tbody>
            </table>
          </div>
          <p class="border-t border-themed px-5 py-3 text-xs text-muted">
            {{ t('campaigns.results', { count: filtered().length }) }}
          </p>
        </div>
      }

      <app-modal
        [open]="toRemove() !== null"
        (closed)="toRemove.set(null)"
        [title]="t('campaigns.removeTitle')"
        size="sm"
        [hasFooter]="true"
      >
        <p class="text-sm text-muted">{{ t('campaigns.removeDesc') }}</p>
        <div modalFooter class="flex items-center justify-end gap-2">
          <button
            type="button"
            (click)="toRemove.set(null)"
            class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="button"
            (click)="confirmRemove()"
            class="rounded-lg bg-error-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-error-600"
          >
            {{ t('common.remove') }}
          </button>
        </div>
      </app-modal>
    </ng-container>
  `,
})
export class CampaignsPageComponent {
  nl = inject(NewsletterService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private router = inject(Router);

  protected all = ALL;
  protected statuses = STATUSES;
  protected filterSelect = FILTER_SELECT;

  readonly term = signal('');
  readonly status = signal<string>(ALL);
  readonly segment = signal<string>(ALL);
  readonly toRemove = signal<number | null>(null);

  readonly late = computed(() => lateCampaigns(this.nl.campaigns()).length);

  readonly filtered = computed(() => {
    let list = searchCampaigns(this.nl.campaigns(), this.term());
    const status = this.status();
    const segment = this.segment();
    if (status !== ALL) list = list.filter((c) => c.status === status);
    if (segment !== ALL) {
      list =
        segment === 'none'
          ? list.filter((c) => c.segmentId === null)
          : list.filter((c) => String(c.segmentId) === segment);
    }
    return [...list].sort((a, b) => {
      const at = new Date(a.sentAt ?? a.scheduledAt ?? 0).getTime();
      const bt = new Date(b.sentAt ?? b.scheduledAt ?? 0).getTime();
      return bt - at || b.id - a.id;
    });
  });

  constructor() {
    usePageTitle('appNav.campaigns');
  }

  count(status: CampaignStatus) {
    return countByStatus(this.nl.campaigns(), status);
  }

  clear() {
    this.term.set('');
    this.status.set(ALL);
    this.segment.set(ALL);
  }

  duplicate(id: number) {
    const copy = this.nl.duplicateCampaign(id);
    if (copy) {
      this.ui.notifySuccess(this.transloco.translate('campaigns.duplicated'));
      this.router.navigate(['/app/campanhas', copy.id]);
    }
  }

  confirmRemove() {
    const id = this.toRemove();
    if (id === null) return;
    this.nl.removeCampaign(id);
    this.toRemove.set(null);
    this.ui.notifySuccess(this.transloco.translate('campaigns.removed'));
  }
}
