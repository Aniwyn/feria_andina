import type { ReporteVentas } from '../models/reportes.types.js';
import type { ReportesRepository } from '../repositories/reportes.repository.js';

export class ReportesService {
  private readonly repository: ReportesRepository;

  constructor(repository: ReportesRepository) {
    this.repository = repository;
  }

  async obtenerReporteVentas(cooperativaId: string, mes?: string): Promise<ReporteVentas> {
    const [porProducto, porMes] = await Promise.all([
      this.repository.ventasPorProducto(cooperativaId, mes),
      this.repository.ventasPorMes(cooperativaId, mes),
    ]);

    const totalVendido =
      Math.round((porMes.reduce((acc, row) => acc + row.total, 0) + Number.EPSILON) * 100) / 100;
    const cantidadPedidos = porMes.reduce((acc, row) => acc + row.cantidadPedidos, 0);
    const unidadesVendidas = porMes.reduce((acc, row) => acc + row.unidades, 0);

    return {
      cooperativaId,
      mesFiltro: mes ?? null,
      resumen: {
        totalVendido,
        cantidadPedidos,
        unidadesVendidas,
      },
      porProducto,
      porMes,
    };
  }
}
