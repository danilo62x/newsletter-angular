import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { EmptyStateComponent } from '../../components/ui/empty-state.component';
import { KpiCardComponent } from '../../components/nl/kpi-card.component';
import { GrowthChartComponent } from '../../components/nl/growth-chart.component';
import { RateCellComponent } from '../../components/nl/rate-cell.component';
import { CampaignPillComponent } from '../../components/nl/status-pill.component';
import { NewsletterService } from '../../core/services/newsletter.service';
import {
  activeSubscribers,
  averageClickRate,
  averageOpenRate,
  canceledThisMonth,
  formatRate,
  growthSeries,
  joinedThisMonth,
  monthlyRevenue,
  netGrowthThisMonth,
  publishedCampaigns,
  rates,
  recentCancellations,
  scheduledCampaigns,
} from '../../core/data/query';
import { formatCurrency, formatDate, formatNumber } from '../../lib/format';
import type { Campaign } from '../../core/data/types';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    RouterLink,
    TranslocoModule,
    PageHeaderComponent,
    IconComponent,
    AvatarComponent,
    EmptyStateComponent,
    KpiCardComponent,
    GrowthChartComponent,
    RateCellComponent,
    CampaignPillComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('dashboard.title')" [subtitle]="t('dashboard.subtitle')">
        <a
          routerLink="/app/campanhas/nova"
          class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <app-icon name="plus" [size]="16" />
          {{ t('campaigns.new') }}
        </a>
      </app-page-header>

      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <app-kpi-card
          [title]="t('dashboard.kpi.subscribers')"
          [value]="num(active())"
          icon="users"
          accent="brand"
          [hint]="t('dashboard.kpi.subscribersHint', { total: nl.subscribers().length })"
        />
        <app-kpi-card
          [title]="t('dashboard.kpi.growth')"
          [value]="netLabel()"
          icon="trending-up"
          [accent]="net() >= 0 ? 'success' : 'error'"
          [trend]="net() >= 0 ? 'up' : 'down'"
          [trendValue]="t('dashboard.kpi.thisMonth')"
          [hint]="t('dashboard.kpi.growthHint', { joined: joined(), canceled: canceled() })"
        />
        <app-kpi-card
          [title]="t('metrics.openRate')"
          [value]="rate(openRate())"
          icon="mail-open"
          accent="info"
          [hint]="t('dashboard.kpi.averageHint')"
        />
        <app-kpi-card
          [title]="t('dashboard.kpi.revenue')"
          [value]="currency(revenue())"
          icon="dollar"
          accent="warning"
          [hint]="t('dashboard.kpi.revenueHint')"
        />
      </div>

      <div class="mt-6 grid gap-6 xl:grid-cols-3">
        <div class="surface-card rounded-2xl border border-themed p-5 shadow-theme-sm md:p-6 xl:col-span-2">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0">
              <h2 class="text-base font-semibold text-heading">{{ t('dashboard.chart.title') }}</h2>
              <p class="mt-0.5 text-xs text-muted">{{ t('dashboard.chart.subtitle') }}</p>
            </div>
            <span class="text-xs text-muted">{{ t('dashboard.chart.lastMonths', { count: 12 }) }}</span>
          </div>
          <div class="mt-4">
            <app-growth-chart [points]="growth()" mode="total" />
          </div>
        </div>

        <div class="surface-card rounded-2xl border border-themed p-5 shadow-theme-sm md:p-6">
          <h2 class="text-base font-semibold text-heading">{{ t('dashboard.upcoming.title') }}</h2>
          @if (upcoming().length === 0) {
            <p class="mt-6 text-sm text-muted">{{ t('dashboard.upcoming.empty') }}</p>
          } @else {
            <ul class="mt-4 space-y-3">
              @for (c of upcoming(); track c.id) {
                <li>
                  <a
                    [routerLink]="['/app/campanhas', c.id]"
                    class="block rounded-xl border border-themed p-3 transition hover:border-brand-300"
                  >
                    <div class="flex items-start justify-between gap-2">
                      <p class="min-w-0 flex-1 truncate text-sm font-medium text-heading">{{ c.title }}</p>
                      <app-campaign-pill [campaign]="c" />
                    </div>
                    <p class="mt-1 text-xs text-muted">{{ c.scheduledAt ? date(c.scheduledAt) : '—' }}</p>
                  </a>
                </li>
              }
            </ul>
          }

          <div class="mt-6 border-t border-themed pt-5">
            <h3 class="text-sm font-semibold text-heading">{{ t('dashboard.clickRate') }}</h3>
            <div class="mt-2">
              <app-rate-cell [value]="clickRate()" [bar]="true" [max]="0.4" [label]="t('dashboard.kpi.averageHint')" />
            </div>
          </div>
        </div>
      </div>

      <div class="mt-6 grid gap-6 xl:grid-cols-3">
        <div class="surface-card rounded-2xl border border-themed p-5 shadow-theme-sm md:p-6 xl:col-span-2">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-base font-semibold text-heading">{{ t('dashboard.latest.title') }}</h2>
            <a routerLink="/app/campanhas" class="text-xs font-medium text-brand-500">{{ t('common.viewAll') }}</a>
          </div>

          @if (latest().length === 0) {
            <app-empty-state
              icon="send"
              [title]="t('dashboard.latest.emptyTitle')"
              [description]="t('dashboard.latest.emptyDesc')"
            />
          } @else {
            <div class="mt-4 overflow-x-auto">
              <table class="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr class="border-b border-themed">
                    <th class="py-2.5 pr-4 font-medium text-muted">{{ t('campaigns.campaign') }}</th>
                    <th class="px-4 py-2.5 font-medium text-muted">{{ t('campaigns.sentAt') }}</th>
                    <th class="px-4 py-2.5 font-medium text-muted">{{ t('metrics.openRate') }}</th>
                    <th class="py-2.5 pl-4 font-medium text-muted">{{ t('metrics.clickRate') }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of latest(); track c.id) {
                    @let r = rateOf(c);
                    <tr class="border-b border-themed last:border-0">
                      <td class="py-3 pr-4">
                        <a
                          [routerLink]="['/app/campanhas', c.id]"
                          class="block max-w-[220px] truncate font-medium text-heading hover:text-brand-500"
                        >
                          {{ c.title }}
                        </a>
                        <p class="text-xs text-muted">{{ t('campaigns.sentCount', { count: c.sent }) }}</p>
                      </td>
                      <td class="px-4 py-3 text-body">{{ c.sentAt ? date(c.sentAt) : '—' }}</td>
                      <td class="px-4 py-3">
                        <app-rate-cell [value]="r.openRate" [bar]="true" [max]="0.8" tone="success" />
                      </td>
                      <td class="py-3 pl-4">
                        <app-rate-cell [value]="r.clickRate" [bar]="true" [max]="0.4" />
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <div class="surface-card rounded-2xl border border-themed p-5 shadow-theme-sm md:p-6">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-base font-semibold text-heading">{{ t('dashboard.churn.title') }}</h2>
            <a routerLink="/app/assinantes" class="text-xs font-medium text-brand-500">{{ t('common.viewAll') }}</a>
          </div>
          <p class="mt-0.5 text-xs text-muted">{{ t('dashboard.churn.subtitle') }}</p>

          @if (churn().length === 0) {
            <p class="mt-6 text-sm text-muted">{{ t('dashboard.churn.empty') }}</p>
          } @else {
            <ul class="mt-4 space-y-3">
              @for (s of churn(); track s.id) {
                <li class="flex items-center gap-3">
                  <app-avatar [src]="s.avatar" [name]="s.name" size="sm" />
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-sm font-medium text-heading">{{ s.name }}</p>
                    <p class="truncate text-xs text-muted">{{ s.email }}</p>
                  </div>
                  <span class="shrink-0 text-xs text-muted">{{ s.canceledAt ? date(s.canceledAt) : '' }}</span>
                </li>
              }
            </ul>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class DashboardPageComponent {
  nl = inject(NewsletterService);
  private transloco = inject(TranslocoService);

  readonly active = computed(() => activeSubscribers(this.nl.subscribers()).length);
  readonly net = computed(() => netGrowthThisMonth(this.nl.subscribers()));
  readonly joined = computed(() => joinedThisMonth(this.nl.subscribers()));
  readonly canceled = computed(() => canceledThisMonth(this.nl.subscribers()));
  readonly openRate = computed(() => averageOpenRate(this.nl.campaigns()));
  readonly clickRate = computed(() => averageClickRate(this.nl.campaigns()));
  readonly revenue = computed(() => monthlyRevenue(this.nl.subscribers()));

  readonly growth = computed(() => growthSeries(this.nl.subscribers(), 12, this.transloco.getActiveLang()));
  readonly latest = computed(() => publishedCampaigns(this.nl.campaigns()).slice(0, 5));
  readonly upcoming = computed(() => scheduledCampaigns(this.nl.campaigns()).slice(0, 3));
  readonly churn = computed(() => recentCancellations(this.nl.subscribers(), 5));

  readonly netLabel = computed(() => {
    const n = this.net();
    return `${n >= 0 ? '+' : ''}${formatNumber(n, this.transloco.getActiveLang())}`;
  });

  constructor() {
    usePageTitle('appNav.dashboard');
  }

  rateOf(c: Campaign) {
    return rates(c);
  }
  rate(value: number | null) {
    return formatRate(value, this.transloco.getActiveLang());
  }
  num(value: number) {
    return formatNumber(value, this.transloco.getActiveLang());
  }
  currency(value: number) {
    return formatCurrency(value, this.transloco.getActiveLang());
  }
  date(iso: string) {
    return formatDate(iso, this.transloco.getActiveLang());
  }
}
