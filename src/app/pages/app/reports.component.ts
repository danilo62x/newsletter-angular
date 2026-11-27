import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { usePageTitle } from '../../core/page-title';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { ApexChartComponent } from '../../components/ui/apex-chart.component';
import { EmptyStateComponent } from '../../components/ui/empty-state.component';
import { KpiCardComponent } from '../../components/nl/kpi-card.component';
import { RateCellComponent } from '../../components/nl/rate-cell.component';
import { GrowthChartComponent } from '../../components/nl/growth-chart.component';
import { AbTestCompareComponent } from '../../components/nl/ab-test-compare.component';
import { NewsletterService } from '../../core/services/newsletter.service';
import {
  abCampaigns,
  averageClickRate,
  averageOpenRate,
  averageUnsubRate,
  bestHours,
  campaignPerformance,
  formatRate,
  growthSeries,
  linkClicks,
  publishedCampaigns,
} from '../../core/data/query';
import { formatDate, formatNumber } from '../../lib/format';

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [
    RouterLink,
    FormsModule,
    TranslocoModule,
    PageHeaderComponent,
    IconComponent,
    ApexChartComponent,
    EmptyStateComponent,
    KpiCardComponent,
    RateCellComponent,
    GrowthChartComponent,
    AbTestCompareComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('reports.title')" [subtitle]="t('reports.subtitle')" [hasAction]="false" />

      @if (sentCount() === 0) {
        <div class="surface-card rounded-2xl border">
          <app-empty-state
            icon="bar-chart"
            [title]="t('reports.emptyTitle')"
            [description]="t('reports.emptyDesc')"
          />
        </div>
      } @else {
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <app-kpi-card
            [title]="t('reports.sentCampaigns')"
            [value]="sentCount()"
            icon="send"
            accent="brand"
            [hint]="t('reports.sentHint')"
          />
          <app-kpi-card
            [title]="t('metrics.openRate')"
            [value]="rate(openRate())"
            icon="mail-open"
            accent="success"
            [hint]="t('reports.weighted')"
          />
          <app-kpi-card
            [title]="t('metrics.clickRate')"
            [value]="rate(clickRate())"
            icon="mouse-pointer"
            accent="info"
            [hint]="t('reports.weighted')"
          />
          <app-kpi-card
            [title]="t('metrics.unsubRate')"
            [value]="rate(unsubRate())"
            icon="user-minus"
            accent="error"
            [hint]="t('reports.weighted')"
          />
        </div>

        <!-- Abertura e cliques por campanha -->
        <div class="surface-card mt-6 rounded-2xl border p-5 shadow-theme-sm md:p-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0">
              <h2 class="text-base font-semibold text-heading">{{ t('reports.byCampaign') }}</h2>
              <p class="mt-0.5 text-xs text-muted">{{ t('reports.byCampaignHint') }}</p>
            </div>
          </div>
          <div class="mt-4">
            <app-apex-chart
              type="bar"
              [height]="340"
              [series]="campaignSeries()"
              [options]="campaignOptions()"
            />
          </div>
        </div>

        <div class="mt-6 grid gap-6 xl:grid-cols-2">
          <!-- Cliques por link -->
          <div class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm md:p-6">
            <h2 class="text-base font-semibold text-heading">{{ t('reports.byLink') }}</h2>
            <p class="mt-0.5 text-xs text-muted">{{ t('reports.byLinkHint') }}</p>

            @if (links().length === 0) {
              <p class="mt-6 text-sm text-muted">{{ t('reports.noLinks') }}</p>
            } @else {
              <ul class="mt-4 space-y-3">
                @for (link of links(); track link.url) {
                  <li class="min-w-0">
                    <div class="flex items-baseline justify-between gap-3">
                      <span class="min-w-0 truncate text-sm font-medium text-heading">{{ link.label }}</span>
                      <span class="shrink-0 text-sm font-semibold text-brand-500">{{ num(link.clicks) }}</span>
                    </div>
                    <p class="truncate text-xs text-muted">{{ link.url }}</p>
                    <div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                      <div class="h-full rounded-full bg-brand-500" [style.width.%]="(link.clicks / maxClicks()) * 100"></div>
                    </div>
                  </li>
                }
              </ul>
            }
          </div>

          <!-- Melhores horários -->
          <div class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm md:p-6">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="min-w-0">
                <h2 class="text-base font-semibold text-heading">{{ t('reports.bestHours') }}</h2>
                <p class="mt-0.5 text-xs text-muted">{{ t('reports.bestHoursHint') }}</p>
              </div>
              @if (bestHour(); as best) {
                <span
                  class="inline-flex items-center gap-1.5 rounded-full bg-success-50 px-3 py-1 text-xs font-medium text-success-700 dark:bg-success-500/15 dark:text-success-500"
                >
                  <app-icon name="clock" [size]="12" />
                  {{ t('reports.bestHourBadge', { hour: hourLabel(best.hour), rate: rate0(best.openRate) }) }}
                </span>
              }
            </div>
            <div class="mt-4">
              <app-apex-chart type="bar" [height]="260" [series]="hourSeries()" [options]="hourOptions()" />
            </div>
          </div>
        </div>

        <!-- Crescimento vs cancelamento -->
        <div class="surface-card mt-6 rounded-2xl border p-5 shadow-theme-sm md:p-6">
          <h2 class="text-base font-semibold text-heading">{{ t('reports.growthVsChurn') }}</h2>
          <p class="mt-0.5 text-xs text-muted">{{ t('reports.growthVsChurnHint') }}</p>
          <div class="mt-4">
            <app-growth-chart [points]="growth()" mode="net" [height]="320" />
          </div>
        </div>

        <!-- Teste A/B -->
        <div class="surface-card mt-6 rounded-2xl border p-5 shadow-theme-sm md:p-6">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0">
              <h2 class="text-base font-semibold text-heading">{{ t('reports.abTitle') }}</h2>
              <p class="mt-0.5 text-xs text-muted">{{ t('reports.abHint') }}</p>
            </div>
            @if (abList().length > 1) {
              <select
                name="abSelect"
                [ngModel]="abIndex()"
                (ngModelChange)="abIndex.set(+$event)"
                class="focus-ring rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body"
                [attr.aria-label]="t('reports.abTitle')"
              >
                @for (c of abList(); track c.id) {
                  <option [value]="$index">{{ c.title }}</option>
                }
              </select>
            }
          </div>
          @if (currentAb(); as ab) {
            <app-ab-test-compare [campaign]="ab" [bare]="true" />
          } @else {
            <p class="rounded-xl border border-dashed border-themed px-4 py-6 text-center text-sm text-muted">
              {{ t('reports.noAb') }}
            </p>
          }
        </div>

        <!-- Tabela completa -->
        <div class="surface-card mt-6 overflow-hidden rounded-2xl border">
          <div class="border-b border-themed px-5 py-4">
            <h2 class="text-base font-semibold text-heading">{{ t('reports.tableTitle') }}</h2>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr class="border-b border-themed">
                  <th class="px-5 py-3 font-medium text-muted">{{ t('campaigns.campaign') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('campaigns.sentAt') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('metrics.sent') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('metrics.openRate') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('metrics.clickRate') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('metrics.ctor') }}</th>
                  <th class="px-5 py-3 font-medium text-muted">{{ t('metrics.bounceRate') }}</th>
                </tr>
              </thead>
              <tbody>
                @for (row of performance(); track row.campaign.id) {
                  <tr class="border-b border-themed last:border-0 hover:bg-gray-50 dark:hover:bg-white/5">
                    <td class="px-5 py-3">
                      <a
                        [routerLink]="['/app/campanhas', row.campaign.id]"
                        class="block max-w-[240px] truncate font-medium text-heading hover:text-brand-500"
                      >
                        {{ row.campaign.title }}
                      </a>
                    </td>
                    <td class="px-5 py-3 text-body">{{ row.campaign.sentAt ? date(row.campaign.sentAt) : '—' }}</td>
                    <td class="px-5 py-3 text-body">{{ num(row.campaign.sent) }}</td>
                    <td class="px-5 py-3"><app-rate-cell [value]="row.rates.openRate" /></td>
                    <td class="px-5 py-3"><app-rate-cell [value]="row.rates.clickRate" /></td>
                    <td class="px-5 py-3"><app-rate-cell [value]="row.rates.ctor" /></td>
                    <td class="px-5 py-3"><app-rate-cell [value]="row.rates.bounceRate" /></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </ng-container>
  `,
})
export class ReportsPageComponent {
  private nl = inject(NewsletterService);
  private transloco = inject(TranslocoService);

  readonly lang = signal(this.transloco.getActiveLang());
  readonly abIndex = signal(0);

  readonly performance = computed(() => campaignPerformance(this.nl.campaigns()));
  readonly links = computed(() => linkClicks(this.nl.campaigns()));
  readonly hours = computed(() => bestHours(this.nl.campaigns()));
  readonly growth = computed(() => growthSeries(this.nl.subscribers(), 12, this.lang()));
  readonly abList = computed(() => abCampaigns(this.nl.campaigns()));
  readonly currentAb = computed(() => this.abList()[this.abIndex()]);

  readonly sentCount = computed(() => publishedCampaigns(this.nl.campaigns()).length);
  readonly openRate = computed(() => averageOpenRate(this.nl.campaigns()));
  readonly clickRate = computed(() => averageClickRate(this.nl.campaigns()));
  readonly unsubRate = computed(() => averageUnsubRate(this.nl.campaigns()));

  readonly chartCampaigns = computed(() => this.performance().slice(0, 10).reverse());
  readonly bestHour = computed(() => {
    const hours = this.hours();
    return hours.length ? [...hours].sort((a, b) => b.openRate - a.openRate)[0] : null;
  });
  readonly maxClicks = computed(() => this.links()[0]?.clicks || 1);

  readonly campaignSeries = computed<ApexOptions['series']>(() => [
    {
      name: this.transloco.translate('metrics.openRate', {}, this.lang()),
      data: this.chartCampaigns().map((p) => Number(((p.rates.openRate ?? 0) * 100).toFixed(1))),
    },
    {
      name: this.transloco.translate('metrics.clickRate', {}, this.lang()),
      data: this.chartCampaigns().map((p) => Number(((p.rates.clickRate ?? 0) * 100).toFixed(1))),
    },
  ]);

  readonly campaignOptions = computed<ApexOptions>(() => ({
    colors: ['#12b76a', '#465fff'],
    xaxis: {
      categories: this.chartCampaigns().map((p) =>
        p.campaign.title.length > 22 ? `${p.campaign.title.slice(0, 22)}…` : p.campaign.title
      ),
      labels: { rotate: -35, trim: true },
    },
    yaxis: { labels: { formatter: (v: number) => `${Math.round(v)}%` } },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '60%' } },
    legend: { show: true, position: 'top', horizontalAlign: 'right' },
    tooltip: { y: { formatter: (v: number) => `${v}%` } },
  }));

  readonly hourSeries = computed<ApexOptions['series']>(() => [
    {
      name: this.transloco.translate('metrics.openRate', {}, this.lang()),
      data: this.hours().map((h) => Number((h.openRate * 100).toFixed(1))),
    },
  ]);

  readonly hourOptions = computed<ApexOptions>(() => ({
    colors: ['#f79009'],
    xaxis: { categories: this.hours().map((h) => `${String(h.hour).padStart(2, '0')}h`) },
    yaxis: { labels: { formatter: (v: number) => `${Math.round(v)}%` } },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '50%' } },
    tooltip: { y: { formatter: (v: number) => `${v}%` } },
  }));

  constructor() {
    usePageTitle('appNav.reports');
    this.transloco.langChanges$.subscribe((lang) => this.lang.set(lang));
  }

  rate(value: number | null) {
    return formatRate(value, this.lang());
  }
  rate0(value: number | null) {
    return formatRate(value, this.lang(), 0);
  }
  num(value: number) {
    return formatNumber(value, this.lang());
  }
  date(iso: string) {
    return formatDate(iso, this.lang());
  }
  hourLabel(hour: number) {
    return `${String(hour).padStart(2, '0')}:00`;
  }
}
