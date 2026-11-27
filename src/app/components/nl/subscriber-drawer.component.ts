import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { DrawerComponent } from '../ui/drawer.component';
import { AvatarComponent } from '../ui/avatar.component';
import { BadgeComponent } from '../ui/badge.component';
import { IconComponent } from '../ui/icon-base.component';
import { PlanPillComponent, SourcePillComponent, SubStatusPillComponent } from './status-pill.component';
import { subscriberTimeline } from '../../core/data/query';
import { formatDate, formatDateTime, formatNumber } from '../../lib/format';
import { NewsletterService } from '../../core/services/newsletter.service';
import { UiService } from '../../core/services/ui.service';
import type { Campaign, Subscriber } from '../../core/data/types';

const EVENT_ICON: Record<string, string> = {
  joined: 'user-plus',
  opened: 'mail-open',
  clicked: 'mouse-pointer',
  canceled: 'user-minus',
  campaign: 'send',
};

/** Ficha do assinante com o histórico montado a partir das datas dele. */
@Component({
  selector: 'app-subscriber-drawer',
  standalone: true,
  imports: [
    FormsModule,
    TranslocoModule,
    DrawerComponent,
    AvatarComponent,
    BadgeComponent,
    IconComponent,
    PlanPillComponent,
    SourcePillComponent,
    SubStatusPillComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-drawer
      *transloco="let t"
      [open]="subscriber !== null"
      (closed)="closed.emit()"
      [title]="subscriber?.name ?? ''"
      [subtitle]="subscriber?.email ?? ''"
      width="max-w-lg"
      [hasFooter]="subscriber !== null"
    >
      @if (subscriber; as sub) {
        <div class="space-y-6">
          <div class="flex items-center gap-4">
            <app-avatar [src]="sub.avatar" [name]="sub.name" size="xl" />
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <app-sub-status-pill [status]="sub.status" />
                <app-plan-pill [plan]="sub.plan" />
              </div>
              <p class="mt-2 truncate text-sm text-muted">{{ sub.email }}</p>
              <div class="mt-1">
                <app-source-pill [source]="sub.source" />
              </div>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-3">
            <div class="rounded-xl border border-themed p-3 text-center">
              <p class="text-lg font-bold text-heading">{{ num(sub.opens) }}</p>
              <p class="text-xs text-muted">{{ t('subscribers.opens') }}</p>
            </div>
            <div class="rounded-xl border border-themed p-3 text-center">
              <p class="text-lg font-bold text-heading">{{ num(sub.clicks) }}</p>
              <p class="text-xs text-muted">{{ t('subscribers.clicks') }}</p>
            </div>
            <div class="rounded-xl border border-themed p-3 text-center">
              <p class="text-lg font-bold text-heading">
                {{ sub.lastOpenAt ? date(sub.lastOpenAt) : '—' }}
              </p>
              <p class="text-xs text-muted">{{ t('subscribers.lastOpen') }}</p>
            </div>
          </div>

          <div>
            <h4 class="text-sm font-semibold text-heading">{{ t('subscribers.tags') }}</h4>
            <div class="mt-2 flex flex-wrap gap-2">
              @if (sub.tags.length === 0) {
                <span class="text-sm text-muted">{{ t('subscribers.noTags') }}</span>
              }
              @for (tg of sub.tags; track tg) {
                <app-badge color="gray" icon="tag">{{ tg }}</app-badge>
              }
            </div>
            <div class="mt-3 flex gap-2">
              <input
                name="newTag"
                [ngModel]="tag()"
                (ngModelChange)="tag.set($event)"
                (keydown.enter)="addTag()"
                [placeholder]="t('subscribers.newTag')"
                class="focus-ring min-w-0 flex-1 rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body placeholder:text-muted"
              />
              <button
                type="button"
                (click)="addTag()"
                class="shrink-0 rounded-lg border border-themed px-3 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                {{ t('common.add') }}
              </button>
            </div>
          </div>

          <div>
            <h4 class="text-sm font-semibold text-heading">{{ t('subscribers.history') }}</h4>
            <ol class="mt-3 space-y-3">
              @for (ev of events(); track $index) {
                <li class="flex items-start gap-3">
                  <span
                    class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                  >
                    <app-icon [name]="eventIcon(ev.key)" [size]="14" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <p class="text-sm text-body">
                      {{
                        ev.label
                          ? t('subscribers.events.campaign', { title: ev.label })
                          : t('subscribers.events.' + ev.key)
                      }}
                    </p>
                    <p class="text-xs text-muted">{{ dateTime(ev.at) }}</p>
                  </div>
                </li>
              }
            </ol>
          </div>
        </div>
      }

      <div drawerFooter class="flex flex-wrap gap-2">
        @if (subscriber; as sub) {
          @if (sub.status === 'ativo') {
            <button
              type="button"
              (click)="cancel(sub)"
              class="inline-flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-error-600 transition hover:bg-error-50 dark:hover:bg-error-500/10"
            >
              <app-icon name="user-minus" [size]="16" />
              {{ t('subscribers.cancel') }}
            </button>
          } @else {
            <button
              type="button"
              (click)="reactivate(sub)"
              class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <app-icon name="user-check" [size]="16" />
              {{ t('subscribers.reactivate') }}
            </button>
          }
          <button
            type="button"
            (click)="closed.emit()"
            class="inline-flex h-10 items-center rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            {{ t('common.close') }}
          </button>
        }
      </div>
    </app-drawer>
  `,
})
export class SubscriberDrawerComponent {
  private nl = inject(NewsletterService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  @Input() subscriber: Subscriber | null = null;
  @Input() campaigns: Campaign[] = [];
  @Output() closed = new EventEmitter<void>();

  readonly tag = signal('');

  events() {
    return this.subscriber ? subscriberTimeline(this.subscriber, this.campaigns) : [];
  }

  eventIcon(key: string) {
    return EVENT_ICON[key];
  }

  num(value: number) {
    return formatNumber(value, this.transloco.getActiveLang());
  }
  date(iso: string) {
    return formatDate(iso, this.transloco.getActiveLang());
  }
  dateTime(iso: string) {
    return formatDateTime(iso, this.transloco.getActiveLang());
  }

  addTag() {
    const sub = this.subscriber;
    if (!sub) return;
    const clean = this.tag().trim();
    if (!clean || sub.tags.includes(clean)) return;
    this.nl.updateSubscriber(sub.id, { tags: [...sub.tags, clean] });
    this.tag.set('');
    this.ui.notifySuccess(this.transloco.translate('subscribers.tagAdded', { tag: clean }));
  }

  cancel(sub: Subscriber) {
    this.nl.setSubscriberStatus(sub.id, 'cancelado');
    this.ui.notifySuccess(this.transloco.translate('subscribers.canceledToast', { name: sub.name }));
  }

  reactivate(sub: Subscriber) {
    this.nl.setSubscriberStatus(sub.id, 'ativo');
    this.ui.notifySuccess(this.transloco.translate('subscribers.reactivatedToast', { name: sub.name }));
  }
}
