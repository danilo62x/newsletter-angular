import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../ui/icon-base.component';
import { nlImage } from '../../core/data/mock';
import type { Block } from '../../core/data/types';

/**
 * Renderiza o corpo da edição a partir dos blocos. É o MESMO componente usado
 * na página pública e na prévia do editor — o que se vê é o que sai.
 */
@Component({
  selector: 'app-campaign-body',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="compact ? 'space-y-4' : 'space-y-6'">
      @for (block of blocks; track $index) {
        @switch (block.type) {
          @case ('heading') {
            <h2 [class]="'pt-1 font-bold text-heading ' + (compact ? 'text-lg' : 'text-xl sm:text-2xl')">
              {{ block.text }}
            </h2>
          }
          @case ('quote') {
            <blockquote
              [class]="
                'border-l-4 border-brand-500 py-1 pl-5 text-heading italic ' +
                (compact ? 'text-sm' : 'text-lg leading-relaxed')
              "
            >
              {{ block.text }}
            </blockquote>
          }
          @case ('list') {
            <ul class="space-y-2 pl-5">
              @for (item of block.items ?? []; track $index) {
                <li [class]="'list-disc text-body marker:text-brand-500 ' + text()">{{ item }}</li>
              }
            </ul>
          }
          @case ('image') {
            <figure class="overflow-hidden rounded-xl border border-themed">
              <img
                [src]="image(block, $index)"
                [alt]="block.text ?? ''"
                loading="lazy"
                class="aspect-[12/7] w-full object-cover"
              />
              @if (block.text) {
                <figcaption class="border-t border-themed px-4 py-2 text-xs text-muted">{{ block.text }}</figcaption>
              }
            </figure>
          }
          @case ('link') {
            @let href = block.href ?? '#';
            @if (isInternal(href)) {
              <a [routerLink]="href" [class]="linkClass">
                <ng-container *ngTemplateOutlet="linkBody; context: { $implicit: block, href: href }" />
              </a>
            } @else {
              <a [href]="href" target="_blank" rel="noreferrer" [class]="linkClass">
                <ng-container *ngTemplateOutlet="linkBody; context: { $implicit: block, href: href }" />
              </a>
            }
          }
          @case ('divider') {
            <hr class="border-t border-themed" />
          }
          @case ('button') {
            @let bhref = block.href ?? '#';
            <div>
              @if (isInternal(bhref)) {
                <a [routerLink]="bhref" [class]="buttonClass">
                  {{ block.label }}
                  <app-icon name="arrow-right" [size]="16" />
                </a>
              } @else {
                <a [href]="bhref" target="_blank" rel="noreferrer" [class]="buttonClass">
                  {{ block.label }}
                  <app-icon name="external-link" [size]="16" />
                </a>
              }
            </div>
          }
          @default {
            <p [class]="'text-body ' + text()">{{ block.text }}</p>
          }
        }
      }
    </div>

    <ng-template #linkBody let-block let-href="href">
      <span
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15"
      >
        <app-icon name="link" [size]="18" />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block truncate text-sm font-semibold text-heading">{{ block.label }}</span>
        @if (block.text) {
          <span class="mt-0.5 block text-xs text-muted">{{ block.text }}</span>
        }
        <span class="mt-1 block truncate text-[11px] text-brand-500">{{ href }}</span>
      </span>
      <app-icon name="arrow-right" [size]="16" class="mt-1 shrink-0 text-muted" />
    </ng-template>
  `,
})
export class CampaignBodyComponent {
  @Input() blocks: Block[] = [];
  /** Corpo estreito da prévia de e-mail: tipografia um pouco menor. */
  @Input() compact = false;

  protected readonly linkClass =
    'flex items-start gap-3 rounded-xl border border-themed p-4 transition hover:border-brand-300 hover:bg-brand-50/40 dark:hover:bg-brand-500/5';
  protected readonly buttonClass =
    'inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600';

  text() {
    return this.compact ? 'text-sm leading-relaxed' : 'text-base leading-relaxed';
  }

  isInternal(href: string) {
    return href.startsWith('/');
  }

  image(block: Block, index: number) {
    return nlImage(block.seed ?? `bloco-${index}`, 1200, 700);
  }
}
