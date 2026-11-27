import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import type { ApexOptions } from 'apexcharts';
import { ApexChartComponent } from '../ui/apex-chart.component';
import { formatCompact } from '../../lib/format';
import type { GrowthPoint } from '../../core/data/types';

/** Série de crescimento da lista — derivada das datas dos assinantes. */
@Component({
  selector: 'app-growth-chart',
  standalone: true,
  imports: [ApexChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <app-apex-chart
      [type]="_mode() === 'net' ? 'bar' : 'area'"
      [height]="_height()"
      [series]="series()"
      [options]="options()"
    />
  `,
})
export class GrowthChartComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  constructor() {
    this.transloco.langChanges$.pipe(takeUntilDestroyed()).subscribe((l) => this.lang.set(l));
  }

  @Input({ required: true }) set points(v: GrowthPoint[]) {
    this._points.set(v);
  }
  /** `total` mostra o tamanho da lista; `net` compara entradas e saídas. */
  @Input() set mode(v: 'total' | 'net') {
    this._mode.set(v);
  }
  @Input() set height(v: number) {
    this._height.set(v);
  }

  protected readonly _points = signal<GrowthPoint[]>([]);
  protected readonly _mode = signal<'total' | 'net'>('total');
  protected readonly _height = signal(300);

  protected readonly series = computed<ApexOptions['series']>(() => {
    const points = this._points();
    const lang = this.lang();
    if (this._mode() === 'net') {
      return [
        { name: this.transloco.translate('reports.newSubs', {}, lang), data: points.map((p) => p.novos) },
        {
          name: this.transloco.translate('reports.canceledSubs', {}, lang),
          data: points.map((p) => -p.cancelados),
        },
      ];
    }
    return [
      {
        name: this.transloco.translate('dashboard.chart.listSize', {}, lang),
        data: points.map((p) => p.total),
      },
    ];
  });

  protected readonly options = computed<ApexOptions>(() => {
    const categories = this._points().map((p) => p.label);
    const lang = this.lang();
    if (this._mode() === 'net') {
      return {
        colors: ['#12b76a', '#f04438'],
        chart: { stacked: true },
        xaxis: { categories },
        yaxis: { labels: { formatter: (v: number) => String(Math.abs(Math.round(v))) } },
        plotOptions: { bar: { borderRadius: 4, columnWidth: '55%' } },
        tooltip: { y: { formatter: (v: number) => String(Math.abs(Math.round(v))) } },
        legend: { show: true, position: 'top', horizontalAlign: 'right' },
      };
    }
    return {
      xaxis: { categories },
      yaxis: { labels: { formatter: (v: number) => formatCompact(Math.round(v), lang) } },
      fill: { type: 'gradient', gradient: { opacityFrom: 0.4, opacityTo: 0.05 } },
    };
  });
}
