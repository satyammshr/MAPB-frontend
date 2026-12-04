import { Component, ElementRef, effect, inject, input, signal } from '@angular/core';
import { marked } from 'marked';
import hljs from 'highlight.js/lib/common';

@Component({
  selector: 'app-markdown',
  template: '<div class="markdown" [innerHTML]="html()"></div>',
  styleUrl: './markdown.scss'
})
export class MarkdownComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly content = input.required<string>();
  readonly html = signal('');

  constructor() {
    effect(() => {
      const markdown = this.content() ?? '';
      this.html.set(marked.parse(markdown, { async: false }) as string);
      setTimeout(() => this.highlightCode());
    });
  }

  private highlightCode(): void {
    const root = this.host.nativeElement.querySelector('.markdown');
    if (!root) {
      return;
    }
    root.querySelectorAll('pre code').forEach((block) => {
      try {
        hljs.highlightElement(block as HTMLElement);
      } catch {
        // Ignore highlighting failures for unsupported languages.
      }
    });
  }
}
