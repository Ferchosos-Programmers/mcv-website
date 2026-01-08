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

let planModalInstance = null;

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

    // Load Plans
    await loadPlans();

    // Modal Instance
    const modalEl = document.getElementById('addPlanModal');
    if (modalEl) {
        planModalInstance = new bootstrap.Modal(modalEl);
        
        // Reset on close
        modalEl.addEventListener('hidden.bs.modal', () => {
             document.getElementById('addPlanForm').reset();
             document.getElementById('planId').value = '';
             document.querySelector('#addPlanModal .modal-title').textContent = 'Nuevo Plan de Servicio';
        });
    }

    // Save Plan Handler (Create or Update)
    const addForm = document.getElementById('addPlanForm');
    if (addForm) {
        addForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await savePlan();
        });
    }
});

// === FUNCTIONS ===

/**
 * Loads plans from Firestore and renders table
 */
async function loadPlans() {
    const tableBody = document.getElementById('planesTableBody');
    try {
        const q = query(collection(db, "planes"), orderBy("price", "asc"));
        const querySnapshot = await getDocs(q);
        
        tableBody.innerHTML = '';

        if (querySnapshot.empty) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-5">
                        <div class="d-flex flex-column align-items-center justify-content-center">
                            <i class="bi bi-tag text-muted mb-3" style="font-size: 3rem; opacity: 0.5;"></i>
                            <p class="text-muted mb-0 fst-italic">No hay planes registrados aún.</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        querySnapshot.forEach((doc) => {
            const plan = doc.data();
            const isFeatured = plan.featured ? '<span class="badge bg-warning text-dark"><i class="bi bi-star-fill"></i> Popular</span>' : '<span class="text-muted">-</span>';
            const catBadge = '<span class="badge bg-primary bg-opacity-10 text-primary">Software</span>';

            const row = `
                <tr data-category="${plan.category}">
                    <td class="ps-4 fw-bold">${plan.name}</td>
                    <td>${plan.currency}${plan.price}</td>
                    <td>${plan.period}</td>
                    <td>${catBadge}</td>
                    <td>${isFeatured}</td>
                    <td class="pe-4 text-end">
                         <button class="btn btn-sm btn-outline-primary me-2" onclick="window.editPlan('${doc.id}')">
                            <i class="bi bi-pencil"></i>
                        </button>
                         <button class="btn btn-sm btn-outline-danger" onclick="window.deletePlan('${doc.id}')">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
            tableBody.innerHTML += row;
        });

    } catch (error) {
        console.error("Error loading plans:", error);
        tableBody.innerHTML = `<tr><td colspan="6" class="text-center text-danger py-4">Error al cargar planes.</td></tr>`;
    }
}

/**
 * Saves (Create or Update) a plan
 */
async function savePlan() {
    const id = document.getElementById('planId').value;
    const name = document.getElementById('planName').value;
    const category = document.getElementById('planCategory').value;
    const price = parseFloat(document.getElementById('planPrice').value);
    const currency = document.getElementById('planCurrency').value;
    const period = document.getElementById('planPeriod').value;
    const featured = document.getElementById('planFeatured').checked;
    
    // Parse Features
    const featuresText = document.getElementById('planFeatures').value;
    const features = featuresText.split('\n').map(l => l.trim()).filter(l => l.length > 0);

    const isEdit = !!id;

    // Show loading
    Swal.fire({
        title: isEdit ? 'Actualizando...' : 'Guardando...',
        didOpen: () => Swal.showLoading(),
        allowOutsideClick: false
    });

    try {
        const planData = {
            name,
            category,
            price,
            currency,
            period,
            featured,
            features,
            ...(isEdit ? { updatedAt: serverTimestamp() } : { createdAt: serverTimestamp() })
        };

        if (isEdit) {
            await updateDoc(doc(db, "planes", id), planData);
        } else {
            await addDoc(collection(db, "planes"), planData);
        }

        // Close Modal
        if (planModalInstance) planModalInstance.hide();
        
        // Reset Form
        document.getElementById('addPlanForm').reset();
        document.getElementById('planId').value = '';

        // Reload Table
        await loadPlans();

        // Success Alert
        Swal.fire({
            icon: 'success',
            title: isEdit ? 'Plan Actualizado' : 'Plan Creado',
            text: 'El plan se ha guardado correctamente.',
            timer: 2000,
            showConfirmButton: false,
            confirmButtonColor: '#0A2463'
        });

    } catch (error) {
        console.error("Error saving plan:", error);
        Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'No se pudo guardar el plan.',
            confirmButtonColor: '#d33'
        });
    }
}

/**
 * Edit Plan - Populates modal
 */
window.editPlan = async (id) => {
    try {
        Swal.fire({ title: 'Cargando...', didOpen: () => Swal.showLoading() });
        
        const docSnap = await getDoc(doc(db, "planes", id));
        
        Swal.close();

        if (docSnap.exists()) {
            const data = docSnap.data();
            
            document.getElementById('planId').value = id;
            document.getElementById('planName').value = data.name;
            document.getElementById('planCategory').value = data.category;
            document.getElementById('planPrice').value = data.price;
            document.getElementById('planCurrency').value = data.currency;
            document.getElementById('planPeriod').value = data.period;
            document.getElementById('planFeatured').checked = data.featured;
            
            // Join features back to string
            document.getElementById('planFeatures').value = data.features ? data.features.join('\n') : '';

            // Change Modal Title
            document.querySelector('#addPlanModal .modal-title').textContent = 'Editar Plan';

            // Show Modal
            if (!planModalInstance) {
                const modalEl = document.getElementById('addPlanModal');
                planModalInstance = new bootstrap.Modal(modalEl);
            }
            planModalInstance.show();

        } else {
            Swal.fire('Error', 'Plan no encontrado', 'error');
        }
    } catch (error) {
        console.error("Error editing plan:", error);
        Swal.fire('Error', 'Imposible cargar datos del plan', 'error');
    }
};

/**
 * Deletes a plan
 */
window.deletePlan = async (id) => {
    const result = await Swal.fire({
        title: '¿Eliminar Plan?',
        text: "No podrás revertir esto.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
        try {
            await deleteDoc(doc(db, "planes", id));
            await loadPlans();
            
            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000,
                timerProgressBar: true
            });
            
            Toast.fire({
                icon: 'success',
                title: 'Plan eliminado'
            });

        } catch (error) {
            console.error("Error deleting plan:", error);
            Swal.fire(
                'Error',
                'No se pudo eliminar el plan.',
                'error'
            );
        }
    }
};
