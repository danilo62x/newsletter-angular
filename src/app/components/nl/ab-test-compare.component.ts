import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { IconComponent } from '../ui/icon-base.component';
import { abVariants, formatRate } from '../../core/data/query';
import { formatNumber } from '../../lib/format';
import type { AbVariant, Campaign } from '../../core/data/types';

/**
 * Teste A/B de assunto: as duas variantes lado a lado, com a vencedora
 * (maior abertura) marcada. A divisão dos envios é derivada da campanha.
 */
@Component({
  selector: 'app-ab-test-compare',
  standalone: true,
  imports: [NgTemplateOutlet, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      @if (!variants()) {
        <p class="rounded-xl border border-dashed border-themed px-4 py-6 text-center text-sm text-muted">
          {{ t('reports.noAb') }}
        </p>
      } @else if (bare) {
        <ng-container *ngTemplateOutlet="inner; context: { t: t }" />
      } @else {
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-base font-semibold text-heading">{{ t('reports.abTitle') }}</h3>
            <span class="truncate text-xs text-muted">{{ campaign.title }}</span>
          </div>
          <ng-container *ngTemplateOutlet="inner; context: { t: t }" />
        </div>
      }
    </ng-container>

    <ng-template #inner let-t="t">
      <div class="grid gap-4 sm:grid-cols-2">
        @for (v of variants() ?? []; track v.key) {
          <div
            [class]="
              'relative rounded-xl border p-4 transition ' +
              (v.winner
                ? 'border-success-300 bg-success-50/60 dark:border-success-500/40 dark:bg-success-500/10'
                : 'border-themed')
            "
          >
            <div class="flex items-center justify-between gap-2">
              <span
                [class]="
                  'flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ' +
                  (v.winner
                    ? 'bg-success-500 text-white'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300')
                "
              >
                {{ v.key }}
              </span>
              @if (v.winner) {
                <span
                  class="inline-flex items-center gap-1 rounded-full bg-success-500 px-2 py-0.5 text-[11px] font-semibold text-white"
                >
                  <app-icon name="crown" [size]="11" />
                  {{ t('reports.winner') }}
                </span>
              }
            </div>

            <p class="mt-3 text-sm font-medium text-heading">{{ v.subject }}</p>

            <div class="mt-4 flex items-end justify-between gap-2">
              <div class="min-w-0">
                <p class="text-title-sm font-bold text-heading">{{ rate(v.openRate) }}</p>
                <p class="text-xs text-muted">{{ t('metrics.openRate') }}</p>
              </div>
              <p class="text-right text-xs text-muted">
                {{ t('reports.abSplit', { opened: num(v.opened), sent: num(v.sent) }) }}
              </p>
            </div>

            <div class="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
              <div
                [class]="'h-full rounded-full ' + (v.winner ? 'bg-success-500' : 'bg-gray-300 dark:bg-gray-600')"
                [style.width.%]="(v.openRate / best()) * 100"
              ></div>
            </div>
          </div>
        }
      </div>
    </ng-template>
  `,
})
export class AbTestCompareComponent {
  private transloco = inject(TranslocoService);

  @Input({ required: true }) campaign!: Campaign;
  /** Sem moldura, para encaixar dentro de outro cartão. */
  @Input() bare = false;

  variants(): AbVariant[] | null {
    return abVariants(this.campaign);
  }

  best() {
    const v = this.variants();
    if (!v) return 0.0001;
    return Math.max(...v.map((x) => x.openRate), 0.0001);
  }

  rate(value: number | null) {
    return formatRate(value, this.transloco.getActiveLang());
  }

  num(value: number) {
    return formatNumber(value, this.transloco.getActiveLang());
  }
}
