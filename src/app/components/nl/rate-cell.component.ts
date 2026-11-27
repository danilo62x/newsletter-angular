import { ChangeDetectionStrategy, Component, Input, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { formatRate } from '../../core/data/query';

type Tone = 'brand' | 'success' | 'warning' | 'error';

const BAR: Record<Tone, string> = {
  brand: 'bg-brand-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  error: 'bg-error-500',
};

/**
 * Uma taxa derivada. O componente nunca recebe porcentagem pronta: recebe o
 * número calculado em `query.ts` (ou `null`) e decide como mostrar.
 */
@Component({
  selector: 'app-rate-cell',
  standalone: true,
  imports: [TranslocoModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div class="min-w-0" *transloco="let t">
      <div class="flex items-baseline gap-1.5">
        <span [class]="'text-sm font-semibold ' + (empty() ? 'text-muted' : 'text-heading')">{{ rate() }}</span>
        @if (label) {
          <span class="truncate text-xs text-muted">{{ label }}</span>
        }
      </div>
      @if (bar) {
        <div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
          <div
            [class]="'h-full rounded-full ' + (empty() ? 'bg-gray-300 dark:bg-gray-700' : barClass())"
            [style.width.%]="width()"
          ></div>
        </div>
      }
      @if (empty()) {
        <span class="sr-only">{{ t('metrics.notSentYet') }}</span>
      }
    </div>
  `,
})
export class RateCellComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  constructor() {
    this.transloco.langChanges$.pipe(takeUntilDestroyed()).subscribe((l) => this.lang.set(l));
  }

  /** `null` quando a campanha ainda não foi enviada — mostra "—", nunca 0%. */
  @Input() value: number | null = null;
  @Input() label?: string;
  /** Barrinha proporcional; `max` normaliza a largura entre as linhas. */
  @Input() bar = false;
  @Input() max = 1;
  @Input() tone: Tone = 'brand';

  empty(): boolean {
    return this.value === null;
  }

  rate(): string {
    return formatRate(this.value, this.lang());
  }

  barClass(): string {
    return BAR[this.tone];
  }

  width(): number {
    return Math.min(100, ((this.value ?? 0) / (this.max || 1)) * 100);
  }
}
