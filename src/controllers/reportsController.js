/*
Controlador de Reportes

 Este controlador maneja toda la logica de negocio para la funcionalidad de reportes.
 - Creacion y eliminacion de snapshots temporales del inventario
 - Filtrado de reportes por mes o semestre
 - Renderizado de vistas con datos filtrados
 */

// Importa el modulo crypto nativo de Node.js para generar UUIDs (identificadores unicos universales)
import crypto from 'crypto';

// Inicializa el objeto controlador que contendra todos los metodos exportables
const controller = {};

/* Mapa en memoria para mantener conexiones de base de datos con tablas temporales activas

Estructura:
- Key (clave): tempId - UUID generado con crypto.randomUUID()
- Value (valor): conn - Conexión MySQL que contiene las tablas temporales

Las conexiones se mantienen abiertas porque las tablas temporales solo existen
durante la vida de la sesión/conexión que las creó
 */
const tempConnections = new Map();

/* Metodo: createTempSnapshot

Crea un snapshot temporal del estado actual del inventario.
Este snapshot se almacena en tablas temporales que solo existen durante la sesion.

Flujo:
1. Obtiene una conexion a la base de datos
2. Ejecuta el procedimiento almacenado sp_create_temp_snapshot
3. Genera un UUID único para identificar esta sesion
4. Guarda la conexion en el Map para mantener las tablas temporales activas
5. Redirige al usuario a la vista de reportes con el tempId */

controller.createTempSnapshot = (req, res) => {
    // Obtiene una conexión a la base de datos usando el middleware express-myconnection
    req.getConnection((err, conn) => {
        
        // Manejo de errores: si no se puede obtener la conexion
        if (err) {
            console.error('Error obteniendo conexión:', err);
            return res.status(500).send('No se pudo crear snapshot temporal');
        }
        
        /* Ejecuta el procedimiento almacenado sp_create_temp_snapshot
         
        Parámetros del procedimiento:
        1. p_description: 'Snapshot temporal web' - Descripcion del snapshot
        2. p_created_by: 'web' - Usuario/aplicación que crea el snapshot
        3. p_delete_persistent: 0 - No eliminar snapshots persistentes (false)
        
        Este procedimiento crea tablas temporales (temp_inventory_snapshot_header y 
        temp_inventory_snapshot_detail) con una copia del inventario actual */

        conn.query("CALL sp_create_temp_snapshot(?, ?, ?)", ['Snapshot temporal web', 'web', 0], (queryErr, result) => {
            
            // Manejo de errores: si falla la ejecucion del procedimiento almacenado
            if (queryErr) {
                console.error('Error creando snapshot temporal:', queryErr);
                return res.status(500).send('No se pudo crear snapshot temporal');
            }
            
            // Genera un identificador único universal (UUID) para esta sesion de snapshot temporal
            const tempId = crypto.randomUUID();
            
            /* Guarda la conexion en el Map usando el tempId como clave
               Esto mantiene la conexion abierta para que las tablas temporales sigan existiendo */
            tempConnections.set(tempId, conn);
            
            /* Redirige al usuario a la página de reportes con parametros que indican:
               - period=temp: tipo de reporte (snapshot temporal)
               - tempId: identificador único para recuperar la conexion más tarde */
            res.redirect(`/reportes?period=temp&tempId=${tempId}`);
        });
    });
};

/* Metodo: dropTempSnapshot
   Elimina un snapshot temporal y libera la conexion asociada.

   Flujo:
   1. Extrae los parametros de la query string (tempId, action, redirect)
   2. Recupera la conexion del Map usando el tempId
   3. Ejecuta el procedimiento sp_drop_temp_snapshot para eliminar las tablas temporales
   4. Elimina la entrada del Map
   5. Redirige al usuario segun el parametro redirect o al mes actual */

