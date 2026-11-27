import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { IconComponent } from '../../components/ui/icon-base.component';
import { SwitchToggleComponent } from '../../components/ui/switch-toggle.component';
import { NewsletterService } from '../../core/services/newsletter.service';
import { UiService } from '../../core/services/ui.service';
import { PLANS } from '../../core/data/mock';
import { formatCurrency } from '../../lib/format';
import type { Plan } from '../../core/data/types';

const FEATURES: Record<Plan, string[]> = {
  gratis: ['weekly', 'archive', 'reply'],
  mensal: ['everything', 'extra', 'earlyAccess', 'community'],
  anual: ['everything', 'extra', 'earlyAccess', 'community', 'discount'],
};

const TOPICS = ['escrita', 'metricas', 'dinheiro', 'tecnico', 'bastidores'];
const FREQUENCIES = ['toda', 'resumo', 'mensal'] as const;
type Frequency = (typeof FREQUENCIES)[number];

const CONTROL =
  'focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3.5 text-sm text-body placeholder:text-muted';

@Component({
  selector: 'app-subscribe-page',
  standalone: true,
  imports: [FormsModule, TranslocoModule, IconComponent, SwitchToggleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8" *transloco="let t">
      <header class="mx-auto max-w-2xl text-center">
        <h1 class="text-title-sm font-bold text-heading">{{ t('subscribePage.title') }}</h1>
        <p class="mt-3 text-sm text-muted">{{ t('subscribePage.subtitle') }}</p>
      </header>

      <!-- Planos -->
      <div class="mt-10 grid gap-6 lg:grid-cols-3">
        @for (p of plans; track p.id) {
          @let selected = plan() === p.id;
          <button
            type="button"
            (click)="plan.set(p.id)"
            [attr.aria-pressed]="selected"
            [class]="
              'surface-card relative flex flex-col rounded-2xl border p-6 text-left transition ' +
              (selected ? 'border-brand-500 shadow-theme-lg' : 'shadow-theme-sm hover:border-brand-300')
            "
          >
            @if (p.featured) {
              <span
                class="absolute -top-3 right-5 rounded-full bg-brand-500 px-3 py-1 text-[11px] font-semibold text-white"
              >
                {{ t('subscribePage.popular') }}
              </span>
            }
            <div class="flex items-center justify-between gap-3">
              <h2 class="text-lg font-bold text-heading">{{ t('plans.' + p.id + '.name') }}</h2>
              <span
                [class]="
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ' +
                  (selected ? 'border-brand-500 bg-brand-500 text-white' : 'border-themed')
                "
              >
                @if (selected) {
                  <app-icon name="check" [size]="12" [strokeWidth]="3" />
                }
              </span>
            </div>
            <p class="mt-2 text-sm text-muted">{{ t('plans.' + p.id + '.desc') }}</p>
            <p class="mt-5 text-title-sm font-bold text-heading">
              @if (p.price === 0) {
                {{ t('subscribePage.free') }}
              } @else {
                {{ currency(p.price) }}
                <span class="text-sm font-normal text-muted"> /{{ t('subscribePage.period.' + p.period) }}</span>
              }
            </p>
            <ul class="mt-5 space-y-2">
              @for (f of features(p.id); track f) {
                <li class="flex items-start gap-2 text-sm text-body">
                  <app-icon name="check" [size]="16" class="mt-0.5 shrink-0 text-success-500" />
                  {{ t('subscribePage.features.' + f) }}
                </li>
              }
            </ul>
          </button>
        }
      </div>

      <!-- Preferências -->
      <form
        (ngSubmit)="submit()"
        novalidate
        class="surface-card mt-10 rounded-2xl border p-6 shadow-theme-sm md:p-8"
      >
        <div class="grid gap-8 lg:grid-cols-2">
          <div class="min-w-0 space-y-5">
            <h2 class="text-lg font-bold text-heading">{{ t('subscribePage.yourData') }}</h2>
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('subscribe.nameLabel') }}</span>
              <input
                name="subName"
                [ngModel]="name()"
                (ngModelChange)="name.set($event)"
                [class]="control"
                [placeholder]="t('subscribe.namePlaceholder')"
              />
            </label>
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('subscribe.emailLabel') }}</span>
              <input
                type="email"
                name="subEmail"
                [ngModel]="email()"
                (ngModelChange)="onEmail($event)"
                [class]="control"
                [placeholder]="t('subscribe.placeholder')"
              />
            </label>

            <div>
              <span class="mb-2 block text-sm font-medium text-heading">{{ t('subscribePage.frequency') }}</span>
              <div class="flex flex-wrap gap-2">
                @for (f of frequencies; track f) {
                  <button
                    type="button"
                    (click)="frequency.set(f)"
                    [class]="
                      'inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium transition ' +
                      (frequency() === f
                        ? 'bg-brand-500 text-white'
                        : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
                    "
                  >
                    {{ t('subscribePage.frequencies.' + f) }}
                  </button>
                }
              </div>
            </div>
          </div>

          <div class="min-w-0 space-y-5">
            <h2 class="text-lg font-bold text-heading">{{ t('subscribePage.topics') }}</h2>
            <p class="text-sm text-muted">{{ t('subscribePage.topicsHint') }}</p>
            <div class="flex flex-wrap gap-2">
              @for (topic of topicList; track topic) {
                @let on = topics().includes(topic);
                <button
                  type="button"
                  (click)="toggleTopic(topic)"
                  [class]="
                    'inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition ' +
                    (on
                      ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                      : 'border border-themed text-muted hover:text-body')
                  "
                >
                  @if (on) {
                    <app-icon name="check" [size]="13" />
                  }
                  {{ t('topics.' + topic) }}
                </button>
              }
            </div>

            <div class="flex items-start justify-between gap-4 rounded-xl border border-themed p-4">
              <div class="min-w-0">
                <p class="text-sm font-medium text-heading">{{ t('subscribePage.digestTitle') }}</p>
                <p class="mt-0.5 text-xs text-muted">{{ t('subscribePage.digestDesc') }}</p>
              </div>
              <app-switch-toggle [checked]="digest()" (changed)="digest.set($event)" />
            </div>
          </div>
        </div>

        @if (state() === 'invalido') {
          <p
            class="mt-6 flex items-center gap-2 rounded-lg bg-error-50 px-4 py-3 text-sm text-error-600 dark:bg-error-500/15 dark:text-error-500"
          >
            <app-icon name="alert-circle" [size]="16" />
            {{ t('subscribe.invalid') }}
          </p>
        }
        @if (state() === 'duplicado') {
          <p
            class="mt-6 flex items-center gap-2 rounded-lg bg-warning-50 px-4 py-3 text-sm text-warning-700 dark:bg-warning-500/15 dark:text-warning-500"
          >
            <app-icon name="info" [size]="16" />
            {{ t('subscribe.duplicate') }}
          </p>
        }
        @if (state() === 'ok') {
          <p
            class="mt-6 flex items-center gap-2 rounded-lg bg-success-50 px-4 py-3 text-sm text-success-700 dark:bg-success-500/15 dark:text-success-500"
          >
            <app-icon name="check-circle" [size]="16" />
            {{ t('subscribePage.confirmed', { plan: t('plans.' + plan() + '.name') }) }}
          </p>
        }

        <div class="mt-8 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row">
          <p class="text-xs text-muted">{{ t('subscribePage.legal') }}</p>
          <button
            type="submit"
            class="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 px-8 text-sm font-semibold text-white transition hover:bg-brand-600 sm:w-auto"
          >
            <app-icon name="send" [size]="16" />
            {{ plan() === 'gratis' ? t('subscribePage.submitFree') : t('subscribePage.submitPaid') }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class SubscribePageComponent {
  private nl = inject(NewsletterService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  protected plans = PLANS;
  protected topicList = TOPICS;
  protected frequencies = FREQUENCIES;
  protected control = CONTROL;

  readonly plan = signal<Plan>('mensal');
  readonly email = signal('');
  readonly name = signal('');
  readonly frequency = signal<Frequency>('toda');
  readonly topics = signal<string[]>(['escrita', 'metricas']);
  readonly digest = signal(true);
  readonly state = signal<'idle' | 'ok' | 'duplicado' | 'invalido'>('idle');

  constructor() {
    usePageTitle('subscribePage.title');
  }

  features(plan: Plan) {
    return FEATURES[plan];
  }

  currency(value: number) {
    return formatCurrency(value, this.transloco.getActiveLang());
  }

  onEmail(value: string) {
    this.email.set(value);
    if (this.state() !== 'idle') this.state.set('idle');
  }

  toggleTopic(topic: string) {
    this.topics.update((list) => (list.includes(topic) ? list.filter((x) => x !== topic) : [...list, topic]));
  }

  submit() {
    const email = this.email();
    const result = this.nl.subscribe(email, this.name(), this.plan());
    this.state.set(result === 'ok' ? 'ok' : result);
    if (result === 'ok') {
      this.ui.notifySuccess(this.transloco.translate('subscribe.success', { email }));
      this.email.set('');
      this.name.set('');
    }
  }
}
