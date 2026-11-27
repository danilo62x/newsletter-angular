import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { EmptyStateComponent } from '../../components/ui/empty-state.component';
import { ModalComponent } from '../../components/ui/modal.component';
import { AutomationFlowComponent } from '../../components/nl/automation-flow.component';
import { KpiCardComponent } from '../../components/nl/kpi-card.component';
import { NewsletterService } from '../../core/services/newsletter.service';
import { UiService } from '../../core/services/ui.service';
import { automationSent, formatRate } from '../../core/data/query';
import { formatNumber } from '../../lib/format';

const ALL = '__all__';

@Component({
  selector: 'app-automations-page',
  standalone: true,
  imports: [
    TranslocoModule,
    PageHeaderComponent,
    IconComponent,
    EmptyStateComponent,
    ModalComponent,
    AutomationFlowComponent,
    KpiCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header
        [title]="t('automations.title')"
        [subtitle]="t('automations.subtitle')"
        [hasAction]="false"
      />

      <div class="grid gap-4 sm:grid-cols-3">
        <app-kpi-card
          [title]="t('automations.activeCount')"
          [value]="activeCount() + '/' + nl.automations().length"
          icon="repeat"
          accent="success"
          [hint]="t('automations.activeHint')"
        />
        <app-kpi-card
          [title]="t('automations.totalSent')"
          [value]="num(totalSent())"
          icon="send"
          accent="brand"
          [hint]="t('automations.totalSentHint')"
        />
        <app-kpi-card
          [title]="t('metrics.openRate')"
          [value]="openRate()"
          icon="mail-open"
          accent="info"
          [hint]="t('automations.openHint')"
        />
      </div>

      <div class="mt-6 mb-5 flex flex-wrap gap-2">
        @for (option of options(t); track option.value) {
          <button
            type="button"
            (click)="filter.set(option.value)"
            [class]="
              'inline-flex h-9 items-center rounded-lg px-4 text-sm font-medium transition ' +
              (filter() === option.value
                ? 'bg-brand-500 text-white'
                : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
            "
          >
            {{ option.label }}
          </button>
        }
      </div>

      @if (visible().length === 0) {
        <div class="surface-card rounded-2xl border">
          <app-empty-state
            icon="repeat"
            [title]="t('automations.emptyTitle')"
            [description]="t('automations.emptyDesc')"
          >
            <button
              type="button"
              (click)="filter.set(all)"
              class="inline-flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <app-icon name="refresh-cw" [size]="16" />
              {{ t('archive.clear') }}
            </button>
          </app-empty-state>
        </div>
      } @else {
        <div class="space-y-6">
          @for (automation of visible(); track automation.id) {
            <app-automation-flow
              [automation]="automation"
              (toggled)="handleToggle($event)"
              (removed)="toRemove.set($event)"
            />
          }
        </div>
      }

      <app-modal
        [open]="toRemove() !== null"
        (closed)="toRemove.set(null)"
        [title]="t('automations.removeTitle')"
        size="sm"
        [hasFooter]="true"
      >
        <p class="text-sm text-muted">{{ t('automations.removeDesc') }}</p>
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
export class AutomationsPageComponent {
  nl = inject(NewsletterService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  protected all = ALL;

  readonly filter = signal(ALL);
  readonly toRemove = signal<number | null>(null);

  readonly visible = computed(() => {
    const list = this.nl.automations();
    if (this.filter() === 'active') return list.filter((a) => a.active);
    if (this.filter() === 'paused') return list.filter((a) => !a.active);
    return list;
  });

  readonly totalSent = computed(() =>
    this.nl.automations().reduce((total, a) => total + automationSent(a), 0)
  );
  readonly totalOpened = computed(() =>
    this.nl.automations().reduce((total, a) => total + a.steps.reduce((s, st) => s + st.opened, 0), 0)
  );
  readonly activeCount = computed(() => this.nl.automations().filter((a) => a.active).length);

  constructor() {
    usePageTitle('appNav.automations');
  }

  options(t: (key: string) => string) {
    return [
      { value: ALL, label: t('common.all') },
      { value: 'active', label: t('automations.active') },
      { value: 'paused', label: t('automations.paused') },
    ];
  }

  num(value: number) {
    return formatNumber(value, this.transloco.getActiveLang());
  }

  openRate() {
    const sent = this.totalSent();
    return formatRate(sent > 0 ? this.totalOpened() / sent : null, this.transloco.getActiveLang());
  }

  handleToggle(id: number) {
    const automation = this.nl.automations().find((a) => a.id === id);
    this.nl.toggleAutomation(id);
    if (automation) {
      this.ui.notifySuccess(
        this.transloco.translate(automation.active ? 'automations.pausedToast' : 'automations.activatedToast')
      );
    }
  }

  confirmRemove() {
    const id = this.toRemove();
    if (id !== null) this.nl.removeAutomation(id);
    this.toRemove.set(null);
    this.ui.notifySuccess(this.transloco.translate('automations.removed'));
  }
}
