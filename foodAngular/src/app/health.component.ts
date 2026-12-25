import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';

@Component({
  selector: 'app-health',
  standalone: true,
  template: `
    <h1>Backend status</h1>
    <p>{{ status() }}</p>
  `,
})
export class HealthComponent implements OnInit {
  private readonly http = inject(HttpClient);
  readonly status = signal('Checking...');

  ngOnInit(): void {
    this.http.get<{ status: string }>('http://localhost:8080/api/health').subscribe({
      next: (response) => this.status.set(response.status),
      error: () => this.status.set('Could not connect to backend'),
    });
  }
}
