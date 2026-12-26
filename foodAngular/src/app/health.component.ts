import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { API_BASE_URL } from './api.config';

interface HealthResponse {
  status: string;
  database?: string;
}

@Component({
  selector: 'app-health',
  standalone: true,
  template: `
    <main class="page">
      <h1>Backend status</h1>
      <p>API: {{ status() }}</p>
      @if (databaseStatus()) {
        <p>Database: {{ databaseStatus() }}</p>
      }
    </main>
  `,
})
export class HealthComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  readonly status = signal('Checking...');
  readonly databaseStatus = signal('');

  ngOnInit(): void {
    this.http.get<HealthResponse>(`${this.apiBaseUrl}/health`).subscribe({
      next: (response) => {
        this.status.set(response.status);
        this.databaseStatus.set(response.database ?? '');
      },
      error: () => {
        this.status.set('Could not connect to backend');
        this.databaseStatus.set('DOWN');
      },
    });
  }
}
