import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { setLiteralTitle } from '../../core/page-title';
import { IconComponent } from '../../components/ui/icon-base.component';
import { BadgeComponent } from '../../components/ui/badge.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { EmptyStateComponent } from '../../components/ui/empty-state.component';
import { CampaignBodyComponent } from '../../components/nl/campaign-body.component';
import { SubscribeBoxComponent } from '../../components/nl/subscribe-box.component';
import { IssueCardComponent } from '../../components/nl/issue-card.component';
import { NewsletterService } from '../../core/services/newsletter.service';
import { UiService } from '../../core/services/ui.service';
import { AUTHOR, nlImage } from '../../core/data/mock';
import { campaignBySlug, readingMinutes, relatedCampaigns } from '../../core/data/query';
import { formatDate } from '../../lib/format';

@Component({
  selector: 'app-issue-page',
  standalone: true,
  imports: [
    RouterLink,
    TranslocoModule,
    IconComponent,
    BadgeComponent,
    AvatarComponent,
    EmptyStateComponent,
    CampaignBodyComponent,
    SubscribeBoxComponent,
    IssueCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      @if (campaign(); as c) {
        <article class="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
          <a routerLink="/edicoes" class="inline-flex items-center gap-1.5 text-sm font-medium text-brand-500">
            <app-icon name="arrow-left" [size]="16" />
            {{ t('issue.backToArchive') }}
          </a>

          <header class="mt-6">
            <div class="flex flex-wrap items-center gap-2">
              @if (c.series) {
                <app-badge color="brand">{{ c.series }}</app-badge>
              }
              @for (tg of c.tags; track tg) {
                <app-badge color="gray" icon="tag">{{ tg }}</app-badge>
              }
            </div>
            <h1 class="mt-4 text-3xl leading-tight font-bold text-heading sm:text-title-md">{{ c.title }}</h1>
            <p class="mt-3 text-base text-muted">{{ c.preheader }}</p>

            <div class="mt-6 flex flex-wrap items-center gap-4 border-y border-themed py-4">
              <div class="flex min-w-0 items-center gap-3">
                <app-avatar [src]="author.avatar" [name]="author.name" size="md" />
                <div class="min-w-0">
                  <p class="truncate text-sm font-semibold text-heading">{{ author.name }}</p>
                  <p class="truncate text-xs text-muted">
                    {{ c.sentAt ? date(c.sentAt) : '' }} ·
                    {{ t('common.readingMinutes', { count: minutes() }) }}
                  </p>
                </div>
              </div>
              <button
                type="button"
                (click)="share()"
                class="ml-auto inline-flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <app-icon name="share" [size]="16" />
                {{ t('issue.share') }}
              </button>
            </div>
          </header>

          <img [src]="cover(c.slug)" alt="" class="mt-8 aspect-[12/7] w-full rounded-2xl object-cover" />

          <div class="mt-10">
            <app-campaign-body [blocks]="c.blocks" />
          </div>

          <div class="mt-12 rounded-2xl border border-themed bg-brand-50/60 p-6 dark:bg-brand-500/10">
            <h2 class="text-lg font-bold text-heading">{{ t('issue.subscribeTitle') }}</h2>
            <p class="mt-1.5 text-sm text-muted">{{ t('issue.subscribeDesc') }}</p>
            <div class="mt-5">
              <app-subscribe-box />
            </div>
          </div>

          @if (related().length > 0) {
            <section class="mt-14">
              <h2 class="text-lg font-bold text-heading">{{ t('issue.related') }}</h2>
              <div class="mt-5 grid gap-6 sm:grid-cols-3">
                @for (r of related(); track r.id) {
                  <app-issue-card [campaign]="r" />
                }
              </div>
            </section>
          }
        </article>
      } @else {
        <div class="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
          <app-empty-state icon="inbox" [title]="t('issue.notFoundTitle')" [description]="t('issue.notFoundDesc')">
            <a
              routerLink="/edicoes"
              class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <app-icon name="arrow-left" [size]="16" />
              {{ t('issue.backToArchive') }}
            </a>
          </app-empty-state>
        </div>
      }
    </ng-container>
  `,
})
export class IssuePageComponent {
  private nl = inject(NewsletterService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);
  private route = inject(ActivatedRoute);

  protected author = AUTHOR;

  readonly slug = signal(this.route.snapshot.paramMap.get('slug') ?? '');

  readonly campaign = computed(() => {
    const found = campaignBySlug(this.nl.campaigns(), this.slug());
    return found && found.status === 'enviada' ? found : undefined;
  });

  readonly related = computed(() => {
    const c = this.campaign();
    return c ? relatedCampaigns(this.nl.campaigns(), c, 3) : [];
  });

  readonly minutes = computed(() => {
    const c = this.campaign();
    return c ? readingMinutes(c.blocks) : 1;
  });

  constructor() {
    this.route.paramMap
      .pipe(takeUntilDestroyed())
      .subscribe((params) => this.slug.set(params.get('slug') ?? ''));

    effect(() => {
      const c = this.campaign();
      setLiteralTitle(c ? c.title : '');
    });
  }

  cover(slug: string) {
    return nlImage(`capa-${slug}`, 1200, 700);
  }

  date(iso: string) {
    return formatDate(iso, this.transloco.getActiveLang());
  }

  share() {
    const c = this.campaign();
    if (!c) return;
    const url = `${window.location.origin}/edicao/${c.slug}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => undefined);
    }
    this.ui.notifySuccess(this.transloco.translate('issue.linkCopied'));
  }
}
