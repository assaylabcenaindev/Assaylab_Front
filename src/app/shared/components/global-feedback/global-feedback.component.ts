import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, DestroyRef, Inject, NgZone, signal } from '@angular/core';
import { FeedbackKind, FeedbackMessage, FeedbackService } from '../../../core/services/feedback.service';

interface FeedbackNotice {
  id: number;
  kind: FeedbackKind;
  title: string;
  message: string;
}

@Component({
  selector: 'app-global-feedback',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './global-feedback.component.html',
  styleUrl: './global-feedback.component.css',
})
export class GlobalFeedbackComponent {
  private readonly notices = signal<FeedbackNotice[]>([]);
  private readonly seen = new WeakMap<Element, string>();
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  private nextId = 1;
  private observer?: MutationObserver;

  readonly visibleNotices = this.notices.asReadonly();

  private readonly selector = [
    '.feedback.error',
    '.feedback.success',
    '.message.error',
    '.message.success',
    '.mensaje.error',
    '.mensaje.exito',
    '.mensaje.aviso',
    '.notice.error',
    '.notice.success',
    '.login-error',
    'p[role="alert"]',
    'p.success[role="status"]',
    'p.notice[role="status"]',
    'div.error[role="alert"]',
  ].join(',');

  constructor(
    @Inject(DOCUMENT) private readonly document: Document,
    private readonly zone: NgZone,
    feedback: FeedbackService,
    destroyRef: DestroyRef,
  ) {
    const subscription = feedback.messages$.subscribe((message) => this.showMessage(message));
    this.zone.runOutsideAngular(() => {
      queueMicrotask(() => this.start());
    });
    destroyRef.onDestroy(() => {
      subscription.unsubscribe();
      this.destroy();
    });
  }

  close(id: number): void {
    const timer = this.timers.get(id);
    if (timer) clearTimeout(timer);
    this.timers.delete(id);
    this.notices.update((items) => items.filter((item) => item.id !== id));
  }

  trackById(_: number, notice: FeedbackNotice): number {
    return notice.id;
  }

  private start(): void {
    const body = this.document.body;
    if (!body || typeof MutationObserver === 'undefined') return;

    this.scan();
    this.observer = new MutationObserver(() => this.scan());
    this.observer.observe(body, { childList: true, subtree: true, characterData: true });
  }

  private scan(): void {
    for (const element of Array.from(this.document.querySelectorAll(this.selector))) {
      if (element.closest('app-global-feedback')) continue;
      const message = (element.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (!message || this.seen.get(element) === message) continue;
      this.seen.set(element, message);
      if (!element.querySelector('button, a')) element.classList.add('feedback-source-mirrored');
      this.zone.run(() => this.show(this.kindFor(element), message));
    }
  }

  private kindFor(element: Element): FeedbackKind {
    if (element.classList.contains('success') || element.classList.contains('exito')) return 'success';
    if (element.classList.contains('aviso')) return 'warning';
    if (element.getAttribute('role') === 'status') return 'success';
    return 'error';
  }

  private show(kind: FeedbackKind, message: string): void {
    this.showMessage({ kind, message });
  }

  private showMessage(message: FeedbackMessage): void {
    const { kind } = message;
    const text = message.message;
    const duplicate = this.notices().find((notice) => notice.kind === kind && notice.message === text);
    if (duplicate) return;

    const id = this.nextId++;
    const title = message.title ?? (kind === 'error' ? 'Revisa la información' : kind === 'success' ? 'Operación completada' : 'Aviso');
    this.notices.update((items) => [...items.slice(-2), { id, kind, title, message: text }]);

    if (kind !== 'error') {
      const timer = setTimeout(() => this.zone.run(() => this.close(id)), 6500);
      this.timers.set(id, timer);
    }
  }

  private destroy(): void {
    this.observer?.disconnect();
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
  }
}
