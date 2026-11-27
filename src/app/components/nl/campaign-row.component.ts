import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { IconComponent } from '../ui/icon-base.component';
import { RateCellComponent } from './rate-cell.component';
import { CampaignPillComponent } from './status-pill.component';
import { isLate, rates, recipientsOf, segmentById } from '../../core/data/query';
import { formatDateTime, formatNumber } from '../../lib/format';
import type { Campaign, CampaignRates, Segment, Subscriber } from '../../core/data/types';

/** Uma linha da tabela de campanhas. Toda taxa aqui é derivada em `query.ts`. */
@Component({
  selector: 'app-campaign-row, tr[app-campaign-row]',
  standalone: true,
  imports: [RouterLink, TranslocoModule, IconComponent, RateCellComponent, CampaignPillComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'row',
    class: 'table-row border-b border-themed last:border-0 hover:bg-gray-50 dark:hover:bg-white/5',
  },
  template: `
    <ng-container *transloco="let t">
      <td class="px-5 py-4">
        <div class="min-w-0 max-w-md">
          <a
            [routerLink]="'/app/campanhas/' + campaign.id"
            class="block truncate font-medium text-heading hover:text-brand-500"
          >
            {{ campaign.title }}
          </a>
          <p class="mt-0.5 truncate text-xs text-muted">{{ campaign.subject }}</p>
          <div class="mt-1.5 flex flex-wrap items-center gap-2">
            <app-campaign-pill [campaign]="campaign" />
            @if (campaign.subjectB) {
              <span
                class="inline-flex items-center gap-1 rounded-full bg-blue-light-50 px-2 py-0.5 text-[11px] font-medium text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500"
              >
                <app-icon name="split" [size]="11" />
                {{ t('campaigns.abBadge') }}
              </span>
            }
          </div>
        </div>
      </td>
      <td class="px-5 py-4 text-sm">
        <span [class]="late() ? 'font-medium text-error-500' : 'text-body'">{{ when() }}</span>
        @if (late()) {
          <p class="mt-0.5 text-xs text-error-500">{{ t('campaigns.lateHint') }}</p>
        }
      </td>
      <td class="px-5 py-4 text-sm">
        @if (segment(); as s) {
          <span class="inline-flex items-center gap-1.5 text-body">
            <span class="h-2 w-2 shrink-0 rounded-full" [style.background-color]="s.color"></span>
            <span class="truncate">{{ s.name }}</span>
          </span>
        } @else {
          <span class="text-muted">{{ t('campaigns.allSubscribers') }}</span>
        }
        <p class="mt-0.5 text-xs text-muted">
          {{
            campaign.status === 'enviada'
              ? t('campaigns.sentCount', { count: estimated() })
              : t('campaigns.estimated', { count: estimated() })
          }}
        </p>
      </td>
      <td class="px-5 py-4">
        <app-rate-cell [value]="r().openRate" [bar]="true" [max]="0.8" tone="success" />
      </td>
      <td class="px-5 py-4">
        <app-rate-cell [value]="r().clickRate" [bar]="true" [max]="0.4" tone="brand" />
      </td>
      <td class="px-5 py-4">
        <app-rate-cell [value]="r().unsubRate" tone="error" />
        @if (campaign.status === 'enviada') {
          <p class="mt-0.5 text-xs text-muted">{{ unsubCount() }}</p>
        }
      </td>
      <td class="px-5 py-4">
        <div class="flex items-center justify-end gap-1">
          <a
            [routerLink]="'/app/campanhas/' + campaign.id"
            class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-brand-500"
            [attr.aria-label]="t('common.edit')"
            [title]="t('common.edit')"
          >
            <app-icon name="edit" [size]="15" />
          </a>
          <button
            type="button"
            (click)="duplicated.emit(campaign.id)"
            class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-brand-500"
            [attr.aria-label]="t('campaigns.duplicate')"
            [title]="t('campaigns.duplicate')"
          >
            <app-icon name="copy" [size]="15" />
          </button>
          <button
            type="button"
            (click)="removed.emit(campaign.id)"
            class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500"
            [attr.aria-label]="t('common.remove')"
            [title]="t('common.remove')"
          >
            <app-icon name="trash" [size]="15" />
          </button>
        </div>
      </td>
    </ng-container>
  `,
})
export class CampaignRowComponent {
  private transloco = inject(TranslocoService);
  private lang = signal(this.transloco.getActiveLang());

  constructor() {
    this.transloco.langChanges$.pipe(takeUntilDestroyed()).subscribe((l) => this.lang.set(l));
  }

  @Input({ required: true }) campaign!: Campaign;
  @Input({ required: true }) segments!: Segment[];
  @Input({ required: true }) subscribers!: Subscriber[];
  @Output() duplicated = new EventEmitter<number>();
  @Output() removed = new EventEmitter<number>();

  r(): CampaignRates {
    return rates(this.campaign);
  }

  segment(): Segment | undefined {
    return segmentById(this.segments, this.campaign.segmentId);
  }

  late(): boolean {
    return isLate(this.campaign);
  }

  estimated(): number {
    return this.campaign.status === 'enviada'
      ? this.campaign.sent
      : recipientsOf(this.campaign, this.segments, this.subscribers).length;
  }

  when(): string {
    const c = this.campaign;
    const lang = this.lang();
    if (c.status === 'enviada' && c.sentAt) return formatDateTime(c.sentAt, lang);
    return c.scheduledAt ? formatDateTime(c.scheduledAt, lang) : '—';
  }

  unsubCount(): string {
    return formatNumber(this.campaign.unsubscribed, this.lang());
  }
}
