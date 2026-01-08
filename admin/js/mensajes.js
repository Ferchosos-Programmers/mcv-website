import { db } from '../../js/firebase.js';
import { 
    collection, 
    getDocs, 
    deleteDoc, 
    doc, 
    query, 
    orderBy 
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { checkAuthState, logoutAdmin } from '../../js/auth.js';

// Verify Auth
checkAuthState();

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
                confirmButtonColor: '#0A2463', 
                cancelButtonColor: '#d33',
                confirmButtonText: 'Sí, cerrar sesión',
                cancelButtonText: 'Cancelar'
            });

            if (result.isConfirmed) {
                await logoutAdmin();
            }
        });
    }

    // Load Messages
    await loadMessages();
});

let messagesCache = []; // Store messages locally for modal access

/**
 * Loads messages from Firestore and renders table
 */
async function loadMessages() {
    const tableBody = document.getElementById('messagesTableBody');
    try {
        const q = query(collection(db, "mensajes"), orderBy("createdAt", "desc"));
        const querySnapshot = await getDocs(q);
        
        tableBody.innerHTML = '';
        messagesCache = [];

        if (querySnapshot.empty) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center py-5">
                        <div class="d-flex flex-column align-items-center justify-content-center">
                            <i class="bi bi-inbox text-muted mb-3" style="font-size: 3rem; opacity: 0.5;"></i>
                            <p class="text-muted mb-0 fst-italic">No hay mensajes nuevos.</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        querySnapshot.forEach((doc) => {
            const msg = doc.data();
            messagesCache.push({ id: doc.id, ...msg });
            
            // Format Date
            let dateStr = 'Fecha desconocida';
            if (msg.createdAt && msg.createdAt.toDate) {
                dateStr = msg.createdAt.toDate().toLocaleString('es-EC', {
                    day: '2-digit', month: 'short', year: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                });
            }

            const row = `
                <tr>
                    <td class="ps-4">
                        <small class="text-muted fw-bold">${dateStr}</small>
                    </td>
                    <td>
                        <div class="fw-bold text-dark">${msg.nombre}</div>
                        <small class="text-muted">${msg.email}</small>
                    </td>
                    <td>
                        <span class="badge bg-light text-dark border fw-normal">${msg.servicio || 'General'}</span>
                    </td>
                    <td>
                        <div class="text-truncate text-secondary" style="max-width: 300px;">
                            ${msg.mensaje}
                        </div>
                    </td>
                    <td class="pe-4 text-end">
                        <button class="btn btn-sm btn-outline-primary me-1" onclick="window.viewMessage('${doc.id}')" title="Ver Detalle">
                            <i class="bi bi-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="window.deleteMessage('${doc.id}')" title="Eliminar">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
            tableBody.innerHTML += row;
        });

    } catch (error) {
        console.error("Error loading messages:", error);
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-danger py-4">Error al cargar mensajes.</td></tr>`;
    }
}

/**
 * View Message Details in Modal
 */
window.viewMessage = (id) => {
    const msg = messagesCache.find(m => m.id === id);
    if (!msg) return;

    document.getElementById('modalSenderName').textContent = msg.nombre;
    document.getElementById('modalSenderEmail').textContent = msg.email;
    document.getElementById('modalSenderPhone').textContent = msg.telefono || 'Sin teléfono';
    document.getElementById('modalService').textContent = msg.servicio || 'General';
    document.getElementById('modalMessageBody').textContent = msg.mensaje;

    let dateStr = '';
    if (msg.createdAt && msg.createdAt.toDate) {
        dateStr = msg.createdAt.toDate().toLocaleString('es-EC');
    }
    document.getElementById('modalDate').textContent = dateStr;

    // Reset Reply Text
    const replyInput = document.getElementById('replyText');
    replyInput.value = '';

    // Setup Buttons
    const btnWhatsapp = document.getElementById('btnSendWhatsapp');

    // Remove old listeners to avoid duplicates (cloning is a quick hack, or just overwriting onclick)
    // For simplicity, we'll assign onclick directly here, as we are in a window-scoped function context usually,
    // but better to use clean event handlers. Since this function runs every time we open,
    // let's just update the onclick properties.

    btnWhatsapp.onclick = () => {
        const reply = replyInput.value.trim();
        if (!reply) {
            Swal.fire('Atención', 'Escribe una respuesta primero.', 'warning');
            return;
        }
        
        let phone = msg.telefono ? msg.telefono.replace(/\D/g, '') : '';
        // Basic EC cleanup if needed (e.g. remove leading 0 if 593 is missing, or add 593)
        // Assuming user enters local 099... -> 59399...
        if (phone.startsWith('0')) {
            phone = '593' + phone.substring(1);
        }

        const text = `Hola ${msg.nombre}, respecto a su consulta en MCV: ${reply}`;
        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank');
    };

    // Show Modal
    const modalEl = document.getElementById('viewMessageModal');
    const modal = new bootstrap.Modal(modalEl);
    modal.show();
};

/**
 * Delete Message
 */
window.deleteMessage = async (id) => {
    const result = await Swal.fire({
        title: '¿Eliminar Mensaje?',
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
            await deleteDoc(doc(db, "mensajes", id));
            await loadMessages(); // Reload table
            
            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000,
                timerProgressBar: true
            });
            
            Toast.fire({
                icon: 'success',
                title: 'Mensaje eliminado'
            });

        } catch (error) {
            console.error("Error deleting message:", error);
            Swal.fire(
                'Error',
                'No se pudo eliminar el mensaje.',
                'error'
            );
        }
    }
};
