import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputComponent } from './input.component';

@Component({ standalone: true, imports: [ReactiveFormsModule, InputComponent],
  template: '<form [formGroup]="form"><app-input formControlName="nombre" label="Nombre" /></form>' })
class Host {
  form = new FormGroup({ nombre: new FormControl('Inicial', Validators.required) });
}
describe('Contrato del control compartido', () => {
  beforeEach(() => TestBed.configureTestingModule({
    imports: [Host], providers: [provideZonelessChangeDetection()]
  }));
  it('propaga valor, escritura externa, touched y disabled sin duplicar cambios', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const field = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    const control = fixture.componentInstance.form.controls.nombre;
    expect(field.value).toBe('Inicial');
    let changes = 0;
    control.valueChanges.subscribe(() => changes++);
    field.value = 'Editado';
    field.dispatchEvent(new Event('input'));
    expect(control.value).toBe('Editado');
    expect(changes).toBe(1);
    field.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(control.touched).toBeTrue();
    control.setValue('Servidor');
    fixture.detectChanges();
    expect(field.value).toBe('Servidor');
    control.disable();
    fixture.detectChanges();
    expect(field.disabled).toBeTrue();
    control.enable();
    fixture.detectChanges();
    expect(field.disabled).toBeFalse();
    control.setValue('');
    expect(control.hasError('required')).toBeTrue();
    fixture.destroy();
  });
});
