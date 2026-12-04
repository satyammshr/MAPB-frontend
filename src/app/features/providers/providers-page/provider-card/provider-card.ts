import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/api.service';
import { ProviderDto, ProviderHealthInfo } from '../../../../core/models';

@Component({
  selector: 'app-provider-card',
  imports: [DatePipe, DecimalPipe, FormsModule],
  templateUrl: './provider-card.html',
  styleUrl: './provider-card.scss'
})
export class ProviderCardComponent {
  private readonly api = inject(ApiService);

  readonly provider = input.required<ProviderDto>();
  readonly refresh = output<void>();

  readonly apiKey = signal('');
  readonly baseUrl = signal('');
  readonly enabled = signal(true);
  readonly priority = signal(100);
  readonly busy = signal(false);
  readonly status = signal<string | null>(null);
  readonly health = signal<ProviderHealthInfo | null>(null);

  private lastProviderName: string | null = null;

  constructor() {
    effect(() => {
      const provider = this.provider();
      const providerChanged = this.lastProviderName !== provider.providerName;
      this.lastProviderName = provider.providerName;
      this.apiKey.set('');
      this.baseUrl.set(provider.baseUrl ?? '');
      this.enabled.set(provider.enabled);
      this.priority.set(provider.priority);
      if (providerChanged) {
        this.health.set(null);
        this.status.set(null);
      }
    });
  }

  save(): void {
    this.run(() =>
      this.api.saveProvider({
        providerName: this.provider().providerName,
        apiKey: this.apiKey() || undefined,
        baseUrl: this.baseUrl() || undefined,
        enabled: this.enabled(),
        priority: Number(this.priority()) || 100
      })
    );
  }

  validate(): void {
    this.run(() => this.api.validateProvider(this.provider().providerName), (result) => {
      this.status.set(result.valid ? 'Credentials valid' : 'Credentials invalid');
    });
  }

  checkHealth(): void {
    this.run(
      () => this.api.checkProviderHealth(this.provider().providerName),
      (result) => {
        this.health.set(result);
        this.status.set(`${result.status} (${result.latencyMs} ms)`);
      }
    );
  }

  discoverModels(): void {
    this.run(
      () => this.api.discoverModels(this.provider().providerName),
      (models) => this.status.set(`Discovered ${models.length} model(s)`)
    );
  }

  private run<T>(request: () => Observable<T>, onSuccess?: (value: T) => void): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.status.set(null);
    request().subscribe({
      next: (value) => {
        this.busy.set(false);
        onSuccess?.(value);
        this.refresh.emit();
      },
      error: (err) => {
        this.busy.set(false);
        this.status.set(err instanceof Error ? err.message : 'Action failed');
      }
    });
  }
}
