/* =========================================================
   ORDER SHARE — botón "Compartir pedido en PDF"
   - Celular: abre el menú Compartir (WhatsApp, Telegram, correo…)
   - Si el navegador no puede compartir archivos: lo descarga
     para adjuntarlo a mano.
   wa.me solo acepta texto, por eso el PDF no puede ir directo
   al chat de Omega: el cliente elige el chat en WhatsApp.
========================================================= */

(function () {

    let busy = false;


    // Precarga las librerías al abrir el pedido: así el menú
    // Compartir se abre enseguida después de tocar el botón
    // (algunos navegadores lo bloquean si tarda demasiado).
    function preload() {

        window.MPrices.loadScript('./vendor/jspdf.umd.min.js')
            .then(() => window.MPrices.loadScript('./vendor/jspdf.plugin.autotable.min.js'))
            .then(() => window.MPrices.logoData())
            .catch(() => { /* se reintenta al tocar el botón */ });

    }


    async function share(lines, total, button) {

        if (busy || !lines.length) return;

        busy = true;

        const label = button.innerHTML;

        button.disabled = true;

        button.textContent = 'Preparando PDF…';

        try {

            const pdf = await window.MOrderPDF.create(lines, total);

            const file = new File([pdf.blob], pdf.name, { type: 'application/pdf' });

            if (navigator.canShare && navigator.canShare({ files: [file] })) {

                try {

                    await navigator.share({
                        files: [file],
                        title: `Pedido ${pdf.code}`,
                        text: `Pedido mayorista ${pdf.code} · ${window.MAYORISTAS.NOMBRE}`
                    });

                    return;

                } catch (error) {

                    if (error.name === 'AbortError') return; // el cliente cerró el menú

                    // Otro error (p. ej. permiso): se descarga abajo
                }

            }

            window.MPrices.download(pdf.blob, pdf.name);

            window.MToast.show('PDF descargado. Adjúntalo en el chat de Omega.');

        } catch (error) {

            console.error(error);

            window.MToast.show('No se pudo crear el PDF. Inténtalo de nuevo.');

        } finally {

            busy = false;

            button.disabled = false;

            button.innerHTML = label;

        }

    }


    window.MOrderShare = { share, preload };

})();
