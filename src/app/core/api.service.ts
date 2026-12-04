import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  ChatEvent,
  ChatRequest,
  ConversationDetailDto,
  ConversationDto,
  DashboardDto,
  ProviderDto,
  ProviderHealthInfo,
  ProviderModel,
  ProviderSaveRequest,
  SettingsDto
} from './models';

interface ConversationCreateRequestBody {
  title?: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = '/api';

  constructor(private readonly http: HttpClient) {}

  listConversations(search?: string): Observable<ConversationDto[]> {
    let params = new HttpParams();
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<ConversationDto[]>(`${this.baseUrl}/conversations`, { params });
  }

  createConversation(title?: string): Observable<ConversationDto> {
    const body: ConversationCreateRequestBody = title ? { title } : {};
    return this.http.post<ConversationDto>(`${this.baseUrl}/conversations`, body);
  }

  getConversation(id: number): Observable<ConversationDetailDto> {
    return this.http.get<ConversationDetailDto>(`${this.baseUrl}/conversations/${id}`);
  }

  deleteConversation(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/conversations/${id}`);
  }

  listProviders(): Observable<ProviderDto[]> {
    return this.http.get<ProviderDto[]>(`${this.baseUrl}/providers`);
  }

  saveProvider(request: ProviderSaveRequest): Observable<ProviderDto> {
    return this.http.post<ProviderDto>(`${this.baseUrl}/providers`, request);
  }

  discoverModels(providerName: string): Observable<ProviderModel[]> {
    return this.http.post<ProviderModel[]>(`${this.baseUrl}/providers/${providerName}/models`, {});
  }

  validateProvider(providerName: string): Observable<{ valid: boolean }> {
    return this.http.post<{ valid: boolean }>(`${this.baseUrl}/providers/${providerName}/validate`, {});
  }

  checkProviderHealth(providerName: string): Observable<ProviderHealthInfo> {
    return this.http.post<ProviderHealthInfo>(`${this.baseUrl}/providers/${providerName}/health`, {});
  }

  dashboard(): Observable<DashboardDto> {
    return this.http.get<DashboardDto>(`${this.baseUrl}/dashboard`);
  }

  getSettings(): Observable<SettingsDto> {
    return this.http.get<SettingsDto>(`${this.baseUrl}/settings`);
  }

  updateSettings(settings: SettingsDto): Observable<SettingsDto> {
    return this.http.put<SettingsDto>(`${this.baseUrl}/settings`, settings);
  }

  streamChat(request: ChatRequest): Observable<ChatEvent> {
    return new Observable<ChatEvent>((observer) => {
      const controller = new AbortController();
      this.activeController = controller;

      fetch(`${this.baseUrl}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify(request),
        signal: controller.signal
      })
        .then(async (response) => {
          if (!response.ok || !response.body) {
            const text = await response.text().catch(() => '');
            throw new Error(text || `Request failed with status ${response.status}`);
          }
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let boundary = buffer.indexOf('\n\n');
            while (boundary >= 0) {
              const rawEvent = buffer.slice(0, boundary);
              buffer = buffer.slice(boundary + 2);
              const event = this.parseSseEvent(rawEvent);
              if (event) {
                observer.next(event);
              }
              boundary = buffer.indexOf('\n\n');
            }
          }
          const trailing = this.parseSseEvent(buffer);
          if (trailing) {
            observer.next(trailing);
          }
          observer.complete();
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') {
            observer.complete();
          } else {
            observer.error(error instanceof Error ? error : new Error(String(error)));
          }
        })
        .finally(() => {
          if (this.activeController === controller) {
            this.activeController = null;
          }
        });

      return () => controller.abort();
    });
  }

  private activeController: AbortController | null = null;

  stopStream(): void {
    this.activeController?.abort();
    this.activeController = null;
  }

  private parseSseEvent(raw: string): ChatEvent | null {
    if (!raw || !raw.trim()) {
      return null;
    }
    let eventName = '';
    const dataLines: string[] = [];
    for (const line of raw.split('\n')) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
    if (dataLines.length === 0) {
      return null;
    }
    const data = dataLines.join('\n');
    try {
      const parsed = JSON.parse(data) as ChatEvent;
      return { ...parsed, type: parsed.type ?? eventName };
    } catch {
      return { type: eventName || 'message', content: data } as ChatEvent;
    }
  }
}
