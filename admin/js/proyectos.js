import { db } from '../../js/firebase.js';
import { 
    collection, 
    addDoc, 
    getDocs, 
    deleteDoc, 
    doc, 
    query, 
    orderBy, 
    serverTimestamp 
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

    // Load Projects
    await loadProjects();

    // Add Project Handler
    const addForm = document.getElementById('addProjectForm');
    if (addForm) {
        addForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await createProject();
        });
    }
});

// === FUNCTIONS ===

/**
 * Loads projects from Firestore and renders table
 */
async function loadProjects() {
    const tableBody = document.getElementById('projectsTableBody');
    try {
        const q = query(collection(db, "proyectos"), orderBy("createdAt", "desc"));
        const querySnapshot = await getDocs(q);
        
        tableBody.innerHTML = '';

        if (querySnapshot.empty) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center py-5">
                        <div class="d-flex flex-column align-items-center justify-content-center">
                            <i class="bi bi-folder-x text-muted mb-3" style="font-size: 3rem; opacity: 0.5;"></i>
                            <p class="text-muted mb-0 fst-italic">No hay proyectos registrados aún.</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        querySnapshot.forEach((doc) => {
            const project = doc.data();
            const row = `
                <tr>
                    <td class="ps-4">
                        <img src="${project.image}" alt="img" class="rounded-3" style="width: 50px; height: 50px; object-fit: cover; border: 1px solid #eee;">
                    </td>
                    <td>
                        <div class="fw-bold text-primary">${project.title}</div>
                        <small class="text-muted text-truncate d-block" style="max-width: 250px;">${project.description}</small>
                    </td>
                    <td><span class="badge bg-light text-dark border">${project.category}</span></td>
                    <td class="text-muted small">${project.date || 'N/A'}</td>
                    <td class="pe-4 text-end">
                        <button class="btn btn-sm btn-outline-danger" onclick="window.deleteProject('${doc.id}')">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
            tableBody.innerHTML += row;
        });

    } catch (error) {
        console.error("Error loading projects:", error);
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-danger py-4">Error al cargar proyectos.</td></tr>`;
    }
}

/**
 * Creates a new project in Firestore
 */
async function createProject() {
    const title = document.getElementById('projectTitle').value;
    const category = document.getElementById('projectCategory').value;
    const description = document.getElementById('projectDesc').value;
    const image = document.getElementById('projectImage').value;

    // Show loading
    Swal.fire({
        title: 'Guardando...',
        didOpen: () => Swal.showLoading(),
        allowOutsideClick: false
    });

    try {
        await addDoc(collection(db, "proyectos"), {
            title,
            category,
            description,
            image,
            createdAt: serverTimestamp(),
            date: new Date().toLocaleDateString('es-ES')
        });

        // Close Modal
        const modalEl = document.getElementById('addProjectModal');
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        modalInstance.hide();
        
        // Reset Form
        document.getElementById('addProjectForm').reset();

        // Reload Table
        await loadProjects();

        // Success Alert
        Swal.fire({
            icon: 'success',
            title: 'Proyecto Creado',
            text: 'El proyecto se ha ñaadido correctamente.',
            timer: 2000,
            showConfirmButton: false,
            confirmButtonColor: '#0A2463'
        });

    } catch (error) {
        console.error("Error adding project:", error);
        Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'No se pudo guardar el proyecto. Intenta nuevamente.',
            confirmButtonColor: '#d33'
        });
    }
}

/**
 * Deletes a project - Exposed to Window for onclick access
 */
window.deleteProject = async (id) => {
    const result = await Swal.fire({
        title: '¿Eliminar Proyecto?',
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
            await deleteDoc(doc(db, "proyectos", id));
            await loadProjects();
            Swal.fire(
                '¡Eliminado!',
                'El proyecto ha sido eliminado.',
                'success'
            );
        } catch (error) {
            console.error("Error deleting project:", error);
            Swal.fire(
                'Error',
                'No se pudo eliminar el proyecto.',
                'error'
            );
        }
    }
};
