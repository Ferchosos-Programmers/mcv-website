import { db } from '../../js/firebase.js';
import { 
    collection, 
    addDoc, 
    getDocs, 
    deleteDoc, 
    updateDoc,
    getDoc,
    doc, 
    query, 
    orderBy, 
    serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { checkAuthState, logoutAdmin } from '../../js/auth.js';

// Verify Auth
checkAuthState();

let clientModalInstance = null;

document.addEventListener('DOMContentLoaded', async () => {
    // Logout Handler
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            const result = await Swal.fire({
                title: '¿Cerrar Sesión?',
                text: "Estás a punto de salir del panel administrativo",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#0A2463', // Blue
                cancelButtonColor: '#d33',
                confirmButtonText: 'Sí, cerrar sesión',
                cancelButtonText: 'Cancelar',
                iconColor: '#D4AF37', // Gold
                background: '#fff',
                customClass: {
                    popup: 'rounded-4 shadow-lg border-0'
                }
            });

            if (result.isConfirmed) {
                await logoutAdmin();
            }
        });
    }

    // Load Clients
    await loadClients();

    // Modal Instance
    const modalEl = document.getElementById('addClientModal');
    if (modalEl) {
        clientModalInstance = new bootstrap.Modal(modalEl);
        
        // Reset on close
        modalEl.addEventListener('hidden.bs.modal', () => {
             document.getElementById('addClientForm').reset();
             document.getElementById('clientId').value = '';
             document.querySelector('#addClientModal .modal-title').textContent = 'Agregar Nuevo Cliente';
        });
    }

    // Save Client Handler (Create or Update)
    const addForm = document.getElementById('addClientForm');
    if (addForm) {
        addForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await saveClient();
        });
    }
});

// === FUNCTIONS ===

/**
 * Loads clients from Firestore and renders table
 */
