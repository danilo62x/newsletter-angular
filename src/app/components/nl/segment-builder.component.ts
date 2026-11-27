import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { IconComponent } from '../ui/icon-base.component';
import { AvatarComponent } from '../ui/avatar.component';
import { segmentMembers } from '../../core/data/query';
import { formatNumber } from '../../lib/format';
import type {
  ConditionField,
  ConditionOperator,
  SegmentCondition,
  Subscriber,
} from '../../core/data/types';

const FIELDS: ConditionField[] = ['plano', 'tags', 'abriu', 'inscricao', 'origem', 'status'];

/** Operadores que fazem sentido para cada campo. */
const OPERATORS: Record<ConditionField, ConditionOperator[]> = {
  plano: ['igual', 'diferente'],
  status: ['igual', 'diferente'],
  origem: ['igual', 'diferente'],
  tags: ['contem', 'nao-contem'],
  abriu: ['ultimos-dias', 'nao-contem'],
  inscricao: ['ultimos-dias', 'antes-de', 'depois-de'],
};

const PLAN_VALUES = ['gratis', 'mensal', 'anual'];
const STATUS_VALUES = ['ativo', 'cancelado', 'rejeitado'];
const SOURCE_VALUES = ['site', 'importado', 'indicacao', 'evento'];

export function defaultCondition(field: ConditionField = 'plano'): SegmentCondition {
  const operator = OPERATORS[field][0];
  const value =
    field === 'plano'
      ? 'mensal'
      : field === 'status'
        ? 'ativo'
        : field === 'origem'
          ? 'site'
          : field === 'tags'
            ? 'produto'
            : field === 'abriu'
              ? '30'
              : '30';
  return { field, operator, value };
}

const CONTROL =
  'focus-ring rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body placeholder:text-muted';

/**
 * Construtor de condições com contagem ao vivo: cada mudança refiltra a lista
 * de assinantes de verdade e o número no topo acompanha.
 */
