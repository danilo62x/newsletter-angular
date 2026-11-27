import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { IconComponent } from '../ui/icon-base.component';
import { SwitchToggleComponent } from '../ui/switch-toggle.component';
import { RateCellComponent } from './rate-cell.component';
import { automationOpenRate, automationSent, stepOffsets, stepOpenRate } from '../../core/data/query';
import { formatNumber } from '../../lib/format';
import type { Automation, AutomationTrigger } from '../../core/data/types';

const TRIGGER_ICON: Record<AutomationTrigger, string> = {
  inscricao: 'user-plus',
  'plano-pago': 'crown',
  tag: 'tag',
};

/** Sequência: gatilho, depois os passos com a espera entre eles. */
@Component({
  selector: 'app-automation-flow',
  standalone: true,
  imports: [TranslocoModule, IconComponent, SwitchToggleComponent, RateCellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6" *transloco="let t">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="flex min-w-0 items-start gap-3">
          <span
            [class]="
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ' +
              (automation.active
                ? 'bg-success-50 text-success-600 dark:bg-success-500/15'
                : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400')
            "
          >
            <app-icon [name]="triggerIcon()" [size]="20" />
          </span>
          <div class="min-w-0">
            <h3 class="text-base font-semibold text-heading">{{ automation.name }}</h3>
            <p class="mt-0.5 text-xs text-muted">
              {{ t('automations.triggerLabel') }}: {{ t('automations.triggers.' + automation.trigger) }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <span [class]="'text-xs font-medium ' + (automation.active ? 'text-success-600' : 'text-muted')">
            {{ automation.active ? t('automations.active') : t('automations.paused') }}
          </span>
          <app-switch-toggle [checked]="automation.active" (changed)="toggled.emit(automation.id)" />
          @if (removable) {
            <button
              type="button"
              (click)="removed.emit(automation.id)"
              class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500"
              [attr.aria-label]="t('common.remove')"
            >
              <app-icon name="trash" [size]="15" />
            </button>
          }
        </div>
      </div>

      <div class="mt-5 grid gap-4 sm:grid-cols-3">
        <div class="rounded-xl border border-themed p-3">
          <p class="text-xs text-muted">{{ t('automations.steps') }}</p>
          <p class="mt-1 text-lg font-bold text-heading">{{ automation.steps.length }}</p>
        </div>
        <div class="rounded-xl border border-themed p-3">
          <p class="text-xs text-muted">{{ t('automations.totalSent') }}</p>
          <p class="mt-1 text-lg font-bold text-heading">{{ num(total()) }}</p>
        </div>
        <div class="rounded-xl border border-themed p-3">
          <p class="text-xs text-muted">{{ t('metrics.openRate') }}</p>
          <div class="mt-1">
            <app-rate-cell [value]="rate()" />
          </div>
        </div>
      </div>

      <ol class="mt-5 space-y-3">
        <li class="flex items-start gap-3">
          <span
            class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white"
          >
            <app-icon name="zap" [size]="15" />
          </span>
          <div class="min-w-0 flex-1 rounded-xl border border-dashed border-themed px-4 py-3">
            <p class="text-sm font-medium text-heading">{{ t('automations.triggers.' + automation.trigger) }}</p>
            <p class="mt-0.5 text-xs text-muted">{{ t('automations.triggerHints.' + automation.trigger) }}</p>
          </div>
        </li>

        @for (step of automation.steps; track step.id) {
          @let i = $index;
          <li class="flex items-start gap-3">
            <div class="flex w-8 shrink-0 flex-col items-center">
              <span class="h-4 w-px bg-[color:var(--tx-border)]"></span>
              <span
                class="flex h-8 w-8 items-center justify-center rounded-full border border-themed bg-[color:var(--tx-card-bg)] text-xs font-semibold text-body"
              >
                {{ i + 1 }}
              </span>
            </div>
            <div class="min-w-0 flex-1 rounded-xl border border-themed p-4">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                >
                  <app-icon name="clock" [size]="11" />
                  {{
                    step.waitDays === 0
                      ? t('automations.immediately')
                      : t('automations.afterDays', { count: step.waitDays })
                  }}
                </span>
                <span class="text-[11px] text-muted">
                  {{ t('automations.dayOffset', { count: offsets()[i] }) }}
                </span>
              </div>
              <p class="mt-2 text-sm font-medium text-heading">{{ step.campaignTitle }}</p>
              <p class="mt-0.5 truncate text-xs text-muted">{{ step.subject }}</p>
              <div class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
                <span class="text-xs text-muted">{{ t('automations.stepSent', { count: step.sent }) }}</span>
                <app-rate-cell [value]="stepRate(step.sent, step.opened)" [label]="t('metrics.openRate')" />
              </div>
            </div>
          </li>
        }
      </ol>
    </div>
  `,
})
export class AutomationFlowComponent {
  private transloco = inject(TranslocoService);

  @Input({ required: true }) automation!: Automation;
  /** Mostra o botão de remover (o React só o exibe quando recebe `onRemove`). */
  @Input() removable = true;
  @Output() toggled = new EventEmitter<number>();
  @Output() removed = new EventEmitter<number>();

  triggerIcon() {
    return TRIGGER_ICON[this.automation.trigger];
  }
  offsets() {
    return stepOffsets(this.automation);
  }
  total() {
    return automationSent(this.automation);
  }
  rate() {
    return automationOpenRate(this.automation);
  }
  stepRate(sent: number, opened: number) {
    return stepOpenRate(sent, opened);
  }
  num(value: number) {
    return formatNumber(value, this.transloco.getActiveLang());
  }
}
