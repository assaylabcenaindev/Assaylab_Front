import { routes } from './app.routes';

describe('Rutas del producto', () => {
  it('no expone la maqueta estática como módulo funcional', async () => {
    const ruta = routes.find((item) => item.path === 'pago-orden');
    expect(ruta).toBeDefined();
    const componente = await ruta!.children![0].loadComponent!();
    expect((componente as { name: string }).name).toContain('ModuloNoDisponibleComponent');
  });
});