@Component({
  selector: 'app-segment-builder',
  standalone: true,
  imports: [FormsModule, TranslocoModule, IconComponent, AvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4" *transloco="let t">
      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-50 px-4 py-3 dark:bg-brand-500/10"
      >
        <div class="flex items-center gap-3">
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white">
            <app-icon name="users" [size]="18" />
          </span>
          <div class="min-w-0">
            <p class="text-lg font-bold text-heading">
              {{ num(members().length) }}
              <span class="text-sm font-normal text-muted">
                {{ t('segments.ofTotal', { total: num(subscribers.length) }) }}
              </span>
            </p>
            <p class="text-xs text-muted">{{ t('segments.liveCount') }}</p>
          </div>
        </div>
        @if (preview().length > 0) {
          <div class="flex -space-x-2">
            @for (s of preview(); track s.id) {
              <span class="rounded-full ring-2 ring-white dark:ring-gray-dark">
                <app-avatar [src]="s.avatar" [name]="s.name" size="sm" />
              </span>
            }
          </div>
        }
      </div>

      <div class="space-y-3">
        @for (cond of conditions; track $index) {
          @let index = $index;
          <div class="rounded-xl border border-themed p-3">
            <div class="grid gap-2 sm:grid-cols-[1fr_1fr_1.2fr_auto]">
              <select
                [ngModel]="cond.field"
                (ngModelChange)="setCondition(index, { field: $event })"
                [class]="control"
                [attr.aria-label]="t('segments.field')"
              >
                @for (f of fields; track f) {
                  <option [value]="f">{{ t('segments.fields.' + f) }}</option>
                }
              </select>
              <select
                [ngModel]="cond.operator"
                (ngModelChange)="setCondition(index, { operator: $event })"
                [class]="control"
                [attr.aria-label]="t('segments.operator')"
              >
                @for (op of operatorsFor(cond.field); track op) {
                  <option [value]="op">{{ t('segments.operators.' + op) }}</option>
                }
              </select>
              <div class="min-w-0">
                @switch (valueKind(cond)) {
                  @case ('select') {
                    <select
                      [ngModel]="cond.value"
                      (ngModelChange)="setCondition(index, { value: $event })"
                      [class]="control + ' w-full'"
                      [attr.aria-label]="t('segments.value')"
                    >
                      @for (v of valueOptions(cond.field); track v) {
                        <option [value]="v">
                          {{ cond.field === 'plano' ? t('plans.' + v + '.name') : t(valuePrefix(cond.field) + '.' + v) }}
                        </option>
                      }
                    </select>
                  }
                  @case ('date') {
                    <input
                      type="date"
                      [ngModel]="cond.value"
                      (ngModelChange)="setCondition(index, { value: $event })"
                      [class]="control + ' w-full'"
                      [attr.aria-label]="t('segments.value')"
                    />
                  }
                  @case ('days') {
                    <div class="flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        [ngModel]="cond.value"
                        (ngModelChange)="setCondition(index, { value: $event })"
                        [class]="control + ' w-full'"
                        [attr.aria-label]="t('segments.value')"
                      />
                      <span class="shrink-0 text-xs text-muted">{{ t('segments.days') }}</span>
                    </div>
                  }
                  @default {
                    <input
                      [ngModel]="cond.value"
                      (ngModelChange)="setCondition(index, { value: $event })"
                      [class]="control + ' w-full'"
                      [placeholder]="t('segments.tagPlaceholder')"
                      [attr.aria-label]="t('segments.value')"
                    />
                  }
                }
              </div>
              <button
                type="button"
                (click)="remove(index)"
                class="flex h-10 w-10 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500"
                [attr.aria-label]="t('common.remove')"
              >
                <app-icon name="trash" [size]="16" />
              </button>
            </div>
            @if (index < conditions.length - 1) {
              <p class="mt-2 text-[11px] font-semibold tracking-wider text-muted uppercase">{{ t('segments.and') }}</p>
            }
          </div>
        }

        @if (conditions.length === 0) {
          <p class="rounded-xl border border-dashed border-themed px-4 py-6 text-center text-sm text-muted">
            {{ t('segments.emptyConditions') }}
          </p>
        }
      </div>

      <button
        type="button"
        (click)="add()"
        class="inline-flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
      >
        <app-icon name="plus" [size]="16" />
        {{ t('segments.addCondition') }}
      </button>
    </div>
  `,
})
export class SegmentBuilderComponent {
  private transloco = inject(TranslocoService);

  @Input() conditions: SegmentCondition[] = [];
  @Input() subscribers: Subscriber[] = [];
  @Output() changed = new EventEmitter<SegmentCondition[]>();

  protected fields = FIELDS;
  protected control = CONTROL;

  members() {
    return segmentMembers(this.subscribers, this.conditions);
  }

  preview() {
    return this.members().slice(0, 6);
  }

  num(value: number) {
    return formatNumber(value, this.transloco.getActiveLang());
  }

  operatorsFor(field: ConditionField) {
    return OPERATORS[field];
  }

  valueKind(cond: SegmentCondition): 'select' | 'date' | 'days' | 'text' {
    if (cond.field === 'plano' || cond.field === 'status' || cond.field === 'origem') return 'select';
    if (cond.field === 'inscricao' && cond.operator !== 'ultimos-dias') return 'date';
    if (cond.field === 'abriu' || cond.field === 'inscricao') return 'days';
    return 'text';
  }

  valueOptions(field: ConditionField) {
    return field === 'plano' ? PLAN_VALUES : field === 'status' ? STATUS_VALUES : SOURCE_VALUES;
  }

  valuePrefix(field: ConditionField) {
    return field === 'plano' ? 'plans' : field === 'status' ? 'subStatuses' : 'sources';
  }

  setCondition(index: number, patch: Partial<SegmentCondition>) {
    this.changed.emit(
      this.conditions.map((c, i) => {
        if (i !== index) return c;
        // Trocar o campo troca também os operadores e o valor sugerido.
        if (patch.field && patch.field !== c.field) return defaultCondition(patch.field);
        return { ...c, ...patch };
      })
    );
  }

  remove(index: number) {
    this.changed.emit(this.conditions.filter((_, i) => i !== index));
  }

  add() {
    this.changed.emit([...this.conditions, defaultCondition()]);
  }
}
