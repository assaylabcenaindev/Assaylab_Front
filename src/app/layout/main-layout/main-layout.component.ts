import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { filter } from 'rxjs/operators';
import { User } from '../../core/models/auth.model';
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
  currentUser: User | null = null;
  userInfo = { name: 'Usuario', email: 'usuario@assaylab.local' };

  menuItems: SidebarMenuItem[] = [
    { label: 'Solicitud', icon: 'pi-file-edit', route: '/solicitud', active: false },
    { label: 'Cotización', icon: 'pi-dollar', route: '/cotizacion', active: false },
    { label: 'Versiones cotiz.', icon: 'pi-history', route: '/versiones-cotizacion', active: false },
    { label: 'Portal cliente', icon: 'pi-users', route: '/portal-cliente', active: false },
    { label: 'Confirmar pago', icon: 'pi-check-square', route: '/confirmacion-pago', active: false },
    { label: 'Pago y orden', icon: 'pi-credit-card', route: '/pago-orden', active: false },
    { label: 'Flujo técnico', icon: 'pi-sitemap', route: '/flujo-tecnico', active: false },
    { label: 'Órdenes analista', icon: 'pi-briefcase', route: '/ordenes-analista', active: false },
    { label: 'Resultados', icon: 'pi-chart-line', route: '/registro-resultados', active: false },
    { label: 'Correcciones', icon: 'pi-pencil', route: '/correcciones-tecnicas', active: false },
    { label: 'Autorizar informe', icon: 'pi-eye', route: '/autorizacion-informe', active: false },
    { label: 'Informe final', icon: 'pi-file-pdf', route: '/informe-final', active: false },
    { label: 'Entrega documental', icon: 'pi-send', route: '/entrega-documental', active: false },
    { label: 'Auditoría', icon: 'pi-list-check', route: '/auditoria', active: false },
    { label: 'Dashboard', icon: 'pi-home', route: '/dashboard', active: false },
  ];

  get filteredMenuItems(): SidebarMenuItem[] { return [...this.menuItems]; }

  ngOnInit(): void {
    this.authService.currentUser$.subscribe((user) => {
      this.currentUser = user;
      this.updateUserInfo();
    });
    if (!this.authService.isAuthenticated()) this.authService.logout();
    else this.authService.getUserInfo().subscribe({ error: () => undefined });

    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((event) => {
      this.updateActiveMenuItem((event as NavigationEnd).urlAfterRedirects);
    });
    this.updateActiveMenuItem(this.router.url);
  }

  private updateUserInfo(): void {
    const user = this.currentUser;
    this.userInfo = user
      ? { name: `${user.nombre || 'Usuario'} ${user.apellido || ''}`.trim(), email: user.correo || 'sin-email@assaylab.local' }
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