async function loadClients() {
    const tableBody = document.getElementById('clientsTableBody');
    try {
        const q = query(collection(db, "clientes"), orderBy("createdAt", "desc"));
        const querySnapshot = await getDocs(q);
        
        tableBody.innerHTML = '';

        if (querySnapshot.empty) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center py-5">
                        <div class="d-flex flex-column align-items-center justify-content-center">
                            <i class="bi bi-people text-muted mb-3" style="font-size: 3rem; opacity: 0.5;"></i>
                            <p class="text-muted mb-0 fst-italic">No hay clientes registrados aún.</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        querySnapshot.forEach((doc) => {
            const client = doc.data();
            const statusBadge = getStatusBadge(client.status);
            
            // NOTE: Removed Proyectos column as requested
            const row = `
                <tr>
                    <td class="ps-4">
                        <div class="d-flex align-items-center">
                            <div class="rounded-circle bg-light d-flex align-items-center justify-content-center me-3" style="width: 40px; height: 40px; overflow: hidden;">
                                <img src="${client.logo}" alt="logo" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='https://via.placeholder.com/40?text=C'">
                            </div>
                            <div>
                                <div class="fw-bold">${client.name}</div>
                                <small class="text-muted">ID: #${doc.id.substring(0, 6)}</small>
                            </div>
                        </div>
                    </td>
                    <td>
                        <div>${client.contactPerson}</div>
                        <small class="text-muted">${client.email}</small>
                    </td>
                    <td>
                        ${statusBadge}
                    </td>
                    <td class="pe-4 text-end">
                         <button class="btn btn-sm btn-outline-primary me-2" onclick="window.editClient('${doc.id}')">
                            <i class="bi bi-pencil"></i>
                        </button>
                         <button class="btn btn-sm btn-outline-danger" onclick="window.deleteClient('${doc.id}')">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
            tableBody.innerHTML += row;
        });

    } catch (error) {
        console.error("Error loading clients:", error);
        tableBody.innerHTML = `<tr><td colspan="4" class="text-center text-danger py-4">Error al cargar clientes.</td></tr>`;
    }
}

function getStatusBadge(status) {
    if (status === 'Activo') {
        return '<span class="badge bg-success bg-opacity-10 text-success rounded-pill">Activo</span>';
    } else if (status === 'Pendiente') {
        return '<span class="badge bg-warning bg-opacity-10 text-warning rounded-pill">Pendiente</span>';
    } else {
        return '<span class="badge bg-secondary bg-opacity-10 text-secondary rounded-pill">Inactivo</span>';
    }
}

/**
 * Saves (Create or Update) a client
 */
async function saveClient() {
    const id = document.getElementById('clientId').value;
    const name = document.getElementById('clientName').value;
    const contactPerson = document.getElementById('clientContact').value;
    const email = document.getElementById('clientEmail').value;
    const status = document.getElementById('clientStatus').value;
    const logo = document.getElementById('clientLogo').value;

    const isEdit = !!id;

    // Show loading
    Swal.fire({
        title: isEdit ? 'Actualizando...' : 'Guardando...',
        didOpen: () => Swal.showLoading(),
        allowOutsideClick: false
    });

    try {
        const clientData = {
            name,
            contactPerson,
            email,
            status,
            logo,
            // Only update timestamp on create, usually. Or add updatedAt.
            ...(isEdit ? { updatedAt: serverTimestamp() } : { createdAt: serverTimestamp() })
        };

        if (isEdit) {
            await updateDoc(doc(db, "clientes", id), clientData);
        } else {
            await addDoc(collection(db, "clientes"), clientData);
        }

        // Close Modal
        if (clientModalInstance) clientModalInstance.hide();
        
        // Reset Form
        document.getElementById('addClientForm').reset();
        document.getElementById('clientId').value = '';

        // Reload Table
        await loadClients();

        // Success Alert
        Swal.fire({
            icon: 'success',
            title: isEdit ? 'Cliente Actualizado' : 'Cliente Creado',
            text: isEdit ? 'Los datos han sido actualizados.' : 'El cliente se ha añadido correctamente.',
            timer: 2000,
            showConfirmButton: false,
            confirmButtonColor: '#0A2463'
        });

    } catch (error) {
        console.error("Error saving client:", error);
        Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'No se pudo guardar el cliente. Intenta nuevamente.',
            confirmButtonColor: '#d33'
        });
    }
}

/**
 * Edit Client - Populates modal
 */
window.editClient = async (id) => {
    try {
        Swal.fire({ title: 'Cargando...', didOpen: () => Swal.showLoading() });
        
        const docSnap = await getDoc(doc(db, "clientes", id));
        
        Swal.close();

        if (docSnap.exists()) {
            const data = docSnap.data();
            
            document.getElementById('clientId').value = id;
            document.getElementById('clientName').value = data.name;
            document.getElementById('clientContact').value = data.contactPerson;
            document.getElementById('clientEmail').value = data.email;
            document.getElementById('clientStatus').value = data.status;
            document.getElementById('clientLogo').value = data.logo;

            // Change Modal Title
            document.querySelector('#addClientModal .modal-title').textContent = 'Editar Cliente';

            // Show Modal
            if (!clientModalInstance) {
                const modalEl = document.getElementById('addClientModal');
                clientModalInstance = new bootstrap.Modal(modalEl);
            }
            clientModalInstance.show();

        } else {
            Swal.fire('Error', 'Cliente no encontrado', 'error');
        }
    } catch (error) {
        console.error("Error editing client:", error);
        Swal.fire('Error', 'Imposible cargar datos del cliente', 'error');
    }
};

/**
 * Deletes a client - Exposed to Window for onclick access
 */
window.deleteClient = async (id) => {
    const result = await Swal.fire({
        title: '¿Eliminar Cliente?',
        text: "Esta acción no se puede deshacer.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
        try {
            await deleteDoc(doc(db, "clientes", id));
            await loadClients();
            Swal.fire(
                '¡Eliminado!',
                'El cliente ha sido eliminado.',
                'success'
            );
        } catch (error) {
            console.error("Error deleting client:", error);
            Swal.fire(
                'Error',
                'No se pudo eliminar el cliente.',
                'error'
            );
        }
    }
};
