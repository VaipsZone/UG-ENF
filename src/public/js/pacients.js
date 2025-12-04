async function cargarTablaPacientes() {
    try {
        const res = await fetch('/api/getPacients');
        if (!res.ok) throw new Error('Error al obtener el listado de pacientes');
        const pacientes = await res.json();

        const tbody = document.querySelector('#TablaPacientes tbody');
        tbody.innerHTML = ''; // Limpiar tabla

        pacientes.forEach((pacient, index) => {
            const tr = document.createElement('tr');

            tr.innerHTML = `
                <td class="text-center">${index + 1}</td>
                <td class="text-center">${pacient.NUA}</td>
                <td class="text-center">${pacient.Nombre}</td>
                <td class="text-center">${pacient.Apellido_pat}</td>
                <td class="text-center">${pacient.Apellido_mat}</td>
            `;
            tbody.appendChild(tr);
        });

    } catch (err) {
        console.error('Error al cargar tabla:', err);
    }
}

window.addEventListener('DOMContentLoaded', cargarTablaPacientes);