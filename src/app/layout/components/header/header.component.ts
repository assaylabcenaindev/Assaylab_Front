import { Component, Input, Output, EventEmitter, OnInit, inject, OnDestroy, ChangeDetectorRef, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { Subscription } from 'rxjs';
import { BandejaNotificaciones, NotificacionResumen } from '../../../core/models/notificacion.model';
import { NotificacionesService } from '../../../core/services/notificaciones.service';
import { FechaAppPipe } from '../../../shared/fecha-app.pipe';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, FechaAppPipe],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit, OnDestroy {
  @Input() title: string = 'Laboratorio AssayLab';
  @Input() showMenuButton: boolean = true;
  @Input() menuAbierto = false;
  @Output() menuClick = new EventEmitter<void>();

  private authService = inject(AuthService);
  private notificacionesService = inject(NotificacionesService);
  private cdr = inject(ChangeDetectorRef);
  private elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private subscription: Subscription = new Subscription();
  private notificacionesSubscription?: Subscription;
  currentUser: any = null;
  bandeja: BandejaNotificaciones | null = null;
  cargandoNotificaciones = false;
  errorNotificaciones = false;
  notificacionesAbiertas = false;

  ngOnInit() {
    this.subscription.add(
      this.authService.currentUser$.subscribe(user => {
        this.currentUser = user;
        this.configurarNotificaciones(user?.permisos?.includes('NOTIFICACIONES_VER') ?? false);
        this.cdr.detectChanges();
      })
    );
  }

  ngOnDestroy() {
    this.notificacionesSubscription?.unsubscribe();
    this.subscription.unsubscribe();
  }

  alternarNotificaciones(): void {
    this.notificacionesAbiertas = !this.notificacionesAbiertas;
  }

  @HostListener('document:keydown.escape')
  cerrarNotificaciones(): void { this.notificacionesAbiertas = false; }

  @HostListener('document:click', ['$event'])
  cerrarNotificacionesFuera(evento: MouseEvent): void {
    if (this.notificacionesAbiertas && !this.elemento.nativeElement.querySelector('.notifications')?.contains(evento.target as Node)) {
      this.notificacionesAbiertas = false;
      this.cdr.markForCheck();
    }
  }

  marcarLeida(notificacion: NotificacionResumen): void {
    if (notificacion.leidaEn) return;
    this.notificacionesService.marcarLeida(notificacion.id).subscribe({
      next: () => {
        if (!this.bandeja) return;
        const ahora = new Date().toISOString();
        this.bandeja = {
          items: this.bandeja.items.map((item) => item.id === notificacion.id ? { ...item, leidaEn: ahora } : item),
          totalNoLeidas: Math.max(0, this.bandeja.totalNoLeidas - 1),
        };
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorNotificaciones = true;
        this.cdr.detectChanges();
      },
    });
  }

  private configurarNotificaciones(habilitadas: boolean): void {
    this.notificacionesSubscription?.unsubscribe();
    this.notificacionesSubscription = undefined;
    this.notificacionesAbiertas = false;
    if (!habilitadas) {
      this.bandeja = null;
      return;
    }

    this.cargandoNotificaciones = true;
    this.notificacionesSubscription = this.notificacionesService.observar().subscribe((estado) => {
      this.cargandoNotificaciones = false;
      this.errorNotificaciones = estado.error;
      if (estado.bandeja) this.bandeja = estado.bandeja;
      this.cdr.detectChanges();
    });
  }

  getUserDisplayName(): string {
    if (this.currentUser?.nombre) {
      const apellido = this.currentUser.apellido || '';
      return `${this.currentUser.nombre} ${apellido}`.trim();
    }
    return 'Usuario';
  }

  onMenuClick() {
    this.menuClick.emit();
  }
}
