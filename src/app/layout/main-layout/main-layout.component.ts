import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { filter } from 'rxjs/operators';
import { UsuarioSesion } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';
import { HeaderComponent } from '../components/header/header.component';
import { SidebarComponent, SidebarMenuItem } from '../components/sidebar/sidebar.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent, CommonModule, ToastModule],
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.css'],
})
export class MainLayoutComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  sidebarVisible = true;
  currentUser: UsuarioSesion | null = null;
  userInfo = { name: 'Usuario', email: 'usuario@assaylab.local' };

  menuItems: (SidebarMenuItem & { permiso?: string; permisos?: string[] })[] = [
    { label: 'Dashboard', icon: 'pi-home', route: '/dashboard', active: false },
    { label: 'Solicitud', icon: 'pi-file-edit', route: '/solicitud', permisos: ['SOLICITUD_REGISTRAR', 'SOLICITUD_EDITAR'], active: false },
    { label: 'Cotización', icon: 'pi-dollar', route: '/cotizacion', permiso: 'COTIZACION_EMITIR', active: false },
    { label: 'Pago y orden', icon: 'pi-credit-card', route: '/pago-orden', permiso: 'PAGO_REGISTRAR', active: false },
    { label: 'Órdenes analista', icon: 'pi-briefcase', route: '/ordenes-analista', permiso: 'OT_BANDEJA', active: false },
    { label: 'Resultados', icon: 'pi-chart-line', route: '/registro-resultados', permiso: 'RESULTADO_REGISTRAR', active: false },
    { label: 'Autorizar informe', icon: 'pi-eye', route: '/autorizacion-informe', permiso: 'INFORME_FIRMAR', active: false },
    { label: 'Auditoría', icon: 'pi-list-check', route: '/auditoria', permiso: 'AUDITORIA_CONSULTAR', active: false },
    { label: 'Usuarios', icon: 'pi-users', route: '/administracion/usuarios', permiso: 'USUARIOS_GESTIONAR', active: false },
    { label: 'Catálogo y precios', icon: 'pi-book', route: '/administracion/catalogo', permisos: ['CATALOGO_GESTIONAR', 'PRECIOS_GESTIONAR'], active: false },
    { label: 'Plantillas de documentos', icon: 'pi-file-pdf', route: '/administracion/plantillas', permiso: 'PLANTILLAS_GESTIONAR', active: false },
  ];

  get filteredMenuItems(): SidebarMenuItem[] {
    return this.menuItems.filter((item) =>
      (!item.permiso || this.authService.tienePermiso(item.permiso))
      && (!item.permisos || item.permisos.some((permiso) => this.authService.tienePermiso(permiso))));
  }

  ngOnInit(): void {
    this.authService.currentUser$.subscribe((user) => {
      this.currentUser = user;
      this.updateUserInfo();
    });
    if (!this.authService.isAuthenticated()) this.authService.logout();
    else this.authService.cargarUsuario().subscribe({ error: () => this.authService.finalizarLogout() });

    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((event) => {
      this.updateActiveMenuItem((event as NavigationEnd).urlAfterRedirects);
    });
    this.updateActiveMenuItem(this.router.url);
  }

  private updateUserInfo(): void {
    const user = this.currentUser;
    this.userInfo = user
      ? { name: user.nombre || 'Usuario', email: user.email || 'sin-email@assaylab.local' }
      : { name: 'Usuario', email: 'usuario@assaylab.local' };
  }

  handleSidebarToggle(): void { this.sidebarVisible = !this.sidebarVisible; }
  onSidebarItemClick(item: SidebarMenuItem): void { this.router.navigate([item.route]); }

  private updateActiveMenuItem(currentUrl: string): void {
    this.menuItems.forEach((item) => (item.active = false));
    const activeItem = [...this.menuItems]
      .filter((item) => item.route)
      .sort((a, b) => (b.route?.length || 0) - (a.route?.length || 0))
      .find((item) => currentUrl === item.route || currentUrl.startsWith(`${item.route}/`));
    if (activeItem) activeItem.active = true;
  }

  onLogout(): void { this.authService.logout(); }
}
