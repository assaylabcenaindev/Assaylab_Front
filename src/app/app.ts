import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { GlobalFeedbackComponent } from './shared/components/global-feedback/global-feedback.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, GlobalFeedbackComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('AssayLab');
}