controller.dropTempSnapshot = (req, res) => {
    
    // Extrae el ID del snapshot temporal de los parametros de la URL
    const tempId = req.query.tempId;
    
    /* Extrae el parametro action (para futura implementacion de exportacion)
       Por ahora es un placeholder para exportPdf o exportCsv */
    const action = req.query.action || null;
    
    /* Extrae y decodifica la URL de redirección (si existe)
       se usa decodeURIComponent porque viene codificada en la URL */
    const redirectTo = req.query.redirect ? decodeURIComponent(req.query.redirect) : null;
    
    // Recupera la conexion almacenada del Map usando el tempId
    const conn = tempConnections.get(tempId);
    
    // Si no existe la conexion (ya fue eliminada o tempId inválido)
    if (!conn) {
        // Redirige a la URL solicitada o a la página principal de reportes
        return res.redirect(redirectTo || '/reportes');
    }
    
    /* Placeholder para futura implementacion de exportacion
       Aquí se podría generar archivos CSV o PDF usando los datos del snapshot temporal
       antes de eliminar las tablas */



    /* Ejecuta el procedimiento almacenado sp_drop_temp_snapshot
    
       Este procedimiento elimina las tablas temporales creadas en esta sesión:
       - temp_inventory_snapshot_header
       - temp_inventory_snapshot_detail */

    conn.query('CALL sp_drop_temp_snapshot()', (err, result) => {
        
        /* Si hay error al eliminar, lo registra pero continúa la ejecución
           Esto asegura que se limpie el Map aunque falle el DROP */
        if (err) {
            console.error('Error al dropear snapshot temporal:', err);
        }
        
        // Elimina la entrada del Map para liberar la referencia a la conexión
        tempConnections.delete(tempId);
        
        // Si se proporciono una URL de redireccion, navega a ella
        if (redirectTo) return res.redirect(redirectTo);
        
        // Si no hay URL de redirección, calcula el mes actual y redirige a reportes con ese filtro
        const now = new Date();  // Fecha/hora actual
        
        // Formatea el mes actual como YYYY-MM
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        
        // Redirige a reportes con filtro mensual del mes actual y hideBadge=1 para ocultar el badge
        return res.redirect(`/reportes?period=mensual&month=${currentMonth}&hideBadge=1`);
    });
};

/* Metodo: list

   Controlador principal para la vista de reportes.
   Maneja múltiples tipos de filtros y renderiza la vista con los datos correspondientes.

   Tipos de filtros soportados:
   1. Snapshot Temporal (period=temp) - Estado actual del inventario
   2. Filtro Mensual (period=mensual) - Reportes de un mes específico
   3. Filtro Semestral (period=semestral) - Reportes de 5-6 meses consecutivos
   4. Sin filtro - Todos los registros históricos
 
   Estrategia de consulta:
   - Primero busca en inventory_snapshot_header los snapshots que cumplan con el filtro
   - Luego obtiene los detalles de inventory_snapshot_detail asociados a esos snapshot_id */
