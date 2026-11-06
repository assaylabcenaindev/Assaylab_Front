import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export type FeedbackKind = 'error' | 'success' | 'warning';

export interface FeedbackMessage {
  kind: FeedbackKind;
  title?: string;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class FeedbackService {
  private readonly messagesSubject = new Subject<FeedbackMessage>();
  readonly messages$ = this.messagesSubject.asObservable();

  show(message: FeedbackMessage): void {
    this.messagesSubject.next(message);
  }

  error(message: string, title = 'Revisa la información'): void {
    this.show({ kind: 'error', title, message });
  }

  warning(message: string, title = 'Aviso'): void {
    this.show({ kind: 'warning', title, message });
  }

  success(message: string, title = 'Operación completada'): void {
    this.show({ kind: 'success', title, message });
  }
}
