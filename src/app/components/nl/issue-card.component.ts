import { ChangeDetectionStrategy, Component, Input, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { BadgeComponent } from '../ui/badge.component';
import { IconComponent } from '../ui/icon-base.component';
import { nlImage } from '../../core/data/mock';
import { excerptFromBlocks, readingMinutes } from '../../core/data/query';
import { formatDate } from '../../lib/format';
import type { Campaign } from '../../core/data/types';

@Component({
  selector: 'app-issue-card',
  standalone: true,
  imports: [RouterLink, TranslocoModule, BadgeComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <ng-container *transloco="let t">
      @switch (variant) {
        @case ('row') {
          <a
            [routerLink]="'/edicao/' + campaign.slug"
            class="flex items-start gap-4 rounded-xl border border-themed p-4 transition hover:border-brand-300 hover:bg-brand-50/40 dark:hover:bg-brand-500/5"
          >
            <img [src]="cover()" alt="" loading="lazy" class="hidden h-20 w-28 shrink-0 rounded-lg object-cover sm:block" />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                @if (campaign.series) {
                  <app-badge color="brand">{{ campaign.series }}</app-badge>
                }
                <span class="text-xs text-muted">{{ date() }}</span>
              </div>
              <h3 class="mt-1.5 text-base font-semibold text-heading">{{ campaign.title }}</h3>
              <p class="mt-1 line-clamp-2 text-sm text-muted">{{ excerpt(180) }}</p>
              <span class="mt-2 inline-flex items-center gap-1.5 text-xs text-muted">
                <app-icon name="clock" [size]="13" />
                {{ t('common.readingMinutes', { count: minutes() }) }}
              </span>
            </div>
          </a>
        }
        @case ('feature') {
          <a
            [routerLink]="'/edicao/' + campaign.slug"
            class="surface-card group grid overflow-hidden rounded-2xl border shadow-theme-sm transition hover:shadow-theme-lg lg:grid-cols-2"
          >
            <img [src]="cover()" alt="" loading="lazy" class="h-56 w-full object-cover lg:h-full" />
            <div class="flex min-w-0 flex-col justify-center p-6 md:p-8">
              <div class="flex flex-wrap items-center gap-2">
                <app-badge color="brand" icon="sparkles">{{ t('home.latest.badge') }}</app-badge>
                @if (campaign.series) {
                  <app-badge color="gray">{{ campaign.series }}</app-badge>
                }
              </div>
              <h3 class="mt-4 text-2xl font-bold text-heading">{{ campaign.title }}</h3>
              <p class="mt-3 text-sm leading-relaxed text-muted">{{ excerpt(220) }}</p>
              <div class="mt-5 flex flex-wrap items-center gap-4 text-xs text-muted">
                <span class="inline-flex items-center gap-1.5">
                  <app-icon name="calendar" [size]="14" />
                  {{ date() }}
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <app-icon name="clock" [size]="14" />
                  {{ t('common.readingMinutes', { count: minutes() }) }}
                </span>
              </div>
              <span class="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-500">
                {{ t('home.latest.read') }}
                <app-icon name="arrow-right" [size]="16" />
              </span>
            </div>
          </a>
        }
        @default {
          <a
            [routerLink]="'/edicao/' + campaign.slug"
            class="surface-card group flex flex-col overflow-hidden rounded-2xl border shadow-theme-sm transition hover:shadow-theme-lg"
          >
            <img [src]="cover()" alt="" loading="lazy" class="h-40 w-full object-cover" />
            <div class="flex min-w-0 flex-1 flex-col p-5">
              <div class="flex flex-wrap items-center gap-2">
                @if (campaign.series) {
                  <app-badge color="brand">{{ campaign.series }}</app-badge>
                }
                <span class="text-xs text-muted">{{ date() }}</span>
              </div>
              <h3 class="mt-2.5 text-base font-semibold text-heading">{{ campaign.title }}</h3>
              <p class="mt-2 line-clamp-3 flex-1 text-sm text-muted">{{ excerpt(160) }}</p>
              <span class="mt-4 inline-flex items-center gap-1.5 text-xs text-muted">
                <app-icon name="clock" [size]="13" />
                {{ t('common.readingMinutes', { count: minutes() }) }}
              </span>
            </div>
          </a>
        }
      }
    </ng-container>
  `,
})
export class IssueCardComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  constructor() {
    this.transloco.langChanges$.pipe(takeUntilDestroyed()).subscribe((l) => this.lang.set(l));
  }

  @Input({ required: true }) campaign!: Campaign;
  /** `feature` é o cartão grande da última edição; `row` é a linha do arquivo. */
  @Input() variant: 'card' | 'feature' | 'row' = 'card';

  minutes(): number {
    return readingMinutes(this.campaign.blocks);
  }

  date(): string {
    return this.campaign.sentAt ? formatDate(this.campaign.sentAt, this.lang()) : '';
  }

  cover(): string {
    return nlImage(
      'capa-' + this.campaign.slug,
      this.variant === 'feature' ? 1200 : 720,
      this.variant === 'feature' ? 700 : 420
    );
  }

  excerpt(max: number): string {
    return excerptFromBlocks(this.campaign.blocks, max);
  }
}