controller.list = (req, res) => {
    
    // Desestructura los parámetros de la query string
    const { period, month, year, semester, tempId } = req.query;

    /* ========================================================================
     * CASO 1: SNAPSHOT TEMPORAL (Estado actual del inventario)
     * ======================================================================== */
    
    // Verifica si se está solicitando un snapshot temporal
    if (period === 'temp' && tempId) {
        
        // Recupera la conexión almacenada que contiene las tablas temporales
        // Recupera la conexión almacenada que contiene las tablas temporales
        const conn = tempConnections.get(tempId);
        
        // Si la conexión existe (snapshot temporal aún activo)
        if (conn) {
            
            /* Consulta las tablas temporales creadas por sp_create_temp_snapshot:
               - temp_inventory_snapshot_detail: detalles de productos
               - temp_inventory_snapshot_header: información del snapshot
            
               SELECT hace JOIN entre ambas tablas para obtener tambien snapshot_date
               ORDER BY ordena primero por fecha de snapshot, luego por fecha de registro */
            conn.query('SELECT d.Clasificacion, d.Presentacion, d.Fecha_caducidad, d.Cantidad, d.No_pastillas, d.Sede, d.Fecha_registro, h.snapshot_date FROM temp_inventory_snapshot_detail d JOIN temp_inventory_snapshot_header h ON d.snapshot_id = h.snapshot_id ORDER BY h.snapshot_date ASC, d.Fecha_registro ASC', (err, rows) => {
                
                // Si hay error en la consulta, lo registra y establece rows como array vacío
                if (err) {
                    console.error('Error consultando temp tables:', err);
                    rows = [];
                }
                
                // Calcula el mes actual para pasarlo a la vista (formato YYYY-MM)
                const now = new Date();
                const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                
                /* Determina si mostrar el badge del filtro activo
                   hideBadge puede venir como '1' o 'true' en la URL para ocultarlo */
                const hideBadgeRaw = req.query.hideBadge || req.query.hideFilter;
                const showFilterBadge = !(hideBadgeRaw === '1' || hideBadgeRaw === 'true');
                
                /* Renderiza la plantilla EJS 'reportes.ejs' con los datos del snapshot temporal

                   Parámetros pasados a la vista:
                   - products: array de productos del snapshot temporal
                   - period: 'temp' indica que es snapshot temporal
                   - month/year/semester: null porque no aplican para snapshot temporal
                   - currentMonth: mes actual para el botón "Borrar"
                   - showFilterBadge: si mostrar el badge del filtro activo
                   - tempId: ID del snapshot para usarlo en enlaces de exportación */
                res.render('reportes', { 
                    products: rows || [], 
                    period, 
                    month: null, 
                    year: null, 
                    semester: null, 
                    currentMonth, 
                    showFilterBadge, 
                    tempId 
                });
            });
            
        } else {
            // La conexion no existe (snapshot temporal expiro o fue eliminado)
            
            // Calcula variables necesarias para renderizar la vista vacia
            const now = new Date();
            const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            const hideBadgeRaw = req.query.hideBadge || req.query.hideFilter;
            const showFilterBadge = !(hideBadgeRaw === '1' || hideBadgeRaw === 'true');
            
            // Renderiza la vista sin productos y tempId en null
            res.render('reportes', { 
                products: [], 
                period, 
                month: null, 
                year: null, 
                semester: null, 
                currentMonth, 
                showFilterBadge, 
                tempId: null 
            });
        }
        
    /* 
       CASO 2: FILTRO MENSUAL
       Muestra todos los productos de snapshots capturados en un mes específico */
    
    } else if (period === 'mensual' && month) {
        
        // Obtiene una conexión a la base de datos
        req.getConnection((err, conn) => {
            
            // Manejo de error si no se puede obtener la conexion
            if (err) {
                console.error('Error de conexión:', err);
                return res.status(500).json({ error: 'Error de conexión a DB' });
            }
            
            // Divide el parametro month "YYYY-MM" en año y mes
            const [y, m] = month.split('-');
            
            /* Primera consulta: obtener snapshot_id de snapshots en el mes/año solicitado
              
               Usa funciones SQL YEAR() y MONTH() para extraer año y mes de snapshot_date
               Retorna todos los snapshot_id que cumplan con los criterios */
            conn.query(
                'SELECT snapshot_id FROM inventory_snapshot_header WHERE YEAR(snapshot_date)=? AND MONTH(snapshot_date)=?',
                [y, m],
                (err, hdrs) => {
                    
                    // Manejo de error en la consulta
                    if (err) {
                        console.error('Error en query:', err);
                        return res.status(500).json({ error: 'Error en query' });
                    }

                    // Extrae solo los snapshot_id en un array simple
                    const ids = hdrs.map(r => r.snapshot_id);
                    
                    // Si no hay snapshots para ese mes, renderiza vista vacía
                    if (ids.length === 0) {
                        const now = new Date();
                        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                        const hideBadgeRaw = req.query.hideBadge || req.query.hideFilter;
                        const showFilterBadge = !(hideBadgeRaw === '1' || hideBadgeRaw === 'true');
                        
                        return res.render('reportes', { 
                            products: [], 
                            period, 
                            month, 
                            year: null, 
                            semester: null, 
                            currentMonth, 
                            showFilterBadge, 
                            tempId: null 
                        });
                    }

                    /* Construye consulta dinámica con cláusula IN
                     
                       - placeholders: crea tantos '?' como IDs haya, unidos por comas
                         Ejemplo para [1,2,3]: "?, ?, ?"
                       - sql: consulta SELECT con WHERE snapshot_id IN (?, ?, ?)
                        ORDER BY ordena por fecha de registro descendente (más recientes primero) */
                    const placeholders = ids.map(() => '?').join(',');
                    const sql = `SELECT Clasificacion, Presentacion, Fecha_caducidad, Cantidad, No_pastillas, Sede, Fecha_registro FROM inventory_snapshot_detail WHERE snapshot_id IN (${placeholders}) ORDER BY Fecha_registro DESC`;
                    
                    // Segunda consulta: obtener detalles de productos de esos snapshots
                    conn.query(sql, ids, (err, rows) => {
                        
                        // Manejo de error en la segunda consulta
                        if (err) {
                            console.error('Error en query:', err);
                            return res.status(500).json({ error: 'Error en query' });
                        }

                        // Calcula variables para renderizar la vista
                        const now = new Date();
                        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                        const hideBadgeRaw = req.query.hideBadge || req.query.hideFilter;
                        const showFilterBadge = !(hideBadgeRaw === '1' || hideBadgeRaw === 'true');
                        
                        // Renderiza la vista con los productos encontrados
                        res.render('reportes', { 
                            products: rows, 
                            period, 
                            month, 
                            year: null, 
                            semester: null, 
                            currentMonth, 
                            showFilterBadge, 
                            tempId: null 
                        });
                    });
                }
            );
        });
        
    /* CASO 3: FILTRO SEMESTRAL
       Muestra productos de 5-6 meses consecutivos dentro de un semestre
       Requiere que exista una secuencia continua de al menos 5 meses */
    
    } else if (period === 'semestral' && year && semester) {
        
        // Obtiene una conexion a la base de datos
        req.getConnection((err, conn) => {
            
            // Manejo de error si no se puede obtener la conexion
            if (err) {
                console.error('Error de conexión:', err);
                return res.status(500).json({ error: 'Error de conexión a DB' });
            }

            // Convierte los parámetros de string a numero
            const yearNum = parseInt(year);        
            const semesterNum = parseInt(semester); 
            
            // Variables para almacenar el mes de inicio y fin del semestre
            let startMonth, endMonth;
            
            /* Determina el rango de meses según el semestre:
               - Semestre 1: Enero (1) a Junio (6)
               - Semestre 2: Julio (7) a Diciembre (12) */
            if (semesterNum === 1) {
                startMonth = 1;  // Enero
                endMonth = 6;    // Junio
            } else if (semesterNum === 2) {
                startMonth = 7;  // Julio
                endMonth = 12;   // Diciembre
            } else {
                // Si el semestre no es válido (ni 1 ni 2), renderiza vista vacía
                const now = new Date();
                const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                const hideBadgeRaw = req.query.hideBadge || req.query.hideFilter;
                const showFilterBadge = !(hideBadgeRaw === '1' || hideBadgeRaw === 'true');
                
                return res.render('reportes', { 
                    products: [], 
                    period, 
                    month: null, 
                    year, 
                    semester, 
                    currentMonth, 
                    showFilterBadge, 
                    tempId: null 
                });
            }

            /* Primera consulta: buscar snapshots en el rango de meses del semestre
             
              SELECT retorna:
              - snapshot_id: ID del snapshot
              - m: número del mes extraído de snapshot_date (1-12)
             
              WHERE filtra por año y por rango de meses (BETWEEN startMonth AND endMonth)
              ORDER BY asegura que los resultados estén ordenados por mes */
            conn.query(
                'SELECT snapshot_id, MONTH(snapshot_date) as m FROM inventory_snapshot_header WHERE YEAR(snapshot_date)=? AND MONTH(snapshot_date) BETWEEN ? AND ? ORDER BY MONTH(snapshot_date)',
                [yearNum, startMonth, endMonth],
                (err, hdrs) => {
                    
                    // Manejo de error en la consulta
                    if (err) {
                        console.error('Error en query:', err);
                        return res.status(500).json({ error: 'Error en query' });
                    }

                    /* ALGORITMO: Buscar la secuencia más larga de meses consecutivos
                     
                       Un reporte semestral válido requiere al menos 5 meses consecutivos.
                       Este algoritmo encuentra la secuencia continua más larga. */
                    
                    // Extrae solo los números de mes en un array
                    const meses = hdrs.map(r => r.m);
                    
                    // Inicializa variables para el algoritmo
                    let maxSeq = meses.length > 0 ? 1 : 0;  // Longitud de la secuencia más larga encontrada
                    let currSeq = 1;                         // Longitud de la secuencia actual
                    
                    /* Itera por el array de meses buscando secuencias consecutivas
                     
                       Lógica:
                       - Si meses[i] = meses[i-1] + 1, entonces es consecutivo
                       - Incrementa currSeq y actualiza maxSeq si es necesario
                       - Si no es consecutivo, reinicia currSeq a 1 */
                    for (let i = 1; i < meses.length; i++) {
                        if (meses[i] === meses[i-1] + 1) {
                            // Mes consecutivo al anterior
                            currSeq++;
                            if (currSeq > maxSeq) maxSeq = currSeq;
                        } else {
                            // Secuencia interrumpida, reinicia contador
                            currSeq = 1;
                        }
                    }

                    /* Verifica si la secuencia maxima cumple con el requisito minimo
                       Un reporte semestral requiere al menos 5 meses consecutivos */
                    if (maxSeq >= 5) {
                        
                        /* ALGORITMO: Encontrar el índice donde inicia la secuencia más larga
                         
                          Vuelve a iterar para determinar en qué posición del array
                          comienza la secuencia de longitud maxSeq */
                        let seqStart = 0;   // Índice donde inicia la secuencia máxima
                        currSeq = 1;        // Reinicia el contador
                        
                        for (let i = 1; i < meses.length; i++) {
                            if (meses[i] === meses[i-1] + 1) {
                                currSeq++;
                                // Cuando currSeq alcanza maxSeq, calcula el índice de inicio
                                if (currSeq === maxSeq) seqStart = i - maxSeq + 1;
                            } else {
                                currSeq = 1;
                            }
                        }
                        
                        /* Extrae los snapshot_id de la secuencia máxima
                         
                           - slice(seqStart, seqStart + maxSeq): extrae el subarray de la secuencia
                           - map(r => r.snapshot_id): extrae solo los IDs */
                        const ids = hdrs.slice(seqStart, seqStart + maxSeq).map(r => r.snapshot_id);
                        
                        // Crea placeholders para la consulta SQL IN
                        const placeholders = ids.map(() => '?').join(',');
                        
                        /* Construye consulta SQL para obtener detalles
                         
                          JOIN con inventory_snapshot_header para incluir snapshot_date
                          Esta fecha permite mostrar el "Mes de captura" en reportes semestrales
                         
                          ORDER BY ordena por fecha de snapshot y luego por fecha de registro */
                        const sql = `SELECT d.Clasificacion, d.Presentacion, d.Fecha_caducidad, d.Cantidad, d.No_pastillas, d.Sede, d.Fecha_registro, h.snapshot_date FROM inventory_snapshot_detail d JOIN inventory_snapshot_header h ON d.snapshot_id = h.snapshot_id WHERE d.snapshot_id IN (${placeholders}) ORDER BY h.snapshot_date ASC, d.Fecha_registro ASC`;
                        
                        // Segunda consulta: obtener detalles de productos
                        conn.query(sql, ids, (err, rows) => {
                            
                            // Manejo de error en la consulta
                            if (err) {
                                console.error('Error en query:', err);
                                return res.status(500).json({ error: 'Error en query' });
                            }

                            // Calcula variables para renderizar la vista
                            const now = new Date();
                            const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                            const hideBadgeRaw = req.query.hideBadge || req.query.hideFilter;
                            const showFilterBadge = !(hideBadgeRaw === '1' || hideBadgeRaw === 'true');
                            
                            /* Renderiza la vista con los productos del semestre
                               incluye snapshot_date para mostrar "Mes de captura" en cada fila */
                            res.render('reportes', { 
                                products: rows, 
                                period, 
                                month: null, 
                                year, 
                                semester, 
                                currentMonth, 
                                showFilterBadge, 
                                tempId: null 
                            });
                        });
                        
                    } else {
                        // Si la secuencia maxima es menor a 5 meses (reporte semestral incompleto)
                        
                        // Calcula variables para renderizar vista vacia
                        const now = new Date();
                        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                        const hideBadgeRaw = req.query.hideBadge || req.query.hideFilter;
                        const showFilterBadge = !(hideBadgeRaw === '1' || hideBadgeRaw === 'true');
                        
                        // Renderiza sin productos porque no hay datos suficientes
                        res.render('reportes', { 
                            products: [], 
                            period, 
                            month: null, 
                            year, 
                            semester, 
                            currentMonth, 
                            showFilterBadge, 
                            tempId: null 
                        });
                    }
                }
            );
        });
        
    /* CASO 4: SIN FILTRO
       Muestra todos los productos históricos de todos los snapshots */
    
    } else {
        
        // Obtiene una conexion a la base de datos
        req.getConnection((err, conn) => {
            
            // Manejo de error si no se puede obtener la conexion
            if (err) {
                console.error('Error de conexión:', err);
                return res.status(500).json({ error: 'Error de conexión a DB' });
            }

            /* Consulta simple sin filtros
             
               SELECT obtiene todos los registros de inventory_snapshot_detail
               ORDER BY ordena por fecha de registro descendente (más recientes primero)
               
               Esto puede retornar una gran cantidad de datos si hay muchos snapshots históricos */
            conn.query('SELECT Clasificacion, Presentacion, Fecha_caducidad, Cantidad, No_pastillas, Sede, Fecha_registro FROM inventory_snapshot_detail ORDER BY Fecha_registro DESC', (err, rows) => {
                
                // Manejo de error en la consulta
                if (err) {
                    console.error('Error en query:', err);
                    return res.status(500).json({ error: 'Error en query' });
                }

                // Calcula variables para renderizar la vista
                const now = new Date();
                const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                const hideBadgeRaw = req.query.hideBadge || req.query.hideFilter;
                const showFilterBadge = !(hideBadgeRaw === '1' || hideBadgeRaw === 'true');
                
                /* Renderiza la vista con todos los productos históricos
                 
                  Nota: period es null indicando que no hay filtro activo
                  Esto hace que la vista no muestre badge de filtro activo */
                res.render('reportes', { 
                    products: rows, 
                    period: null,      // null indica sin filtro
                    month: null, 
                    year: null, 
                    semester: null, 
                    currentMonth, 
                    showFilterBadge, 
                    tempId: null 
                });
            });
        });
    }
};

/* Exportacion el objeto controller con todos sus metodos

   Métodos exportados:
   - createTempSnapshot: crea snapshot temporal del inventario
   - dropTempSnapshot: elimina snapshot temporal
   - list: controlador principal que renderiza la vista de reportes */
export default controller;
