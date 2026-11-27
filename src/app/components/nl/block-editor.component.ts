import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule } from '@jsverse/transloco';
import { IconComponent } from '../ui/icon-base.component';
import { emptyBlock } from '../../core/services/editor.service';
import { nlImage } from '../../core/data/mock';
import type { Block, BlockType } from '../../core/data/types';

const TYPES: { type: BlockType; icon: string }[] = [
  { type: 'paragraph', icon: 'file-text' },
  { type: 'heading', icon: 'type' },
  { type: 'quote', icon: 'quote' },
  { type: 'list', icon: 'list' },
  { type: 'image', icon: 'image' },
  { type: 'link', icon: 'link' },
  { type: 'divider', icon: 'divider' },
  { type: 'button', icon: 'mouse-pointer' },
];

/** Sementes prontas para o bloco de imagem — cada uma dá sempre a mesma foto. */
const SEEDS = ['edicao-capa', 'edicao-pauta', 'edicao-arquivo', 'edicao-numeros-abertos', 'edicao-bastidor'];

const CONTROL =
  'focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body placeholder:text-muted';

/** Editor do corpo da edição: tipo, conteúdo e ordem de cada bloco. */
@Component({
  selector: 'app-block-editor',
  standalone: true,
  imports: [FormsModule, TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4" *transloco="let t">
      @for (block of blocks; track $index) {
        @let index = $index;
        <div class="rounded-xl border border-themed p-4">
          <div class="mb-3 flex items-center justify-between gap-2">
            <select
              [ngModel]="block.type"
              (ngModelChange)="setType(index, $event)"
              class="focus-ring h-8 rounded-lg border border-themed bg-transparent px-2 text-xs font-medium text-body"
              [attr.aria-label]="t('editor.blockType')"
            >
              @for (tp of types; track tp.type) {
                <option [value]="tp.type">{{ t('editor.blocks.' + tp.type) }}</option>
              }
            </select>
            <div class="flex items-center gap-1">
              <button
                type="button"
                (click)="moved.emit({ index: index, direction: -1 })"
                [disabled]="index === 0"
                class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-heading disabled:opacity-30"
                [attr.aria-label]="t('editor.moveUp')"
              >
                <app-icon name="arrow-up" [size]="15" />
              </button>
              <button
                type="button"
                (click)="moved.emit({ index: index, direction: 1 })"
                [disabled]="index === blocks.length - 1"
                class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-heading disabled:opacity-30"
                [attr.aria-label]="t('editor.moveDown')"
              >
                <app-icon name="arrow-down" [size]="15" />
              </button>
              <button
                type="button"
                (click)="removed.emit(index)"
                class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-error-500"
                [attr.aria-label]="t('common.remove')"
              >
                <app-icon name="trash" [size]="15" />
              </button>
            </div>
          </div>

          @switch (block.type) {
            @case ('list') {
              <div class="space-y-2">
                @for (item of block.items ?? []; track $index) {
                  @let j = $index;
                  <div class="flex gap-2">
                    <input
                      [ngModel]="item"
                      (ngModelChange)="setItem(index, block, j, $event)"
                      [class]="control"
                      [placeholder]="t('editor.listItem')"
                    />
                    <button
                      type="button"
                      (click)="removeItem(index, block, j)"
                      class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500"
                      [attr.aria-label]="t('common.remove')"
                    >
                      <app-icon name="x" [size]="15" />
                    </button>
                  </div>
                }
                <button
                  type="button"
                  (click)="addItem(index, block)"
                  class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body"
                >
                  <app-icon name="plus" [size]="13" />
                  {{ t('editor.addListItem') }}
                </button>
              </div>
            }
            @case ('image') {
              <div class="grid gap-3 sm:grid-cols-[140px_1fr]">
                <img [src]="thumb(block)" alt="" class="h-24 w-full rounded-lg object-cover sm:h-full" />
                <div class="min-w-0 space-y-2">
                  <select
                    [ngModel]="block.seed ?? seeds[0]"
                    (ngModelChange)="patch(index, block, { seed: $event })"
                    [class]="control"
                    [attr.aria-label]="t('editor.imageSeed')"
                  >
                    @for (seed of seeds; track seed) {
                      <option [value]="seed">{{ t('editor.seeds.' + seed) }}</option>
                    }
                  </select>
                  <input
                    [ngModel]="block.text ?? ''"
                    (ngModelChange)="patch(index, block, { text: $event })"
                    [class]="control"
                    [placeholder]="t('editor.placeholders.image')"
                  />
                </div>
              </div>
            }
            @case ('link') {
              <div class="space-y-2">
                <input
                  [ngModel]="block.label ?? ''"
                  (ngModelChange)="patch(index, block, { label: $event })"
                  [class]="control + ' font-medium'"
                  [placeholder]="t('editor.placeholders.linkLabel')"
                />
                <input
                  [ngModel]="block.href ?? ''"
                  (ngModelChange)="patch(index, block, { href: $event })"
                  [class]="control"
                  placeholder="https://"
                />
                <input
                  [ngModel]="block.text ?? ''"
                  (ngModelChange)="patch(index, block, { text: $event })"
                  [class]="control"
                  [placeholder]="t('editor.placeholders.linkText')"
                />
              </div>
            }
            @case ('button') {
              <div class="space-y-2">
                <input
                  [ngModel]="block.label ?? ''"
                  (ngModelChange)="patch(index, block, { label: $event })"
                  [class]="control + ' font-medium'"
                  [placeholder]="t('editor.placeholders.buttonLabel')"
                />
                <input
                  [ngModel]="block.href ?? ''"
                  (ngModelChange)="patch(index, block, { href: $event })"
                  [class]="control"
                  placeholder="/assinar"
                />
              </div>
            }
            @case ('divider') {
              <p class="rounded-lg border border-dashed border-themed px-3 py-4 text-center text-xs text-muted">
                {{ t('editor.dividerHint') }}
              </p>
            }
            @case ('heading') {
              <input
                [ngModel]="block.text ?? ''"
                (ngModelChange)="patch(index, block, { text: $event })"
                [class]="control + ' font-semibold'"
                [placeholder]="t('editor.placeholders.heading')"
              />
            }
            @default {
              <textarea
                [ngModel]="block.text ?? ''"
                (ngModelChange)="patch(index, block, { text: $event })"
                [rows]="block.type === 'quote' ? 3 : 4"
                [class]="control"
                [placeholder]="t('editor.placeholders.' + block.type)"
              ></textarea>
            }
          }
        </div>
      }

      <div class="flex flex-wrap gap-2 border-t border-themed pt-4">
        <span class="self-center text-xs tracking-wider text-muted uppercase">{{ t('editor.addBlock') }}</span>
        @for (tp of types; track tp.type) {
          <button
            type="button"
            (click)="added.emit(newBlock(tp.type))"
            class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            <app-icon [name]="tp.icon" [size]="14" />
            {{ t('editor.blocks.' + tp.type) }}
          </button>
        }
      </div>
    </div>
  `,
})
export class BlockEditorComponent {
  @Input() blocks: Block[] = [];
  @Output() changed = new EventEmitter<{ index: number; block: Block }>();
  @Output() added = new EventEmitter<Block>();
  @Output() removed = new EventEmitter<number>();
  @Output() moved = new EventEmitter<{ index: number; direction: -1 | 1 }>();

  protected types = TYPES;
  protected seeds = SEEDS;
  protected control = CONTROL;

  newBlock(type: BlockType) {
    return emptyBlock(type);
  }

  thumb(block: Block) {
    return nlImage(block.seed ?? 'edicao-capa', 280, 180);
  }

  setType(index: number, type: BlockType) {
    this.changed.emit({ index, block: emptyBlock(type) });
  }

  patch(index: number, block: Block, patch: Partial<Block>) {
    this.changed.emit({ index, block: { ...block, ...patch } });
  }

  setItem(index: number, block: Block, j: number, value: string) {
    const items = [...(block.items ?? [])];
    items[j] = value;
    this.changed.emit({ index, block: { ...block, items } });
  }

  removeItem(index: number, block: Block, j: number) {
    this.changed.emit({ index, block: { ...block, items: (block.items ?? []).filter((_, k) => k !== j) } });
  }

  addItem(index: number, block: Block) {
    this.changed.emit({ index, block: { ...block, items: [...(block.items ?? []), ''] } });
  }
}
