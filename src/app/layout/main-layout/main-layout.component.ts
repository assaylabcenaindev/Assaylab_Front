import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UsuarioSesion } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';
import { HeaderComponent } from '../components/header/header.component';
import { SidebarComponent, SidebarMenuItem } from '../components/sidebar/sidebar.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent, CommonModule],
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MainLayoutComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  sidebarVisible = true;
  currentUser: UsuarioSesion | null = null;
  userInfo = { name: 'Usuario', email: '' };

  private readonly menuItems: (SidebarMenuItem & { permiso?: string; permisos?: string[] })[] = [
    { label: 'Dashboard', icon: 'pi-home', route: '/dashboard', active: false },
    { label: 'Solicitud', icon: 'pi-file-edit', route: '/solicitud', permisos: ['SOLICITUD_REGISTRAR', 'SOLICITUD_EDITAR'], active: false },
    { label: 'Cotización', icon: 'pi-dollar', route: '/cotizacion', permisos: ['COTIZACION_EMITIR', 'PROCESOS_CONSULTAR'], active: false },
    { label: 'Órdenes de trabajo', icon: 'pi-briefcase', route: '/ordenes-analista', permiso: 'OT_BANDEJA', active: false },
    { label: 'Informes de resultados', icon: 'pi-file-pdf', route: '/informes', permiso: 'INFORME_REVISAR', active: false },
    { label: 'Auditoría', icon: 'pi-history', route: '/auditoria', permiso: 'AUDITORIA_CONSULTAR', active: false },
    { label: 'Usuarios', icon: 'pi-users', route: '/administracion/usuarios',
      permisos: ['USUARIOS_GESTIONAR', 'USUARIOS_OPERATIVOS_GESTIONAR'], active: false },
    { label: 'Catálogo y precios', icon: 'pi-book', route: '/administracion/catalogo', permisos: ['CATALOGO_GESTIONAR', 'PRECIOS_GESTIONAR'], active: false },
    { label: 'Fórmulas', icon: 'pi-calculator', route: '/administracion/formulas', permiso: 'FORMULAS_GESTIONAR', active: false },
  ];
  filteredMenuItems: SidebarMenuItem[] = this.construirMenu(this.router.url);

  ngOnInit(): void {
    this.authService.currentUser$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((user) => {
      this.currentUser = user;
      this.updateUserInfo();
      this.filteredMenuItems = this.construirMenu(this.router.url);
    });
    if (!this.authService.isAuthenticated()) this.authService.logout();

    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((event) => {
      this.updateActiveMenuItem((event as NavigationEnd).urlAfterRedirects);
    });
    this.updateActiveMenuItem(this.router.url);
  }

  private updateUserInfo(): void {
    const user = this.currentUser;
    this.userInfo = user
      ? { name: user.nombre || 'Usuario', email: user.email || '' }
      : { name: 'Usuario', email: '' };
  }

  handleSidebarToggle(): void { this.sidebarVisible = !this.sidebarVisible; }
  onSidebarItemClick(item: SidebarMenuItem): void { this.router.navigate([item.route]); }

  private updateActiveMenuItem(currentUrl: string): void {
    this.filteredMenuItems = this.construirMenu(currentUrl);
  }

  private construirMenu(currentUrl: string): SidebarMenuItem[] {
    const unicaFuncion = this.currentUser?.roles.length === 1;
    const rutaPrincipal = unicaFuncion && this.currentUser?.roles.includes('AUDITOR') ? '/auditoria'
      : unicaFuncion && this.currentUser?.roles.includes('ANALISTA') ? '/ordenes-analista' : null;
    const visibles = this.menuItems.filter((item) =>
      (!rutaPrincipal || item.route === rutaPrincipal)
      && (!item.permiso || this.authService.tienePermiso(item.permiso))
      && (!item.permisos || item.permisos.some((permiso) => this.authService.tienePermiso(permiso))));
    const rutaActiva = [...visibles]
      .filter((item) => item.route)
      .sort((a, b) => (b.route?.length || 0) - (a.route?.length || 0))
      .find((item) => currentUrl === item.route || currentUrl.startsWith(`${item.route}/`))?.route;
    return visibles.map((item) => ({ ...item, active: item.route === rutaActiva }));
  }

  onLogout(): void { this.authService.logout(); }
}
