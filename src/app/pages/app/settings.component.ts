import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { SwitchToggleComponent } from '../../components/ui/switch-toggle.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { AuthService } from '../../core/services/auth.service';
import { UiService } from '../../core/services/ui.service';
import { NewsletterService, type Publication } from '../../core/services/newsletter.service';
import { LANGUAGES } from '../../core/transloco-loader';
import { PLANS, AUTHOR } from '../../core/data/mock';
import { formatCurrency } from '../../lib/format';
import { countByPlan } from '../../core/data/query';
import type { Plan } from '../../core/data/types';

const TABS = ['profile', 'publication', 'plans', 'appearance'] as const;
type Tab = (typeof TABS)[number];

const TAB_ICON: Record<Tab, string> = {
  profile: 'user',
  publication: 'globe',
  plans: 'crown',
  appearance: 'brush',
};

const CONTROL =
  'focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [
    FormsModule,
    TranslocoModule,
    PageHeaderComponent,
    IconComponent,
    SwitchToggleComponent,
    AvatarComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('settings.title')" [subtitle]="t('settings.subtitle')" [hasAction]="false" />

      <div class="no-scrollbar mb-6 flex gap-1 overflow-x-auto border-b border-themed" role="tablist">
        @for (tb of tabs; track tb) {
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="tab() === tb"
            (click)="tab.set(tb)"
            [class]="
              '-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition ' +
              (tab() === tb
                ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                : 'border-transparent text-muted hover:border-gray-300 hover:text-body dark:hover:border-gray-700')
            "
          >
            <app-icon [name]="tabIcon(tb)" [size]="16" />
            {{ t('settings.tabs.' + tb) }}
          </button>
        }
      </div>

      @if (tab() === 'profile') {
        <div class="surface-card max-w-2xl rounded-2xl border p-5 shadow-theme-sm md:p-6">
          <div class="flex items-center gap-4">
            <app-avatar [src]="author.avatar" [name]="name()" size="xl" />
            <div class="min-w-0">
              <p class="text-base font-semibold text-heading">{{ name() || t('common.guest') }}</p>
              <p class="truncate text-sm text-muted">{{ email() }}</p>
            </div>
          </div>

          <div class="mt-6 space-y-4">
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('auth.name') }}</span>
              <input name="pName" [ngModel]="name()" (ngModelChange)="name.set($event)" [class]="control" />
            </label>
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('auth.email') }}</span>
              <input
                type="email"
                name="pEmail"
                [ngModel]="email()"
                (ngModelChange)="email.set($event)"
                [class]="control"
              />
            </label>
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.role') }}</span>
              <input name="pRole" [ngModel]="role()" (ngModelChange)="role.set($event)" [class]="control" />
            </label>
          </div>

          <button
            type="button"
            (click)="saveProfile()"
            class="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <app-icon name="check" [size]="16" />
            {{ t('common.save') }}
          </button>
        </div>
      }

      @if (tab() === 'publication') {
        <div class="surface-card max-w-2xl rounded-2xl border p-5 shadow-theme-sm md:p-6">
          <h2 class="text-base font-semibold text-heading">{{ t('settings.publicationTitle') }}</h2>
          <p class="mt-0.5 text-sm text-muted">{{ t('settings.publicationDesc') }}</p>

          <div class="mt-6 space-y-4">
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.pubName') }}</span>
              <input
                name="pubName"
                [ngModel]="pub().name"
                (ngModelChange)="patchPub({ name: $event })"
                [class]="control"
              />
            </label>
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.domain') }}</span>
              <input
                name="pubDomain"
                [ngModel]="pub().domain"
                (ngModelChange)="patchPub({ domain: $event })"
                [class]="control"
              />
            </label>
            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block">
                <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.senderName') }}</span>
                <input
                  name="pubSenderName"
                  [ngModel]="pub().senderName"
                  (ngModelChange)="patchPub({ senderName: $event })"
                  [class]="control"
                />
              </label>
              <label class="block">
                <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.senderEmail') }}</span>
                <input
                  type="email"
                  name="pubSenderEmail"
                  [ngModel]="pub().senderEmail"
                  (ngModelChange)="patchPub({ senderEmail: $event })"
                  [class]="control"
                />
              </label>
            </div>
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.replyTo') }}</span>
              <input
                type="email"
                name="pubReplyTo"
                [ngModel]="pub().replyTo"
                (ngModelChange)="patchPub({ replyTo: $event })"
                [class]="control"
              />
            </label>
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.address') }}</span>
              <input
                name="pubAddress"
                [ngModel]="pub().address"
                (ngModelChange)="patchPub({ address: $event })"
                [class]="control"
              />
              <span class="mt-1 block text-xs text-muted">{{ t('settings.addressHint') }}</span>
            </label>

            <div class="flex items-start justify-between gap-4 rounded-xl border border-themed p-4">
              <div class="min-w-0">
                <p class="text-sm font-medium text-heading">{{ t('settings.doubleOptIn') }}</p>
                <p class="mt-0.5 text-xs text-muted">{{ t('settings.doubleOptInHint') }}</p>
              </div>
              <app-switch-toggle [checked]="doubleOptIn()" (changed)="doubleOptIn.set($event)" />
            </div>
            <div class="flex items-start justify-between gap-4 rounded-xl border border-themed p-4">
              <div class="min-w-0">
                <p class="text-sm font-medium text-heading">{{ t('settings.publicArchive') }}</p>
                <p class="mt-0.5 text-xs text-muted">{{ t('settings.publicArchiveHint') }}</p>
              </div>
              <app-switch-toggle [checked]="showArchive()" (changed)="showArchive.set($event)" />
            </div>
          </div>

          <button
            type="button"
            (click)="savePublication()"
            class="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <app-icon name="check" [size]="16" />
            {{ t('common.save') }}
          </button>
        </div>
      }

      @if (tab() === 'plans') {
        <div class="max-w-4xl">
          <div class="grid gap-6 lg:grid-cols-3">
            @for (p of plans; track p.id) {
              <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
                <div class="flex items-center justify-between gap-2">
                  <h2 class="text-base font-semibold text-heading">{{ t('plans.' + p.id + '.name') }}</h2>
                  @if (p.featured) {
                    <span class="rounded-full bg-brand-500 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      {{ t('subscribePage.popular') }}
                    </span>
                  }
                </div>
                <p class="mt-3 text-title-sm font-bold text-heading">
                  {{ p.price === 0 ? t('subscribePage.free') : currency(p.price) }}
                </p>
                <p class="text-xs text-muted">
                  {{ p.period ? t('subscribePage.period.' + p.period) : t('settings.noCharge') }}
                </p>
                <div class="mt-5 border-t border-themed pt-4">
                  <p class="text-sm text-muted">{{ t('settings.currentSubscribers') }}</p>
                  <p class="mt-1 text-lg font-bold text-heading">{{ planCount(p.id) }}</p>
                </div>
              </div>
            }
          </div>

          <div class="surface-card mt-6 rounded-2xl border p-5 shadow-theme-sm md:p-6">
            <h2 class="text-base font-semibold text-heading">{{ t('settings.payoutTitle') }}</h2>
            <p class="mt-0.5 text-sm text-muted">{{ t('settings.payoutDesc') }}</p>
            <div class="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-themed p-4">
              <app-icon name="credit-card" [size]="20" class="text-brand-500" />
              <span class="min-w-0 flex-1 text-sm text-body">{{ t('settings.payoutAccount') }}</span>
              <span
                class="rounded-full bg-success-50 px-3 py-1 text-xs font-medium text-success-700 dark:bg-success-500/15 dark:text-success-500"
              >
                {{ t('settings.payoutConnected') }}
              </span>
            </div>
          </div>
        </div>
      }

      @if (tab() === 'appearance') {
        <div class="surface-card max-w-2xl rounded-2xl border p-5 shadow-theme-sm md:p-6">
          <h2 class="text-base font-semibold text-heading">{{ t('settings.appearanceTitle') }}</h2>

          <div class="mt-5 flex items-start justify-between gap-4 rounded-xl border border-themed p-4">
            <div class="min-w-0">
              <p class="text-sm font-medium text-heading">{{ t('settings.darkMode') }}</p>
              <p class="mt-0.5 text-xs text-muted">{{ t('settings.darkModeHint') }}</p>
            </div>
            <app-switch-toggle [checked]="ui.darkMode()" (changed)="ui.setDarkMode($event)" />
          </div>

          <div class="mt-4">
            <span class="mb-2 block text-sm font-medium text-heading">{{ t('settings.language') }}</span>
            <div class="flex flex-wrap gap-2">
              @for (lang of languages; track lang.code) {
                <button
                  type="button"
                  (click)="changeLanguage(lang.code)"
                  [class]="
                    'inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition ' +
                    (activeLang() === lang.code
                      ? 'bg-brand-500 text-white'
                      : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
                  "
                >
                  <span aria-hidden="true">{{ lang.flag }}</span>
                  {{ lang.label }}
                </button>
              }
            </div>
          </div>

          <div class="mt-6 space-y-3 border-t border-themed pt-5">
            <button
              type="button"
              (click)="ui.openCookieBanner()"
              class="inline-flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <app-icon name="cookie" [size]="16" />
              {{ t('settings.cookiePrefs') }}
            </button>
            <div>
              <button
                type="button"
                (click)="resetData()"
                class="inline-flex h-10 items-center gap-2 rounded-lg border border-error-200 px-4 text-sm font-medium text-error-600 transition hover:bg-error-50 dark:border-error-500/40 dark:hover:bg-error-500/10"
              >
                <app-icon name="refresh-cw" [size]="16" />
                {{ t('settings.resetData') }}
              </button>
              <p class="mt-1.5 text-xs text-muted">{{ t('settings.resetDataHint') }}</p>
            </div>
          </div>
        </div>
      }
    </ng-container>
  `,
})
export class SettingsPageComponent {
  private auth = inject(AuthService);
  ui = inject(UiService);
  private nl = inject(NewsletterService);
  private transloco = inject(TranslocoService);

  protected tabs = TABS;
  protected plans = PLANS;
  protected author = AUTHOR;
  protected languages = LANGUAGES;
  protected control = CONTROL;

  readonly tab = signal<Tab>('profile');
  readonly name = signal(this.auth.user()?.name ?? '');
  readonly email = signal(this.auth.user()?.email ?? '');
  readonly role = signal(this.auth.user()?.role ?? '');
  readonly pub = signal<Publication>({ ...this.nl.publication() });
  readonly doubleOptIn = signal(true);
  readonly showArchive = signal(true);
  readonly activeLang = signal(this.transloco.getActiveLang());

  constructor() {
    usePageTitle('appNav.settings');
    this.transloco.langChanges$.subscribe((lang) => this.activeLang.set(lang));
  }

  tabIcon(tab: Tab) {
    return TAB_ICON[tab];
  }

  currency(value: number) {
    return formatCurrency(value, this.activeLang());
  }

  planCount(plan: Plan) {
    return countByPlan(this.nl.subscribers(), plan);
  }

  patchPub(patch: Partial<Publication>) {
    this.pub.update((p) => ({ ...p, ...patch }));
  }

  saveProfile() {
    this.auth.updateProfile({ name: this.name(), email: this.email(), role: this.role() });
    this.ui.notifySuccess(this.transloco.translate('settings.profileSaved'));
  }

  savePublication() {
    this.nl.updatePublication(this.pub());
    this.ui.notifySuccess(this.transloco.translate('settings.publicationSaved'));
  }

  changeLanguage(code: string) {
    this.transloco.setActiveLang(code);
    try {
      localStorage.setItem('lang', code);
    } catch {}
  }

  resetData() {
    this.nl.reset();
    this.ui.notifySuccess(this.transloco.translate('settings.dataReset'));
  }
}
