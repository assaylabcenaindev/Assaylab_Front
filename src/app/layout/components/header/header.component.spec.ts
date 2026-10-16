import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: AuthService, useValue: { currentUser$: new BehaviorSubject({ nombre: 'Justin' }) } },
      ],
    });
  });

  it('no muestra contadores de notificaciones ficticios', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.notification-badge')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Justin');
  });
});
