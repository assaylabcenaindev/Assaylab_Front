import { routes } from './app.routes';

describe('Rutas del producto', () => {
  it('envía pago y correcciones a sus pantallas operativas', () => {
    expect(routes.find((item) => item.path === 'pago-orden')?.redirectTo).toBe('/cotizacion/seguimiento');
    expect(routes.find((item) => item.path === 'confirmacion-pago')?.redirectTo).toBe('/cotizacion/seguimiento');
    expect(routes.find((item) => item.path === 'procesos')?.redirectTo).toBe('/cotizacion/seguimiento');
    expect(routes.find((item) => item.path === 'correcciones-tecnicas')?.redirectTo).toBe('/ordenes-analista');
  });

  it('publica el portal con un layout separado y detalle profundo', async () => {
    const portal = routes.find((item) => item.path === 'portal');
    expect(portal).toBeDefined();
    expect(portal!.children?.some((item) => item.path === 'procesos/:numeroOrden')).toBeTrue();
    const layout = await portal!.loadComponent!();
    expect((layout as { name: string }).name).toContain('PortalLayoutComponent');
  });

  it('mantiene la ruta histórica únicamente como redirección', () => {
    const ruta = routes.find((item) => item.path === 'portal-cliente');
    expect(ruta?.redirectTo).toBe('/portal/procesos');
    expect(ruta?.loadComponent).toBeUndefined();
  });

  it('publica la bandeja real del analista y redirige el flujo técnico anterior', async () => {
    const ruta = routes.find((item) => item.path === 'ordenes-analista');
    expect(ruta).toBeDefined();
    const componente = await ruta!.children![0].loadComponent!();
    expect((componente as { name: string }).name).toContain('BandejasComponent');
    expect(routes.find((item) => item.path === 'flujo-tecnico')?.redirectTo).toBe('/ordenes-analista');
  });

  it('publica la administración real de fórmulas con el permiso técnico', async () => {
    const ruta = routes.find((item) => item.path === 'administracion/formulas');
    expect(ruta?.data?.['permiso']).toBe('FORMULAS_GESTIONAR');
    const componente = await ruta!.children![0].loadComponent!();
    expect((componente as { name: string }).name).toContain('FormulasComponent');
  });

  it('publica la bandeja real de informes con permiso de revisión', async () => {
    const ruta = routes.find((item) => item.path === 'informes');
    expect(ruta?.data?.['permiso']).toBe('INFORME_REVISAR');
    const componente = await ruta!.children![0].loadComponent!();
    expect((componente as { name: string }).name).toContain('InformesComponent');
  });
});
