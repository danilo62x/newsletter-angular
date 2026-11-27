import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { usePageTitle } from '../../core/page-title';
import { PageHeaderComponent } from '../../components/app/page-header.component';
import { IconComponent } from '../../components/ui/icon-base.component';
import { ModalComponent } from '../../components/ui/modal.component';
import { EmptyStateComponent } from '../../components/ui/empty-state.component';
import { AvatarComponent } from '../../components/ui/avatar.component';
import { SegmentBuilderComponent, defaultCondition } from '../../components/nl/segment-builder.component';
import { NewsletterService } from '../../core/services/newsletter.service';
import { UiService } from '../../core/services/ui.service';
import { activeSubscribers, segmentMembers } from '../../core/data/query';
import { formatNumber } from '../../lib/format';
import type { Segment, SegmentCondition } from '../../core/data/types';

const COLORS = ['#465fff', '#12b76a', '#f79009', '#0ba5ec', '#f04438', '#7592ff'];

interface Editing {
  id: number | null;
  name: string;
  color: string;
  conditions: SegmentCondition[];
}

@Component({
  selector: 'app-segments-page',
  standalone: true,
  imports: [
    FormsModule,
    TranslocoModule,
    PageHeaderComponent,
    IconComponent,
    ModalComponent,
    EmptyStateComponent,
    AvatarComponent,
    SegmentBuilderComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      <app-page-header [title]="t('segments.title')" [subtitle]="t('segments.subtitle')">
        <button
          type="button"
          (click)="startNew()"
          class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <app-icon name="plus" [size]="16" />
          {{ t('segments.new') }}
        </button>
      </app-page-header>

      @if (nl.segments().length === 0) {
        <div class="surface-card rounded-2xl border">
          <app-empty-state icon="filter" [title]="t('segments.emptyTitle')" [description]="t('segments.emptyDesc')">
            <button
              type="button"
              (click)="startNew()"
              class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <app-icon name="plus" [size]="16" />
              {{ t('segments.new') }}
            </button>
          </app-empty-state>
        </div>
      } @else {
        <div class="grid gap-6 lg:grid-cols-2">
          @for (segment of nl.segments(); track segment.id) {
            @let members = membersOf(segment);
            @let share = shareOf(members.length);
            <div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">
              <div class="flex items-start justify-between gap-3">
                <div class="flex min-w-0 items-start gap-3">
                  <span
                    class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
                    [style.background-color]="segment.color"
                  >
                    <app-icon name="filter" [size]="20" />
                  </span>
                  <div class="min-w-0">
                    <h2 class="truncate text-base font-semibold text-heading">{{ segment.name }}</h2>
                    <p class="mt-0.5 text-xs text-muted">
                      {{ t('segments.conditionCount', { count: segment.conditions.length }) }}
                    </p>
                  </div>
                </div>
                <div class="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    (click)="startEdit(segment)"
                    class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-brand-500"
                    [attr.aria-label]="t('common.edit')"
                  >
                    <app-icon name="edit" [size]="15" />
                  </button>
                  <button
                    type="button"
                    (click)="toRemove.set(segment.id)"
                    class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500"
                    [attr.aria-label]="t('common.remove')"
                  >
                    <app-icon name="trash" [size]="15" />
                  </button>
                </div>
              </div>

              <div class="mt-5 flex items-end justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-title-sm font-bold text-heading">{{ num(members.length) }}</p>
                  <p class="text-xs text-muted">{{ t('segments.people', { share: share }) }}</p>
                </div>
                <div class="flex -space-x-2">
                  @for (s of members.slice(0, 5); track s.id) {
                    <span class="rounded-full ring-2 ring-white dark:ring-gray-dark">
                      <app-avatar [src]="s.avatar" [name]="s.name" size="xs" />
                    </span>
                  }
                </div>
              </div>

              <div class="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div class="h-full rounded-full" [style.width.%]="share" [style.background-color]="segment.color"></div>
              </div>

              <ul class="mt-4 space-y-1.5">
                @for (c of segment.conditions; track $index) {
                  <li class="flex items-center gap-2 text-xs text-muted">
                    <app-icon name="corner-down-right" [size]="13" class="text-gray-400" />
                    <span class="truncate">
                      {{ t('segments.fields.' + c.field) }} · {{ t('segments.operators.' + c.operator) }} ·
                      <span class="font-medium text-body">{{ c.value }}</span>
                    </span>
                  </li>
                }
              </ul>
            </div>
          }
        </div>
      }

      <app-modal
        [open]="editing() !== null"
        (closed)="editing.set(null)"
        [title]="editing()?.id === null ? t('segments.new') : t('segments.edit')"
        [subtitle]="t('segments.modalSubtitle')"
        size="xl"
        [hasFooter]="true"
      >
        @if (editing(); as ed) {
          <div class="space-y-5">
            <div class="grid gap-4 sm:grid-cols-[1fr_auto]">
              <label class="block">
                <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('segments.name') }}</span>
                <input
                  name="segmentName"
                  [ngModel]="ed.name"
                  (ngModelChange)="patch({ name: $event })"
                  class="focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted"
                  [placeholder]="t('segments.namePlaceholder')"
                />
              </label>
              <div>
                <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('segments.color') }}</span>
                <div class="flex gap-2">
                  @for (c of colors; track c) {
                    <button
                      type="button"
                      (click)="patch({ color: c })"
                      [attr.aria-label]="c"
                      [class]="
                        'h-9 w-9 rounded-lg border-2 transition ' +
                        (ed.color === c ? 'border-heading' : 'border-transparent')
                      "
                      [style.background-color]="c"
                    ></button>
                  }
                </div>
              </div>
            </div>

            <app-segment-builder
              [conditions]="ed.conditions"
              [subscribers]="nl.subscribers()"
              (changed)="patch({ conditions: $event })"
            />
          </div>
        }
        <div modalFooter class="flex items-center justify-end gap-2">
          <button
            type="button"
            (click)="editing.set(null)"
            class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="button"
            (click)="save()"
            class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            {{ t('common.save') }}
          </button>
        </div>
      </app-modal>

      <app-modal
        [open]="toRemove() !== null"
        (closed)="toRemove.set(null)"
        [title]="t('segments.removeTitle')"
        size="sm"
        [hasFooter]="true"
      >
        <p class="text-sm text-muted">{{ t('segments.removeDesc') }}</p>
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
export class SegmentsPageComponent {
  nl = inject(NewsletterService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  protected colors = COLORS;

  readonly editing = signal<Editing | null>(null);
  readonly toRemove = signal<number | null>(null);

  readonly active = computed(() => activeSubscribers(this.nl.subscribers()));

  constructor() {
    usePageTitle('appNav.segments');
  }

  membersOf(segment: Segment) {
    return segmentMembers(this.active(), segment.conditions);
  }

  shareOf(count: number) {
    const total = this.active().length;
    return total ? Math.round((count / total) * 100) : 0;
  }

  num(value: number) {
    return formatNumber(value, this.transloco.getActiveLang());
  }

  startNew() {
    this.editing.set({ id: null, name: '', color: COLORS[0], conditions: [defaultCondition()] });
  }

  startEdit(segment: Segment) {
    this.editing.set({
      id: segment.id,
      name: segment.name,
      color: segment.color,
      conditions: segment.conditions.map((c) => ({ ...c })),
    });
  }

  patch(patch: Partial<Editing>) {
    this.editing.update((e) => (e ? { ...e, ...patch } : e));
  }

  save() {
    const editing = this.editing();
    if (!editing) return;
    const name = editing.name.trim() || this.transloco.translate('segments.untitled');
    if (editing.id === null) {
      this.nl.addSegment({ name, color: editing.color, conditions: editing.conditions });
      this.ui.notifySuccess(this.transloco.translate('segments.created'));
    } else {
      this.nl.updateSegment(editing.id, { name, color: editing.color, conditions: editing.conditions });
      this.ui.notifySuccess(this.transloco.translate('segments.updated'));
    }
    this.editing.set(null);
  }

  confirmRemove() {
    const id = this.toRemove();
    if (id !== null) this.nl.removeSegment(id);
    this.toRemove.set(null);
    this.ui.notifySuccess(this.transloco.translate('segments.removed'));
  }
}
