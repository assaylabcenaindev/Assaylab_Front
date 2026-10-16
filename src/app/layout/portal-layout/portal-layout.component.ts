import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-portal-layout', standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, ToastModule],
  templateUrl: './portal-layout.component.html', styleUrl: './portal-layout.component.css',
})
export class PortalLayoutComponent {
  readonly auth = inject(AuthService);
  cerrarSesion(): void { this.auth.logout(); }
}
