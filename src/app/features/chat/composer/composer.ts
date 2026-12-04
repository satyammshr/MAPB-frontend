import { Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-composer',
  templateUrl: './composer.html',
  styleUrl: './composer.scss'
})
export class ComposerComponent {
  readonly sending = input(false);
  readonly disabled = input(false);
  readonly send = output<string>();
  readonly stop = output<void>();

  readonly text = signal('');

  submit(): void {
    const value = this.text().trim();
    if (!value || this.sending() || this.disabled()) {
      return;
    }
    this.send.emit(value);
    this.text.set('');
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.submit();
    }
  }
}
