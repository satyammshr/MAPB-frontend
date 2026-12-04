import { Component, input, output } from '@angular/core';
import { MessageItemComponent } from '../message-item/message-item';
import { MessageDto } from '../../../core/models';

@Component({
  selector: 'app-message-list',
  imports: [MessageItemComponent],
  templateUrl: './message-list.html',
  styleUrl: './message-list.scss'
})
export class MessageListComponent {
  readonly messages = input.required<MessageDto[]>();
  readonly sending = input(false);
  readonly regenerate = output<MessageDto>();

  isLastAssistant(index: number): boolean {
    const messages = this.messages();
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') {
        return i === index;
      }
    }
    return false;
  }
}
