import { Injectable } from '@angular/core';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

@Injectable({ providedIn: 'root' })
export class ExportacionService {
  exportarExcel(nombreArchivo: string, filas: Array<Record<string, unknown>>) {
    const worksheet = XLSX.utils.json_to_sheet(filas);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Datos');
    XLSX.writeFile(workbook, `${nombreArchivo}.xlsx`);
  }

  exportarPdf(titulo: string, encabezados: string[], filas: string[][], nombreArchivo: string) {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'pt',
      format: 'a4',
    });

    doc.setFontSize(16);
    doc.text(titulo, 40, 34);
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`Generado: ${new Date().toLocaleString()}`, 40, 52);

    autoTable(doc, {
      startY: 68,
      head: [encabezados],
      body: filas,
      styles: {
        fontSize: 8,
        cellPadding: 6,
      },
      headStyles: {
        fillColor: [15, 23, 42],
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      margin: { left: 40, right: 40 },
    });

    doc.save(`${nombreArchivo}.pdf`);
  }
}
