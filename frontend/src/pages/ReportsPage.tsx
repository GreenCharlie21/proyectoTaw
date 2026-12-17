import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileText, BarChart3, History, Eye, Download, X, ExternalLink } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import type { Product, Sale, User } from '../types';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface ReportsPageProps {
  user: User;
  products: Product[];
  sales: Sale[];
}

export default function ReportsPage({ user, products, sales }: ReportsPageProps) {
  const activeProducts = products.filter((p) => p.deletedAt === null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (pdfPreviewUrl) {
        URL.revokeObjectURL(pdfPreviewUrl);
      }
    };
  }, [pdfPreviewUrl]);

  useEffect(() => {
    if (!pdfPreviewUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        URL.revokeObjectURL(pdfPreviewUrl);
        setPdfPreviewUrl(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pdfPreviewUrl]);

  const buildPDFDoc = () => {
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.text('Librería Lider - Reporte Oficial', 14, 18);
    doc.setFontSize(11);
    doc.text('Reporte de Ventas e Inventario', 14, 25);
    doc.setFontSize(9);
    doc.text(
      `Emitido por: ${user.nombre} (${user.email}) | Fecha: ${new Date().toLocaleString()}`,
      14,
      31
    );

    autoTable(doc, {
      startY: 38,
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      head: [['Ticket', 'Material', 'Cant.', 'P. Unit.', 'Total', 'Pago', 'Vendedor', 'Fecha']],
      body: sales.map((s) => [
        s.ticketId,
        s.productoNombre,
        Number(s.cantidad),
        `${Number(s.precioUnitario).toFixed(2)} Bs`,
        `${Number(s.total).toFixed(2)} Bs`,
        s.metodoPago,
        s.vendedor,
        s.fecha,
      ]),
      columnStyles: {
        0: { cellWidth: 18 },
        2: { cellWidth: 12, halign: 'center' },
        3: { cellWidth: 21, halign: 'right' },
        4: { cellWidth: 22, halign: 'right' },
        5: { cellWidth: 16 },
      },
      headStyles: { fillColor: [37, 99, 235] },
    });

    const totalRecaudado = sales.reduce((acc, s) => acc + Number(s.total), 0);
    const totalEfectivo = sales
      .filter((s) => s.metodoPago === 'Efectivo')
      .reduce((acc, s) => acc + Number(s.total), 0);
    const totalQR = sales
      .filter((s) => s.metodoPago === 'QR')
      .reduce((acc, s) => acc + Number(s.total), 0);

    const finalY =
      (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY || 50;

    doc.setFontSize(10);
    doc.text(
      `Total Recaudado: ${totalRecaudado.toFixed(2)} Bs  |  Efectivo: ${totalEfectivo.toFixed(2)} Bs  |  QR: ${totalQR.toFixed(2)} Bs`,
      14,
      finalY + 10
    );

    autoTable(doc, {
      startY: finalY + 16,
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      head: [['Código', 'Material', 'Categoría', 'Precio Unitario', 'Stock Actual']],
      body: activeProducts.map((p) => [
        p.codigo,
        p.nombre,
        p.categoria,
        `${Number(p.precio).toFixed(2)} Bs`,
        `${p.stock} uds.`,
      ]),
      headStyles: { fillColor: [15, 23, 42] },
    });

    return doc;
  };

  const handlePreviewPDF = () => {
    const doc = buildPDFDoc();
    const blob = doc.output('blob');
    if (pdfPreviewUrl) {
      URL.revokeObjectURL(pdfPreviewUrl);
    }
    const url = URL.createObjectURL(blob);
    setPdfPreviewUrl(url);
  };

  const handleClosePreview = () => {
    if (pdfPreviewUrl) {
      URL.revokeObjectURL(pdfPreviewUrl);
    }
    setPdfPreviewUrl(null);
  };

  const handleDownloadPDF = () => {
    const doc = buildPDFDoc();
    doc.save('Reporte_Libreria_Lider.pdf');
  };

  const chartLabels = activeProducts.map((p) => p.nombre);
  const salesByProduct = activeProducts.map((p) =>
    sales.filter((s) => s.productoId === p.id).reduce((sum, s) => sum + Number(s.total), 0)
  );
  const stockByProduct = activeProducts.map((p) => p.stock);

  const chartData = {
    labels: chartLabels,
    datasets: [
      {
        label: 'Ingresos por Ventas (Bs)',
        data: salesByProduct,
        backgroundColor: '#2563EB',
        borderRadius: 6,
      },
      {
        label: 'Stock Disponible (Unidades)',
        data: stockByProduct,
        backgroundColor: '#0F172A',
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: '#334155', font: { size: 11 } } },
      title: { display: false },
    },
    scales: {
      x: { ticks: { color: '#64748b', font: { size: 10 } }, grid: { display: false } },
      y: { ticks: { color: '#64748b', font: { size: 10 } }, grid: { color: '#e2e8f0' } },
    },
  };

  const totalIngresos = sales.reduce((acc, s) => acc + Number(s.total), 0);
  const totalUnidadesVendidas = sales.reduce((acc, s) => acc + Number(s.cantidad), 0);

  return (
    <div className="space-y-4">
      {/* Cabecera Compacta + Métricas + Botón Vista Previa PDF */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-[#0F172A]">Reportes</h2>
          <p className="text-xs text-slate-500">
            Consulta el gráfico estadístico, revisa el historial general de ventas y previsualiza o descarga el reporte en PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
            <p className="text-[10px] text-slate-400 uppercase font-bold">Ingresos Totales</p>
            <p className="text-base font-black text-[#2563EB]">{totalIngresos.toFixed(2)} Bs</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
            <p className="text-[10px] text-slate-400 uppercase font-bold">Unidades Vendidas</p>
            <p className="text-base font-black text-[#0F172A]">{totalUnidadesVendidas} uds.</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
            <p className="text-[10px] text-slate-400 uppercase font-bold">Catálogo Activo</p>
            <p className="text-base font-black text-[#0F172A]">{activeProducts.length} materiales</p>
          </div>

          <button
            type="button"
            onClick={handlePreviewPDF}
            className="inline-flex items-center justify-center gap-2 bg-[#0F172A] hover:bg-[#2563EB] text-white px-4 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider transition shadow-md"
          >
            <Eye className="w-4 h-4" />
            Vista Previa PDF
          </button>
        </div>
      </div>

      {/* Gráfico Estadístico + Historial de Ventas */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-2 mb-3">
            <BarChart3 className="w-4 h-4 text-[#2563EB]" />
            Gráfico Estadístico
          </h3>
          <div className="h-[310px] w-full">
            <Bar data={chartData} options={chartOptions} />
          </div>
        </div>

        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 flex flex-col shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-2">
              <History className="w-4 h-4 text-[#2563EB]" />
              Historial de Ventas
            </h3>
            <span className="text-xs text-slate-500">
              Total registros: <strong className="text-[#0F172A]">{sales.length}</strong>
            </span>
          </div>

          <div className="overflow-x-auto h-[310px] overflow-y-auto pr-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-slate-200 text-slate-400 text-[11px]">
                  <th className="p-2">Ticket</th>
                  <th className="p-2">Material</th>
                  <th className="p-2">Cant.</th>
                  <th className="p-2">P. Unitario</th>
                  <th className="p-2">Total</th>
                  <th className="p-2">Pago</th>
                  <th className="p-2">Vendedor</th>
                  <th className="p-2">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-2 font-mono font-bold text-[#2563EB]">{s.ticketId}</td>
                    <td className="p-2 font-semibold text-[#0F172A]">{s.productoNombre}</td>
                    <td className="p-2 text-slate-600">{s.cantidad} uds.</td>
                    <td className="p-2 text-slate-600">{Number(s.precioUnitario).toFixed(2)} Bs</td>
                    <td className="p-2 font-bold text-[#0F172A]">{Number(s.total).toFixed(2)} Bs</td>
                    <td className="p-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.metodoPago === 'QR'
                            ? 'bg-[#EFF6FF] text-[#2563EB]'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {s.metodoPago}
                      </span>
                    </td>
                    <td className="p-2 text-slate-500">{s.vendedor}</td>
                    <td className="p-2 text-slate-400">{s.fecha}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal de Vista Previa renderizado sobre document.body */}
      {pdfPreviewUrl &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
            onClick={handleClosePreview}
          >
            <div
              className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabecera del Modal */}
              <div className="shrink-0 px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#2563EB]" />
                  <h3 className="text-sm font-extrabold text-[#0F172A]">
                    Vista Previa — Reporte_Libreria_Lider.pdf
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={pdfPreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Abrir
                  </a>

                  <button
                    type="button"
                    onClick={handleDownloadPDF}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold uppercase tracking-wider transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar PDF
                  </button>

                  <button
                    type="button"
                    onClick={handleClosePreview}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition"
                    title="Cerrar vista previa"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Visor PDF embebido sin barra de miniaturas */}
              <div className="flex-1 min-h-0 bg-slate-100">
                <iframe
                  src={`${pdfPreviewUrl}#navpanes=0&view=FitH`}
                  title="Vista previa del reporte PDF"
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}