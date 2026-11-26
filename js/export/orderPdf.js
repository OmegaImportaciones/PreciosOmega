/* =========================================================
   ORDER PDF — nota de pedido mayorista (tamaño carta)
   Mismo estilo que la lista de precios (js/export/pdf.js).
   Se comparte con el menú del celular (WhatsApp u otra app)
   o se descarga si el navegador no permite compartir archivos.
========================================================= */

(function () {

    const RED = [227, 36, 43];

    const INK = [24, 25, 28];

    const SOFT = [110, 114, 120];

    const LINE = [222, 224, 228];

    const BAND = [246, 246, 247];

    const MARGIN = 14;


    function money(value) {

        const n = Number(value) || 0;

        const cents = Math.round(n * 100) % 100 !== 0;

        return 'Bs ' + n.toLocaleString('es-BO', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: 2 });

    }


    function today() {

        const d = new Date();

        const pad = n => String(n).padStart(2, '0');

        return {
            text: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
            file: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
        };

    }


    function header(doc, info, logo) {

        const width = doc.internal.pageSize.getWidth();

        doc.addImage(logo, 'PNG', MARGIN, 14, 18, 18);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...SOFT);
        doc.text(info.store.toUpperCase(), MARGIN + 23, 19, { charSpace: 0.6 });

        doc.setFontSize(19);
        doc.setTextColor(...INK);
        doc.text('Nota de pedido mayorista', MARGIN + 23, 28);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(...SOFT);
        doc.text('Pedido', width - MARGIN, 19, { align: 'right' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(...RED);
        doc.text(info.code, width - MARGIN, 26, { align: 'right' });

        // Datos del pedido
        const boxH = 24;

        doc.setFillColor(...BAND);
        doc.setDrawColor(...LINE);
        doc.roundedRect(MARGIN, 38, width - MARGIN * 2, boxH, 2, 2, 'FD');

        const col2 = MARGIN + (width - MARGIN * 2) / 2 + 3;

        const field = (label, value, x, y) => {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(...SOFT);
            doc.text(label, x, y);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10.5);
            doc.setTextColor(...INK);
            doc.text(doc.splitTextToSize(value, (width - MARGIN * 2) / 2 - 10)[0], x, y + 5);
        };

        field('Cliente', info.buyer || 'Sin nombre', MARGIN + 5, 45);
        field('Fecha', info.date, col2, 45);
        field('Productos', `${info.products} productos · ${info.units} unidades`, MARGIN + 5, 56);
        field('Precios', `Lista mayorista al ${info.updated}`, col2, 56);

        return 38 + boxH + 8;

    }


    function footer(doc, info, totalTag) {

        const width = doc.internal.pageSize.getWidth();

        const height = doc.internal.pageSize.getHeight();

        doc.setDrawColor(...LINE);
        doc.line(MARGIN, height - 12, width - MARGIN, height - 12);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...SOFT);
        doc.text(`${info.store} · Pedido ${info.code} · WhatsApp ${info.whatsapp} · Sujeto a confirmación de disponibilidad`, MARGIN, height - 7);
        doc.text(`Página ${doc.internal.getNumberOfPages()} de ${totalTag}`, width - MARGIN, height - 7, { align: 'right' });

    }


    async function create(lines, total) {

        await window.MPrices.loadScript('./vendor/jspdf.umd.min.js');

        await window.MPrices.loadScript('./vendor/jspdf.plugin.autotable.min.js');

        const logo = await window.MPrices.logoData();

        const cfg = window.MAYORISTAS;

        const updated = window.MData.updatedAt();

        const date = today();

        const info = {
            store: cfg.NOMBRE,
            whatsapp: cfg.WHATSAPP_VISIBLE,
            code: window.MOrder.code(),
            buyer: window.MOrder.buyer(),
            date: date.text,
            updated: updated ? updated.toLocaleDateString('es-BO') : '—',
            products: lines.length,
            units: window.MOrder.units(lines)
        };

        const { jsPDF } = window.jspdf;

        const doc = new jsPDF({ unit: 'mm', format: 'letter', compress: true });

        doc.setProperties({ title: `Pedido ${info.code}`, author: info.store, creator: info.store });

        const startY = header(doc, info, logo);

        const TOTAL = '{total_pages}';

        doc.autoTable({
            startY,
            margin: { left: MARGIN, right: MARGIN, top: 16, bottom: 18 },
            head: [['#', 'Código', 'Producto', 'Cant.', 'Precio c/u', 'Subtotal']],
            body: lines.map((l, i) => [
                String(i + 1),
                { content: l.product.code, styles: l.product.sas ? { textColor: RED, fontStyle: 'bold' } : {} },
                l.product.name,
                { content: String(l.qty), styles: { halign: 'center', fontStyle: 'bold' } },
                { content: money(l.product.price), styles: { halign: 'right' } },
                { content: money(l.subtotal), styles: { halign: 'right', fontStyle: 'bold' } }
            ]),
            foot: [[
                { content: `${info.products} productos · ${info.units} unidades`, colSpan: 4, styles: { halign: 'left', textColor: SOFT, fontStyle: 'normal' } },
                { content: 'TOTAL', styles: { halign: 'right' } },
                { content: money(total), styles: { halign: 'right', textColor: RED, fontSize: 12 } }
            ]],
            showHead: 'everyPage',
            showFoot: 'lastPage',
            theme: 'plain',
            styles: { font: 'helvetica', fontSize: 9, textColor: INK, cellPadding: { top: 2, bottom: 2, left: 2, right: 2 }, lineColor: LINE, lineWidth: { bottom: 0.2 }, valign: 'middle' },
            headStyles: { fillColor: BAND, textColor: INK, fontStyle: 'bold', fontSize: 8.5, lineColor: RED, lineWidth: { bottom: 0.5 } },
            footStyles: { fillColor: [255, 255, 255], textColor: INK, fontStyle: 'bold', fontSize: 10.5, lineColor: RED, lineWidth: { top: 0.5 }, cellPadding: { top: 4, bottom: 4, left: 2, right: 2 } },
            columnStyles: {
                0: { cellWidth: 8, textColor: SOFT },
                1: { cellWidth: 32, textColor: SOFT },
                2: { cellWidth: 'auto' },
                3: { cellWidth: 14 },
                4: { cellWidth: 24 },
                5: { cellWidth: 27 }
            },
            didParseCell: hook => {
                if (hook.section === 'head' && hook.column.index >= 4) hook.cell.styles.halign = 'right';
                if (hook.section === 'head' && hook.column.index === 3) hook.cell.styles.halign = 'center';
            },
            didDrawPage: () => {
                if (doc.internal.getNumberOfPages() > 1) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8);
                    doc.setTextColor(...SOFT);
                    doc.text(`${info.store.toUpperCase()} · NOTA DE PEDIDO`, MARGIN, 10);
                    doc.setTextColor(...RED);
                    doc.text(info.code, doc.internal.pageSize.getWidth() - MARGIN, 10, { align: 'right' });
                }
                footer(doc, info, TOTAL);
            }
        });

        // Nota final
        const y = doc.lastAutoTable.finalY + 10;

        if (y < doc.internal.pageSize.getHeight() - 30) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(...SOFT);
            doc.text(doc.splitTextToSize(
                `Precios por mayor desde ${window.MData.minimum()} unidades del mismo producto. Omega confirmará disponibilidad por WhatsApp y coordinará el pago (QR o transferencia) y la entrega.`,
                doc.internal.pageSize.getWidth() - MARGIN * 2
            ), MARGIN, y);
        }

        doc.putTotalPages(TOTAL);

        return {
            blob: doc.output('blob'),
            name: `Pedido-${info.code}-${date.file}.pdf`,
            code: info.code
        };

    }


    window.MOrderPDF = { create };

})();
