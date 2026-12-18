import { HttpClient, HttpContext } from '@angular/common/http';
import { DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, timeout } from 'rxjs';
import { ERROR_SILENCIOSO } from '../interceptors/error.interceptor';

interface ConteosPorModulo {
  solicitudes: { borradores: number; seguimiento: number };
  procesos: { seguimiento: number; finalizadas: number };
  ot: { general: number; editables?: number; completadas?: number };
  informes: { pendientes: number; finales: number };
}

export function crearConteosBandejas<K extends keyof ConteosPorModulo>(modulo: K) {
  const http = inject(HttpClient);
  const destroyRef = inject(DestroyRef);
  const valores = signal<ConteosPorModulo[K] | null>(null);
  const fallido = signal(false);
  let consulta: Subscription | undefined;

  return {
    valores: valores.asReadonly(),
    fallido: fallido.asReadonly(),
    actualizar(): void {
      consulta?.unsubscribe();
      consulta = http.get<ConteosPorModulo[K]>(`/api/v1/${modulo}/conteos`, {
        context: new HttpContext().set(ERROR_SILENCIOSO, true),
      }).pipe(timeout(15000), takeUntilDestroyed(destroyRef)).subscribe({
        next: conteos => {
          valores.set(conteos);
          fallido.set(false);
        },
        error: () => fallido.set(true),
      });
    },
  };
}
