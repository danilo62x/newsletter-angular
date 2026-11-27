import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { IconComponent } from '../../components/ui/icon-base.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { SubscribeBoxComponent } from '../../components/nl/subscribe-box.component';
import { AUTHOR, TIMELINE } from '../../core/data/mock';
import { NewsletterService } from '../../core/services/newsletter.service';
import { activeSubscribers, publishedCampaigns } from '../../core/data/query';
import { formatNumber } from '../../lib/format';

const FAQ = ['frequency', 'price', 'cancel', 'privacy', 'archive'];

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [TranslocoModule, IconComponent, AvatarComponent, SubscribeBoxComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8" *transloco="let t">
      <header class="max-w-2xl">
        <h1 class="text-title-sm font-bold text-heading">{{ t('about.title') }}</h1>
        <p class="mt-3 text-base text-muted">{{ t('about.subtitle') }}</p>
      </header>

      <!-- Quem escreve -->
      <section class="surface-card mt-10 rounded-2xl border p-6 shadow-theme-sm md:p-8">
        <div class="flex flex-col gap-6 sm:flex-row sm:items-start">
          <app-avatar [src]="author.avatar" [name]="author.name" size="xl" />
          <div class="min-w-0">
            <h2 class="text-xl font-bold text-heading">{{ author.name }}</h2>
            <p class="mt-1 text-sm text-brand-500">{{ t('about.role') }}</p>
            <p class="mt-4 text-sm leading-relaxed text-body">{{ t('about.bio1') }}</p>
            <p class="mt-3 text-sm leading-relaxed text-body">{{ t('about.bio2') }}</p>
            <div class="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
              <span class="inline-flex items-center gap-1.5">
                <app-icon name="send" [size]="14" />
                {{ t('about.issuesCount', { count: issues() }) }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <app-icon name="users" [size]="14" />
                {{ t('about.readersCount', { count: num(readers()) }) }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <app-icon name="at-sign" [size]="14" />
                {{ nl.publication().replyTo }}
              </span>
            </div>
          </div>
        </div>
      </section>

      <!-- Linha do tempo -->
      <section class="mt-12">
        <h2 class="text-lg font-bold text-heading">{{ t('about.timeline') }}</h2>
        <ol class="mt-6 space-y-6 border-l border-themed pl-6">
          @for (item of timeline; track item.key) {
            <li class="relative">
              <span
                class="absolute top-1.5 -left-[31px] flex h-3 w-3 items-center justify-center rounded-full border-2 border-brand-500 bg-[color:var(--tx-body-bg)]"
              ></span>
              <p class="text-xs font-semibold text-brand-500">{{ item.year }}</p>
              <h3 class="mt-1 text-base font-semibold text-heading">
                {{ t('about.milestones.' + item.key + '.title') }}
              </h3>
              <p class="mt-1 text-sm text-muted">{{ t('about.milestones.' + item.key + '.desc') }}</p>
            </li>
          }
        </ol>
      </section>

      <!-- FAQ -->
      <section class="mt-12">
        <h2 class="text-lg font-bold text-heading">{{ t('about.faqTitle') }}</h2>
        <div
          class="mt-5 divide-y divide-[color:var(--tx-border)] overflow-hidden rounded-2xl border border-themed"
        >
          @for (key of faq; track key) {
            @let isOpen = open() === key;
            <div>
              <button
                type="button"
                (click)="toggle(key)"
                [attr.aria-expanded]="isOpen"
                class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-gray-50 dark:hover:bg-white/5"
              >
                <span class="min-w-0 text-sm font-medium text-heading">{{ t('about.faq.' + key + '.q') }}</span>
                <app-icon
                  name="chevron-down"
                  [size]="18"
                  [class]="'shrink-0 text-muted transition-transform ' + (isOpen ? 'rotate-180' : '')"
                />
              </button>
              @if (isOpen) {
                <p class="px-5 pb-5 text-sm leading-relaxed text-muted">{{ t('about.faq.' + key + '.a') }}</p>
              }
            </div>
          }
        </div>
      </section>

      <section class="mt-12 rounded-2xl border border-themed bg-brand-50/60 p-6 dark:bg-brand-500/10">
        <h2 class="text-lg font-bold text-heading">{{ t('about.ctaTitle') }}</h2>
        <p class="mt-1.5 text-sm text-muted">{{ t('about.ctaDesc') }}</p>
        <div class="mt-5">
          <app-subscribe-box />
        </div>
      </section>
    </div>
  `,
})
export class AboutPageComponent {
  nl = inject(NewsletterService);
  private transloco = inject(TranslocoService);

  protected author = AUTHOR;
  protected timeline = TIMELINE;
  protected faq = FAQ;

  readonly open = signal<string | null>(FAQ[0]);
  readonly issues = computed(() => publishedCampaigns(this.nl.campaigns()).length);
  readonly readers = computed(() => activeSubscribers(this.nl.subscribers()).length);

  constructor() {
    usePageTitle('about.title');
  }

  toggle(key: string) {
    this.open.set(this.open() === key ? null : key);
  }

  num(value: number) {
    return formatNumber(value, this.transloco.getActiveLang());
  }
}
