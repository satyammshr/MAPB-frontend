import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ConversationDto } from '../../../core/models';

@Component({
  selector: 'app-sidebar',
  imports: [DatePipe, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss'
})
export class SidebarComponent {
  readonly conversations = input.required<ConversationDto[]>();
  readonly selectedId = input<number | null>(null);
  readonly search = input('');
  readonly theme = input<'dark' | 'light'>('dark');

  readonly select = output<number>();
  readonly newChat = output<void>();
  readonly deleteConversation = output<number>();
  readonly searchChange = output<string>();
  readonly toggleTheme = output<void>();

  onSearchInput(event: Event): void {
    this.searchChange.emit((event.target as HTMLInputElement).value);
  }
}
