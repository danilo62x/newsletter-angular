import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { IconComponent } from '../../components/ui/icon-base.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { SubscribeBoxComponent } from '../../components/nl/subscribe-box.component';
import { IssueCardComponent } from '../../components/nl/issue-card.component';
import { NewsletterService } from '../../core/services/newsletter.service';
import { AUTHOR, TESTIMONIALS } from '../../core/data/mock';
import { activeSubscribers, averageOpenRate, formatRate, publishedCampaigns } from '../../core/data/query';
import { formatNumber } from '../../lib/format';

const BENEFITS = [
  { key: 'weekly', icon: 'calendar' },
  { key: 'depth', icon: 'file-text' },
  { key: 'numbers', icon: 'bar-chart' },
  { key: 'noise', icon: 'shield-check' },
];

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent, AvatarComponent, SubscribeBoxComponent, IssueCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <!-- Hero -->
      <section class="relative overflow-hidden bg-gradient-to-br from-brand-600 via-brand-500 to-brand-700">
        <div class="absolute inset-0 -z-0 opacity-30">
          <div class="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/20 blur-3xl"></div>
          <div class="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-brand-900/40 blur-3xl"></div>
        </div>
        <div class="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28 lg:px-8">
          <div class="max-w-2xl">
            <span
              class="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white"
            >
              <app-icon name="send" [size]="14" />
              {{ t('home.hero.badge', { count: issues().length }) }}
            </span>
            <h1 class="mt-5 text-3xl leading-tight font-bold text-white sm:text-title-md lg:text-title-lg">
              {{ t('home.hero.title') }}
            </h1>
            <p class="mt-5 max-w-xl text-base text-white/85 sm:text-lg">{{ t('home.hero.subtitle') }}</p>

            <div class="mt-8 max-w-xl">
              <app-subscribe-box variant="hero" />
            </div>

            <div class="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-white/85">
              <span class="inline-flex items-center gap-2">
                <app-icon name="users" [size]="16" />
                {{ t('home.hero.readers', { count: active() }) }}
              </span>
              <span class="inline-flex items-center gap-2">
                <app-icon name="mail-open" [size]="16" />
                {{ t('home.hero.openRate', { rate: rate0() }) }}
              </span>
              <span class="inline-flex items-center gap-2">
                <app-icon name="x-circle" [size]="16" />
                {{ t('home.hero.noSpam') }}
              </span>
            </div>
          </div>
        </div>
      </section>

      <!-- Última edição -->
      @if (latest(); as latestIssue) {
        <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs font-semibold tracking-wider text-brand-500 uppercase">
                {{ t('home.latest.eyebrow') }}
              </p>
              <h2 class="mt-1 text-2xl font-bold text-heading">{{ t('home.latest.title') }}</h2>
            </div>
            <a routerLink="/edicoes" class="inline-flex items-center gap-1.5 text-sm font-medium text-brand-500">
              {{ t('home.latest.all') }}
              <app-icon name="arrow-right" [size]="16" />
            </a>
          </div>
          <app-issue-card [campaign]="latestIssue" variant="feature" />
        </section>
      }

      <!-- O que você recebe -->
      <section class="surface-card border-y border-themed">
        <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div class="mx-auto max-w-2xl text-center">
            <p class="text-xs font-semibold tracking-wider text-brand-500 uppercase">
              {{ t('home.benefits.eyebrow') }}
            </p>
            <h2 class="mt-1 text-2xl font-bold text-heading sm:text-title-sm">{{ t('home.benefits.title') }}</h2>
            <p class="mt-3 text-sm text-muted">{{ t('home.benefits.subtitle') }}</p>
          </div>
          <div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            @for (b of benefits; track b.key) {
              <div class="rounded-2xl border border-themed p-5">
                <span
                  class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15"
                >
                  <app-icon [name]="b.icon" [size]="20" />
                </span>
                <h3 class="mt-4 text-base font-semibold text-heading">{{ t('home.benefits.' + b.key + '.title') }}</h3>
                <p class="mt-1.5 text-sm text-muted">{{ t('home.benefits.' + b.key + '.desc') }}</p>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Edições recentes -->
      @if (recent().length > 0) {
        <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs font-semibold tracking-wider text-brand-500 uppercase">
                {{ t('home.recent.eyebrow') }}
              </p>
              <h2 class="mt-1 text-2xl font-bold text-heading">{{ t('home.recent.title') }}</h2>
            </div>
            <a routerLink="/edicoes" class="inline-flex items-center gap-1.5 text-sm font-medium text-brand-500">
              {{ t('home.recent.all') }}
              <app-icon name="arrow-right" [size]="16" />
            </a>
          </div>
          <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            @for (c of recent(); track c.id) {
              <app-issue-card [campaign]="c" />
            }
          </div>
        </section>
      }

      <!-- Números da lista -->
      <section class="surface-card border-y border-themed">
        <div class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div class="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div class="text-center">
              <p class="text-title-sm font-bold text-brand-500">{{ num(active()) }}</p>
              <p class="mt-1 text-sm text-muted">{{ t('home.numbers.readers') }}</p>
            </div>
            <div class="text-center">
              <p class="text-title-sm font-bold text-brand-500">{{ issues().length }}</p>
              <p class="mt-1 text-sm text-muted">{{ t('home.numbers.issues') }}</p>
            </div>
            <div class="text-center">
              <p class="text-title-sm font-bold text-brand-500">{{ rate0() }}</p>
              <p class="mt-1 text-sm text-muted">{{ t('home.numbers.openRate') }}</p>
            </div>
            <div class="text-center">
              <p class="text-title-sm font-bold text-brand-500">{{ years }}</p>
              <p class="mt-1 text-sm text-muted">{{ t('home.numbers.years') }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Depoimentos -->
      <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div class="mx-auto max-w-2xl text-center">
          <p class="text-xs font-semibold tracking-wider text-brand-500 uppercase">
            {{ t('home.testimonials.eyebrow') }}
          </p>
          <h2 class="mt-1 text-2xl font-bold text-heading sm:text-title-sm">{{ t('home.testimonials.title') }}</h2>
        </div>
        <div class="mt-10 grid gap-6 lg:grid-cols-3">
          @for (item of testimonials; track item.id) {
            <figure class="surface-card rounded-2xl border p-6 shadow-theme-sm">
              <app-icon name="quote" [size]="22" class="text-brand-300" />
              <blockquote class="mt-3 text-sm leading-relaxed text-body">
                {{ t('home.testimonials.' + item.key + '.text') }}
              </blockquote>
              <figcaption class="mt-5 flex items-center gap-3">
                <app-avatar [src]="item.avatar" [name]="item.name" size="sm" />
                <span class="min-w-0">
                  <span class="block truncate text-sm font-semibold text-heading">{{ item.name }}</span>
                  <span class="block truncate text-xs text-muted">{{
                    t('home.testimonials.' + item.key + '.role')
                  }}</span>
                </span>
              </figcaption>
            </figure>
          }
        </div>
      </section>

      <!-- Chamada final -->
      <section class="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div class="rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 px-6 py-12 text-center md:px-12">
          <h2 class="text-2xl font-bold text-white sm:text-title-sm">{{ t('home.cta.title') }}</h2>
          <p class="mx-auto mt-3 max-w-xl text-sm text-white/85">{{ t('home.cta.subtitle') }}</p>
          <div class="mx-auto mt-8 max-w-lg">
            <app-subscribe-box variant="hero" />
          </div>
          <a routerLink="/assinar" class="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-white underline">
            {{ t('home.cta.plans') }}
            <app-icon name="arrow-right" [size]="16" />
          </a>
        </div>
      </section>
    </ng-container>
  `,
})
export class HomePageComponent {
  private nl = inject(NewsletterService);
  private transloco = inject(TranslocoService);

  protected benefits = BENEFITS;
  protected testimonials = TESTIMONIALS;
  protected years = new Date().getFullYear() - AUTHOR.since;

  readonly issues = computed(() => publishedCampaigns(this.nl.campaigns()));
  readonly latest = computed(() => this.issues()[0]);
  readonly recent = computed(() => this.issues().slice(1, 7));
  readonly active = computed(() => activeSubscribers(this.nl.subscribers()).length);
  readonly openRate = computed(() => averageOpenRate(this.nl.campaigns()));

  constructor() {
    usePageTitle();
  }

  rate0() {
    return formatRate(this.openRate(), this.transloco.getActiveLang(), 0);
  }

  num(value: number) {
    return formatNumber(value, this.transloco.getActiveLang());
  }
}
