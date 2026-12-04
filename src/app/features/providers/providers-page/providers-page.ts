import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { ProviderDto, RoutingHistoryDto } from '../../../core/models';
import { ProviderCardComponent } from './provider-card/provider-card';

@Component({
  selector: 'app-providers-page',
  imports: [DatePipe, DecimalPipe, RouterLink, ProviderCardComponent],
  templateUrl: './providers-page.html',
  styleUrl: './providers-page.scss'
})
export class ProvidersPageComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly providers = signal<ProviderDto[]>([]);
  readonly routingHistory = signal<RoutingHistoryDto[]>([]);
  readonly totalTokens = signal(0);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.dashboard().subscribe({
      next: (dashboard) => {
        this.providers.set(dashboard.providers);
        this.routingHistory.set(dashboard.routingHistory);
        this.totalTokens.set(dashboard.totalTokens);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load provider dashboard');
        this.loading.set(false);
      }
    });
  }
}
