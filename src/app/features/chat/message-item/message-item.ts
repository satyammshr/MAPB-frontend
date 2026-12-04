import { Component, input, output, signal } from '@angular/core';
import { MarkdownComponent } from '../markdown/markdown';
import { MessageDto } from '../../../core/models';

@Component({
  selector: 'app-message-item',
  imports: [MarkdownComponent],
  templateUrl: './message-item.html',
  styleUrl: './message-item.scss'
})
export class MessageItemComponent {
  readonly message = input.required<MessageDto>();
  readonly canRegenerate = input(false);
  readonly regenerate = output<void>();

  readonly copied = signal(false);

  get isUser(): boolean {
    return this.message().role === 'user';
  }

  async copyContent(): Promise<void> {
    const content = this.message().content;
    try {
      await navigator.clipboard.writeText(content);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1500);
    } catch {
      this.copied.set(false);
    }
  }

  formatTokens(message: MessageDto): string {
    if (!message.totalTokens) {
      return '';
    }
    return `${message.totalTokens} tokens`;
  }
}
