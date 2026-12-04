import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import {
  ConversationDto,
  MessageDto,
  ProviderDto,
  SettingsDto
} from '../../../core/models';
import { ThemeService } from '../../../core/theme.service';
import { ChatViewComponent } from '../chat-view/chat-view';
import { SidebarComponent } from '../sidebar/sidebar';

const PROVIDER_KEY = 'mapb-provider';
const MODEL_KEY = 'mapb-model';
const AUTO_ROUTE_KEY = 'mapb-auto-route';

@Component({
  selector: 'app-chat-page',
  imports: [SidebarComponent, ChatViewComponent],
  templateUrl: './chat-page.html',
  styleUrl: './chat-page.scss'
})
export class ChatPageComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  readonly themeService = inject(ThemeService);

  readonly conversations = signal<ConversationDto[]>([]);
  readonly search = signal('');
  readonly selectedConversationId = signal<number | null>(null);
  readonly messages = signal<MessageDto[]>([]);
  readonly providers = signal<ProviderDto[]>([]);
  readonly sending = signal(false);
  readonly error = signal<string | null>(null);
  readonly currentProvider = signal(this.readStorage(PROVIDER_KEY, ''));
  readonly currentModel = signal(this.readStorage(MODEL_KEY, ''));
  readonly autoRoute = signal(this.readStorage(AUTO_ROUTE_KEY, 'true') !== 'false');
  readonly activeProvider = signal<string | null>(null);
  readonly activeModel = signal<string | null>(null);

  private subscription?: Subscription;
  private activeAssistantId: number | null = null;

  ngOnInit(): void {
    this.api.getSettings().subscribe({
      next: (settings) => this.applySettings(settings),
      error: () => {}
    });
    this.api.listProviders().subscribe({
      next: (providers) => this.providers.set(providers),
      error: () => {}
    });
    this.refreshConversations();
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.api.stopStream();
  }

  refreshConversations(): void {
    this.api.listConversations(this.search()).subscribe({
      next: (conversations) => this.conversations.set(conversations),
      error: () => {}
    });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.refreshConversations();
  }

  selectConversation(id: number): void {
    this.api.getConversation(id).subscribe({
      next: (detail) => {
        this.selectedConversationId.set(detail.conversation.id);
        this.messages.set(detail.messages);
        this.error.set(null);
      },
      error: () => this.error.set('Failed to load conversation')
    });
  }

  newChat(): void {
    this.subscription?.unsubscribe();
    this.api.stopStream();
    this.selectedConversationId.set(null);
    this.messages.set([]);
    this.error.set(null);
    this.sending.set(false);
    this.activeProvider.set(null);
    this.activeModel.set(null);
  }

  deleteConversation(id: number): void {
    this.api.deleteConversation(id).subscribe({
      next: () => {
        if (this.selectedConversationId() === id) {
          this.newChat();
        }
        this.refreshConversations();
      },
      error: () => this.error.set('Failed to delete conversation')
    });
  }

  onProviderChange(provider: string): void {
    this.currentProvider.set(provider);
    const models = this.modelsFor(provider);
    if (models.length > 0 && !models.some((model) => model.modelId === this.currentModel())) {
      this.currentModel.set(models[0].modelId);
    } else if (models.length === 0) {
      this.currentModel.set('');
    }
    this.persistSelections();
  }

  onModelChange(model: string): void {
    this.currentModel.set(model);
    this.persistSelections();
  }

  onAutoRouteChange(value: boolean): void {
    this.autoRoute.set(value);
    localStorage.setItem(AUTO_ROUTE_KEY, String(value));
    this.persistSettings();
  }

  onToggleTheme(): void {
    this.themeService.toggleTheme();
    this.persistSettings();
  }

  sendMessage(text: string): void {
    const content = text.trim();
    if (!content || this.sending()) {
      return;
    }
    this.subscription?.unsubscribe();
    this.error.set(null);
    this.activeProvider.set(null);
    this.activeModel.set(null);

    const conversationId = this.selectedConversationId();
    const userMessage: MessageDto = {
      id: -Date.now(),
      conversationId: conversationId ?? 0,
      role: 'user',
      content,
      createdAt: new Date().toISOString()
    };
    const assistantMessage: MessageDto = {
      id: -(Date.now() + 1),
      conversationId: conversationId ?? 0,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString()
    };
    this.activeAssistantId = assistantMessage.id;
    this.messages.update((messages) => [...messages, userMessage, assistantMessage]);
    this.sending.set(true);

    this.subscription = this.api
      .streamChat({
        conversationId,
        message: content,
        provider: this.autoRoute() ? undefined : this.currentProvider() || undefined,
        model: this.autoRoute() ? undefined : this.currentModel() || undefined,
        autoRoute: this.autoRoute()
      })
      .subscribe({
        next: (event) => this.handleStreamEvent(event),
        error: (err) => {
          this.error.set(err instanceof Error ? err.message : 'Streaming request failed');
          this.sending.set(false);
        },
        complete: () => this.sending.set(false)
      });
  }

  stopGeneration(): void {
    this.api.stopStream();
    this.sending.set(false);
  }

  regenerate(): void {
    const messages = this.messages();
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        this.sendMessage(messages[i].content);
        return;
      }
    }
  }

  private handleStreamEvent(event: {
    type: string;
    conversationId?: number;
    messageId?: number;
    providerName?: string;
    modelId?: string;
    content?: string;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    error?: string;
  }): void {
    switch (event.type) {
      case 'message_start':
        if (event.conversationId && event.conversationId !== this.selectedConversationId()) {
          this.selectedConversationId.set(event.conversationId);
          this.refreshConversations();
        }
        break;
      case 'provider_switch':
        this.activeProvider.set(event.providerName ?? null);
        this.activeModel.set(event.modelId ?? null);
        break;
      case 'content':
        this.appendAssistantContent(event.content ?? '');
        if (event.providerName) this.activeProvider.set(event.providerName);
        if (event.modelId) this.activeModel.set(event.modelId);
        break;
      case 'message_complete':
        this.completeAssistantMessage(event);
        break;
      case 'error':
        this.error.set(event.error ?? 'Provider error');
        this.sending.set(false);
        break;
    }
  }

  private appendAssistantContent(chunk: string): void {
    if (!chunk || this.activeAssistantId == null) {
      return;
    }
    const assistantId = this.activeAssistantId;
    this.messages.update((messages) =>
      messages.map((message) =>
        message.id === assistantId ? { ...message, content: message.content + chunk } : message
      )
    );
  }

  private completeAssistantMessage(event: {
    conversationId?: number;
    messageId?: number;
    providerName?: string;
    modelId?: string;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  }): void {
    const conversationId = event.conversationId ?? this.selectedConversationId();
    if (conversationId) {
      this.api.getConversation(conversationId).subscribe({
        next: (detail) => {
          this.selectedConversationId.set(detail.conversation.id);
          this.messages.set(detail.messages);
          this.refreshConversations();
        },
        error: () => this.refreshConversations()
      });
    }
    this.sending.set(false);
    this.activeAssistantId = null;
    if (event.providerName) this.activeProvider.set(event.providerName);
    if (event.modelId) this.activeModel.set(event.modelId);
  }

  private modelsFor(providerName: string) {
    return this.providers().find((provider) => provider.providerName === providerName)?.models.filter((model) => model.enabled) ?? [];
  }

  private persistSelections(): void {
    localStorage.setItem(PROVIDER_KEY, this.currentProvider());
    localStorage.setItem(MODEL_KEY, this.currentModel());
    this.persistSettings();
  }

  private persistSettings(): void {
    const settings: SettingsDto = {
      theme: this.themeService.theme(),
      autoRoute: this.autoRoute(),
      defaultProvider: this.currentProvider() || undefined,
      defaultModel: this.currentModel() || undefined
    };
    this.api.updateSettings(settings).subscribe({ error: () => {} });
  }

  private applySettings(settings: SettingsDto): void {
    this.autoRoute.set(settings.autoRoute);
    localStorage.setItem(AUTO_ROUTE_KEY, String(settings.autoRoute));
    if (settings.defaultProvider !== undefined) {
      this.currentProvider.set(settings.defaultProvider ?? '');
      localStorage.setItem(PROVIDER_KEY, settings.defaultProvider ?? '');
    }
    if (settings.defaultModel !== undefined) {
      this.currentModel.set(settings.defaultModel ?? '');
      localStorage.setItem(MODEL_KEY, settings.defaultModel ?? '');
    }
  }

  private readStorage(key: string, fallback: string): string {
    return localStorage.getItem(key) ?? fallback;
  }
}
