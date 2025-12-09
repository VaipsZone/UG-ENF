 const deleteModal = document.getElementById('deleteModal');
    deleteModal.addEventListener('show.bs.modal', event => {
    const button = event.relatedTarget;
    const id = button.getAttribute('data-id');
    const nombre2 = button.getAttribute('data-nombre2');
    deleteModal.querySelector('#nombreProductoMD').textContent = nombre2;
    // Actualiza la acción del formulario
    const form = deleteModal.querySelector('#deleteForm');
    form.action = `/delete/${id}`;
});

 async function cargarMedicina() {
     try {
         const res = await fetch('/api/getInventory');
         if (!res.ok) throw new Error('Error al obtener el inventario');
         const Medicine = await res.json();

         const tbody = document.querySelector('#tablaMedicamentos tbody');
         tbody.innerHTML = ''; // Limpiar tabla

         Medicine.forEach((item, index) => {
             const tr = document.createElement('tr');
             const fechaCad = new Date(item.Fecha_caducidad);
             const hoy = new Date();
             const diff = fechaCad - hoy;
             const diffMeses = Math.floor(diff / (1000 * 60 * 60 * 24 * 30));
             // Formatear fecha dd-mm-yyyy
             const day = fechaCad.getDate().toString().padStart(2, '0');
             const month = (fechaCad.getMonth() + 1).toString().padStart(2, '0');
             const year = fechaCad.getFullYear();
             const visualDate = `${day}-${month}-${year}`;
             let fechaBadge = '';
             if (diffMeses > 11) {
                 fechaBadge = `<span class="d-inline badge text-bg-success shadow-sm" 
                   style="font-size: clamp(10px, 100%, 10vw)">
                   ${visualDate}
                </span>`;
             } else if (diffMeses >= 1) {
                 fechaBadge = `<span class="d-inline badge shadow-sm" 
                   style="color: white; background-color: #ffb308; font-size: clamp(10px, 100%, 10vw)">
                   ${visualDate}
                </span>`;
             } else {
                 fechaBadge = `<span class="d-inline badge text-bg-danger shadow-sm" 
                   style="font-size: clamp(10px, 100%, 10vw)">
                   ${visualDate}
                </span>`;
             }


             tr.innerHTML = `
                <td class="text-center">${index + 1}</td>
                <td class="text-center">${item.Clasificacion}</td>
                <td class="text-center"> ${item.Presentacion}</td>
                <td class="text-wrap">${item.Sustancia_activa}</td>
                <td class="text-center">${item.Cantidad}</td>
                <td class="text-center">${item.No_pastillas}</td>
                <td class="text-center">${item.Elementos_res}</td>
                <td class="text-center">${item.Sede}</td>
                <td class="text-center">${fechaBadge}</td>
                <td class="d-inline-flex gap-1">
                    <a class="btn btn-primary btn-sm" href="/editar/${item.ProductoID}">
                        <i class="bi bi-pencil-square"></i>
                    </a>
                    <a class="btn btn-danger btn-sm btn-delete-p" 
                       data-bs-toggle="modal" 
                       data-bs-target="#deleteModal" 
                       data-id="${item.ProductoID}" 
                       data-nombre2="${item.Sustancia_activa}">
                       <i class="bi bi-trash3-fill"></i>
                    </a>
                </td>     
            `;
             tbody.appendChild(tr);
         });

     } catch (err) {
         console.error('Error al cargar tabla:', err);
     }
 }

 window.onload = () => {
     cargarMedicina();
 }
