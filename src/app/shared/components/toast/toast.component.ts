import { Component } from '@angular/core';
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [ToastModule],
  template: `<p-toast
    appendTo="body"
    position="center"
  ></p-toast> `,
})
export class ToastComponent {}
