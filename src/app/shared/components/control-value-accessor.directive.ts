import { Directive, HostListener, Injector, OnDestroy, OnInit, inject } from '@angular/core';
import { ControlValueAccessor, FormControl, NgControl, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';

/** Control interno independiente: nunca vuelve a registrar el control del formulario padre. */
@Directive({ selector: '[appControlValueAccessor]' })
export class ControlValueAccessorDirective<T> implements ControlValueAccessor, OnInit, OnDestroy {
  readonly control = new FormControl<T | null>(null);
  isRequired = false;
  private readonly injector = inject(Injector);
  private propagateChange: (value: T | null) => void = () => undefined;
  private touched: () => void = () => undefined;
  private readonly subscription: Subscription = this.control.valueChanges.subscribe(value => this.propagateChange(value));

  ngOnInit(): void {
    const parent = this.injector.get(NgControl, null, { self: true })?.control;
    this.isRequired = parent?.hasValidator(Validators.required) ?? false;
    this.control.setValidators(parent?.validator ?? null);
    this.control.updateValueAndValidity({ emitEvent: false });
  }

  writeValue(value: T | null): void { this.control.setValue(value, { emitEvent: false }); }
  registerOnChange(fn: (value: T | null) => void): void { this.propagateChange = fn; }
  registerOnTouched(fn: () => void): void { this.touched = fn; }
  setDisabledState(disabled: boolean): void {
    if (disabled) this.control.disable({ emitEvent: false });
    else this.control.enable({ emitEvent: false });
  }
  @HostListener('focusout')
  onFocusOut(): void { this.control.markAsTouched(); this.touched(); }
  ngOnDestroy(): void { this.subscription.unsubscribe(); }
}
