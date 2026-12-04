import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageDto, ProviderDto } from '../../../core/models';
import { ComposerComponent } from '../composer/composer';
import { MessageListComponent } from '../message-list/message-list';

@Component({
  selector: 'app-chat-view',
  imports: [FormsModule, ComposerComponent, MessageListComponent],
  templateUrl: './chat-view.html',
  styleUrl: './chat-view.scss'
})
export class ChatViewComponent {
  readonly messages = input.required<MessageDto[]>();
  readonly sending = input(false);
  readonly providers = input.required<ProviderDto[]>();
  readonly currentProvider = input<string>('');
  readonly currentModel = input<string>('');
  readonly autoRoute = input(true);
  readonly error = input<string | null>(null);
  readonly activeProvider = input<string | null>(null);
  readonly activeModel = input<string | null>(null);

  readonly providerChange = output<string>();
  readonly modelChange = output<string>();
  readonly autoRouteChange = output<boolean>();
  readonly send = output<string>();
  readonly stop = output<void>();
  readonly regenerate = output<MessageDto>();

  activeRouteLabel(): string {
    const provider = this.activeProvider();
    const model = this.activeModel();
    if (!provider && !model) {
      return '';
    }
    return [provider, model].filter(Boolean).join(' / ');
  }

  availableProviders(): ProviderDto[] {
    return this.providers().filter((provider) => provider.enabled && provider.hasApiKey);
  }

  modelsForProvider(providerName: string) {
    return this.providers().find((provider) => provider.providerName === providerName)?.models.filter((model) => model.enabled) ?? [];
  }

  onProviderChange(event: Event): void {
    this.providerChange.emit((event.target as HTMLSelectElement).value);
  }

  onModelChange(event: Event): void {
    this.modelChange.emit((event.target as HTMLSelectElement).value);
  }

  onAutoRouteChange(event: Event): void {
    this.autoRouteChange.emit((event.target as HTMLInputElement).checked);
  }
}
