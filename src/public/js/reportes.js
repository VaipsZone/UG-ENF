/*
Este Script funciona para que del lado del cliente pueda manejar filtros de reportes.
El Script gestiona los filtros mensuales, semestrales y la limpieza de filtros activos.
 */

/* Espera a que el DOM esté completamente cargado antes de ejecutar el código
   Esto garantiza que todos los elementos HTML estén disponibles para manipular */
document.addEventListener('DOMContentLoaded', () => {
    
    /* 
    Referencias para la futura implementacion de exportacion
    Estos elementos se usaran cuando se implemente la funcionalidad de exportar a PDF/CSV
    
    const exportPdf = document.getElementById('exportPdf');
    const exportCsv = document.getElementById('exportCsv'); 
     */

    // Obtiene referencia al boton que aplica el filtro semestral
    const applySemesterBtn = document.getElementById('applySemester');
    
    // Obtiene referencia al select que contiene el año para el filtro semestral
    const semesterYear = document.getElementById('semesterYear');
    
    // Obtiene referencia al select del periodo del semestre (1 = Enero-Junio, 2 = Julio-Diciembre)
    const semesterPeriod = document.getElementById('semesterPeriod');
    
    // Obtiene referencia al boton que aplica el filtro mensual
    const applyMonthBtn = document.getElementById('applyMonth');
    
    // Obtiene referencia al input tipo 'month' para seleccionar mes y año
    const monthInput = document.getElementById('monthInput');

    // MANEJADOR DE FILTRO SEMESTRAL
    
    /* Verifica que todos los elementos necesarios existan en el DOM antes de registrar el evento
      lo cual previene errores si algun elemento no se encuentra en la página */
    if (applySemesterBtn && semesterYear && semesterPeriod) {
        
        // Registra un event listener para el click del botón "Aplicar" del filtro semestral
        applySemesterBtn.addEventListener('click', () => {
            
            // Extrae los valores seleccionados por el usuario del año y periodo
            const year = semesterYear.value;        // Año seleccionado (ej: "2025")
            const period = semesterPeriod.value;    // Periodo seleccionado ("1" o "2")
            
            // Validacion: verifica que el usuario haya seleccionado ambos valores
            if (!year || !period) {
                alert('Selecciona año y semestre.');
                return; // Termina la ejecucion sin redirigir
            }
            
            /* Construye la URL de destino con parametros de query string
                encodeURIComponent() asegura que los valores se codifiquen correctamente para URLs */
            const target = `/reportes?period=semestral&year=${encodeURIComponent(year)}&semester=${encodeURIComponent(period)}`;
            
            // Redirige el navegador a la URL construida, recargando la pagina con el filtro aplicado
            window.location.href = target;
        });
    }

    // MANEJADOR DE FILTRO MENSUAL
    
    // Verifica que los elementos necesarios existan antes de registrar el evento
    if (applyMonthBtn && monthInput) {
        
        // Registra un event listener para el click del botón "Aplicar" del filtro mensual
        applyMonthBtn.addEventListener('click', () => {
            
            // Obtiene el valor del input month (formato YYYY-MM, ejemplo: "2025-11")
            const monthVal = monthInput.value;
            
            // Valida que el usuario haya seleccionado un mes
            if (!monthVal) {
                alert('Selecciona un mes antes de aplicar el filtro.');
                return; // Termina sin redirigir si no hay valor
            }
            
            // Construye la URL con el parámetro del mes codificado
            const target = '/reportes?period=mensual&month=' + encodeURIComponent(monthVal);
            
            // Redirige el navegador a la URL para aplicar el filtro
            window.location.href = target;
        });
    }

    /* MANEJADOR PARA BORRAR FILTRO ACTIVO (SIN TENER QUE RECARGAR LA PÁGINA).
       Usa AJAX para actualizar solo la tabla */
    
    // Obtiene referencia al boton/enlace "Borrar" que aparece cuando hay un filtro activo
    const clearBtn = document.getElementById('clearFilter');
    
    // Solo registra el evento si el boton existe en la página
    if (clearBtn) {
        
        // Registra un event listener asíncrono (async) porque usara fetch para comunicarse con el servidor
        clearBtn.addEventListener('click', async (e) => {
            
            /* Previene el comportamiento por defecto del enlace (navegar a la URL)
               Esto permite que el código JavaScript maneje la acción */
            e.preventDefault();

            // Oculta inmediatamente el contenedor del badge del filtro activo para feedback visual rapido
            const box = document.getElementById('activeFilterBox');
            if (box) box.style.display = 'none';
            
            // Oculta tambien el propio boton "Borrar"
            clearBtn.style.display = 'none';

            // Extrae la URL del atributo href del boton (incluye parametros como hideBadge=1)
            const targetUrl = clearBtn.getAttribute('href');
            
            // Bloque try-catch para manejar errores durante la peticion AJAX
            try {
                /* Realiza una petición HTTP asíncrona al servidor usando fetch
                   El header 'X-Requested-With' identifica esta petición como AJAX */
                const res = await fetch(targetUrl, { headers: { 'X-Requested-With': 'XMLHttpRequest' } });
                
                /* Verifica que la respuesta sea exitosa (código 200-299)
                   Si no, lanza un error que sera capturado por el catch */
                if (!res.ok) throw new Error('Error al solicitar datos');

                // Lee el contenido completo de la respuesta como texto (HTML)
                const text = await res.text();

                // Crea un parser DOM para convertir el texto HTML en un documento manipulable
                const parser = new DOMParser();
                const doc = parser.parseFromString(text, 'text/html');
                
                // Busca el contenedor de la tabla en el HTML recibido del servidor
                const newTableHolder = doc.getElementById('reportTableHolder');
                // Busca el contenedor de la tabla actual en la pagina
                const currentHolder = document.getElementById('reportTableHolder');
                
                /* Si ambos contenedores existen, reemplaza el contenido de la tabla actual con el nuevo
                   Esto actualiza solo la tabla sin recargar toda la página */
                if (newTableHolder && currentHolder) {
                    currentHolder.innerHTML = newTableHolder.innerHTML;
                }

                /* Actualiza la URL en la barra de direcciones del navegador sin recargar la pagina
                   Usa la History API para mantener sincronizada la URL con el contenido mostrado */
                if (window.history && window.history.pushState) {
                    window.history.pushState({}, '', targetUrl);
                }

                // Limpieza final: elimina completamente del DOM el contenedor del badge
                const boxNow = document.getElementById('activeFilterBox');
                if (boxNow && boxNow.remove) boxNow.remove();
                
                // Elimina completamente del DOM el boton "Borrar"
                const btnNow = document.getElementById('clearFilter');
                if (btnNow && btnNow.remove) btnNow.remove();
                
            } catch (err) {
                // Si ocurre cualquier error durante el proceso AJAX, lo registra en la consola
                console.error('Error al limpiar filtro:', err);
                
                /* Fallback: redirige de forma tradicional (recargando toda la pagina)
                   Esto asegura que la funcionalidad siga trabajando aunque falle el AJAX */
                window.location.href = clearBtn.getAttribute('href');
            }
        });
    }
});
