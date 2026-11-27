import { ChangeDetectionStrategy, Component, Input, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { IconComponent } from '../ui/icon-base.component';
import { NewsletterService } from '../../core/services/newsletter.service';
import { UiService } from '../../core/services/ui.service';
import type { Plan } from '../../core/data/types';

type State = 'idle' | 'ok' | 'duplicado' | 'invalido';

/**
 * Caixa de assinatura pública de verdade: valida o e-mail, grava no store e
 * avisa quando o endereço já está na lista.
 */
@Component({
  selector: 'app-subscribe-box',
  standalone: true,
  imports: [FormsModule, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      @if (state() === 'ok') {
        <div
          [class]="
            'flex items-start gap-3 rounded-xl border p-4 ' +
            (variant === 'hero'
              ? 'border-white/30 bg-white/10 text-white'
              : 'border-success-200 bg-success-50 dark:border-success-500/30 dark:bg-success-500/10')
          "
        >
          <app-icon
            name="check-circle"
            [size]="20"
            [class]="variant === 'hero' ? 'mt-0.5 text-white' : 'mt-0.5 text-success-600'"
          />
          <div class="min-w-0">
            <p [class]="'text-sm font-semibold ' + (variant === 'hero' ? 'text-white' : 'text-heading')">
              {{ t('subscribe.doneTitle') }}
            </p>
            <p [class]="'mt-0.5 text-xs ' + (variant === 'hero' ? 'text-white/80' : 'text-muted')">
              {{ t('subscribe.doneDesc') }}
            </p>
            <button
              type="button"
              (click)="state.set('idle')"
              [class]="'mt-2 text-xs font-medium underline ' + (variant === 'hero' ? 'text-white' : 'text-brand-500')"
            >
              {{ t('subscribe.another') }}
            </button>
          </div>
        </div>
      } @else {
        <!-- novalidate: a validação nativa do navegador não pode atropelar a mensagem traduzida -->
        <form (ngSubmit)="submit()" novalidate class="w-full">
          <div class="flex w-full flex-col gap-2 sm:flex-row">
            <label for="subscribe-email" class="sr-only">{{ t('subscribe.emailLabel') }}</label>
            <input
              id="subscribe-email"
              name="subscribeEmail"
              type="email"
              [ngModel]="email()"
              (ngModelChange)="onInput($event)"
              [placeholder]="t('subscribe.placeholder')"
              [class]="inputClass() + ' min-w-0 flex-1'"
            />
            <button type="submit" [class]="buttonClass()">
              <app-icon name="send" [size]="16" />
              {{ t('subscribe.cta') }}
            </button>
          </div>

          @if (state() === 'invalido') {
            <p
              [class]="
                'mt-2 flex items-center gap-1.5 text-xs ' + (variant === 'hero' ? 'text-white' : 'text-error-500')
              "
            >
              <app-icon name="alert-circle" [size]="14" />
              {{ t('subscribe.invalid') }}
            </p>
          }
          @if (state() === 'duplicado') {
            <p
              [class]="
                'mt-2 flex items-center gap-1.5 text-xs ' + (variant === 'hero' ? 'text-white' : 'text-warning-600')
              "
            >
              <app-icon name="info" [size]="14" />
              {{ t('subscribe.duplicate') }}
            </p>
          }
          @if (state() === 'idle') {
            <p [class]="'mt-2 text-xs ' + (variant === 'hero' ? 'text-white/70' : 'text-muted')">
              {{ t('subscribe.hint') }}
            </p>
          }
        </form>
      }
    </ng-container>
  `,
})
export class SubscribeBoxComponent {
  private nl = inject(NewsletterService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  /** `hero` fica sobre fundo colorido; `card` e `inline` seguem o tema. */
  @Input() variant: 'hero' | 'card' | 'inline' = 'card';
  @Input() plan: Plan = 'gratis';

  readonly email = signal('');
  readonly state = signal<State>('idle');

  onInput(value: string) {
    this.email.set(value);
    if (this.state() !== 'idle') this.state.set('idle');
  }

  submit() {
    const email = this.email();
    const result = this.nl.subscribe(email, undefined, this.plan);
    if (result === 'ok') {
      this.state.set('ok');
      this.ui.notifySuccess(this.transloco.translate('subscribe.success', { email }));
      this.email.set('');
      return;
    }
    this.state.set(result);
  }

  inputClass() {
    return this.variant === 'hero'
      ? 'h-12 w-full rounded-lg border border-white/30 bg-white/15 px-4 text-sm text-white placeholder:text-white/70 focus:outline-none'
      : 'h-12 w-full rounded-lg border border-themed bg-transparent px-4 text-sm text-body placeholder:text-muted focus-ring';
  }

  buttonClass() {
    return this.variant === 'hero'
      ? 'flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-brand-600 transition hover:bg-brand-50'
      : 'flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-semibold text-white transition hover:bg-brand-600';
  }
}
