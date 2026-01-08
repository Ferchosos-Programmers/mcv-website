import { logoutAdmin, checkAuthState } from '../../js/auth.js';
import { db, auth } from '../../js/firebase.js';
import { collection, getDocs, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";

// Verify Auth on Load
checkAuthState();

document.addEventListener('DOMContentLoaded', async () => {
    // === UI INTERACTIONS ===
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

    // === USER INFO SYNC ===
    onAuthStateChanged(auth, (user) => {
        if (user && user.displayName) {
            const nameDisplay = document.getElementById('adminNameDisplay');
            if (nameDisplay) {
                nameDisplay.textContent = user.displayName;
            }
        }
    });

    // === DATA LOADING ===
    await loadDashboardStats();
    await loadRecentActivity();
});

/**
 * Fetches and displays stats from Firestore
 */
async function loadDashboardStats() {
    try {
        // 1. Clients Count
        const clientsSnapshot = await getDocs(collection(db, "clientes"));
        animateValue("totalClients", 0, clientsSnapshot.size, 1500);

        // 2. Projects Count 
        try {
            const projectsSnapshot = await getDocs(collection(db, "proyectos"));
            animateValue("totalProjects", 0, projectsSnapshot.size, 1500);
        } catch (e) {
            console.warn("Collection 'proyectos' not found or empty, using 0.");
            document.getElementById('totalProjects').innerText = "0";
        }

        // 3. Messages Count
        try {
            const messagesSnapshot = await getDocs(collection(db, "mensajes"));
            animateValue("totalMessages", 0, messagesSnapshot.size, 1500);
        } catch (e) {
            console.warn("Collection 'mensajes' not found, using 0.");
            document.getElementById('totalMessages').innerText = "0";
        }

    } catch (error) {
        console.error("Error loading dashboard stats:", error);
    }
}

/**
 * Loads recent activity (Projects, Clients, Messages)
 */
async function loadRecentActivity() {
    const tableBody = document.querySelector('table tbody'); 
    
    try {
        // Fetch recent from all collections
        // We limit to 5 each to be efficient, then merge and sort
        const qMsg = query(collection(db, "mensajes"), orderBy("createdAt", "desc"), limit(5));
        const qProj = query(collection(db, "proyectos"), orderBy("createdAt", "desc"), limit(5));
        const qCli = query(collection(db, "clientes"), orderBy("createdAt", "desc"), limit(5));

        const [msgSnap, projSnap, cliSnap] = await Promise.all([
            getDocs(qMsg),
            getDocs(qProj),
            getDocs(qCli)
        ]);

        let activities = [];

        // Process Messages
        msgSnap.forEach(doc => activities.push({
            type: 'message',
            id: doc.id,
            ...doc.data(),
            sortDate: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date(0)
        }));

        // Process Projects
        projSnap.forEach(doc => activities.push({
            type: 'project',
            id: doc.id,
            ...doc.data(),
            sortDate: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date(0)
        }));

        // Process Clients
        cliSnap.forEach(doc => activities.push({
            type: 'client',
            id: doc.id,
            ...doc.data(),
            sortDate: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date(0)
        }));

        // Sort by Date Descending
        activities.sort((a, b) => b.sortDate - a.sortDate);

        // Take top 5
        activities = activities.slice(0, 5);

        if (tableBody) {
             tableBody.innerHTML = '';

             if (activities.length === 0) {
                tableBody.innerHTML = `
                    <tr>
                        <td colspan="5" class="text-center py-5">
                            <div class="d-flex flex-column align-items-center justify-content-center">
                                <i class="bi bi-inbox text-muted mb-3" style="font-size: 3rem; opacity: 0.5;"></i>
                                <p class="text-muted mb-0 fst-italic">No hay actividad reciente.</p>
                            </div>
                        </td>
                    </tr>
                `;
                return;
             }

             activities.forEach((item) => {
                let icon, title, subtitle, service, statusBadge, dateStr, actionBtn;

                dateStr = item.sortDate.toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' });

                if (item.type === 'message') {
                    icon = 'bi-envelope';
                    title = item.nombre;
                    subtitle = 'Solicitud de Contacto';
                    service = item.servicio || 'Consulta';
                    statusBadge = '<span class="badge bg-info bg-opacity-10 text-info rounded-pill">Mensaje</span>';
                    actionBtn = `
                        <button class="btn btn-sm btn-light border" onclick="window.viewActivityDetail('${item.nombre}', '${item.mensaje}')">
                            <i class="bi bi-eye"></i>
                        </button>`;
                } else if (item.type === 'project') {
                    icon = 'bi-briefcase';
                    title = item.title;
                    subtitle = 'Nuevo Proyecto';
                    service = item.category || 'General';
                    statusBadge = '<span class="badge bg-primary bg-opacity-10 text-primary rounded-pill">Proyecto</span>';
                    actionBtn = `
                        <a href="proyectos.html" class="btn btn-sm btn-light border">
                            <i class="bi bi-arrow-right"></i>
                        </a>`;
                } else if (item.type === 'client') {
                    icon = 'bi-people';
                    title = item.name;
                    subtitle = 'Nuevo Cliente';
                    service = 'N/A';
                    statusBadge = '<span class="badge bg-success bg-opacity-10 text-success rounded-pill">Cliente</span>';
                    actionBtn = `
                        <a href="clientes.html" class="btn btn-sm btn-light border">
                            <i class="bi bi-arrow-right"></i>
                        </a>`;
                }

                const row = `
                    <tr>
                        <td class="ps-4">
                            <div class="d-flex align-items-center">
                                <div class="rounded-circle bg-light d-flex align-items-center justify-content-center me-3" style="width: 40px; height: 40px;">
                                    <i class="bi ${icon} text-muted"></i>
                                </div>
                                <div>
                                    <div class="fw-bold text-dark">${title}</div>
                                    <small class="text-muted">${subtitle}</small>
                                </div>
                            </div>
                        </td>
                        <td>${service}</td>
                        <td>${statusBadge}</td>
                        <td class="text-muted small">${dateStr}</td>
                        <td class="pe-4 text-end">
                            ${actionBtn}
                        </td>
                    </tr>
                `;
                tableBody.innerHTML += row;
             });
        }

    } catch (error) {
        console.error("Error loading recent activity:", error);
    }
}

/**
 * Simple view detail for activity
 */
window.viewActivityDetail = (name, message) => {
    Swal.fire({
        title: `Mensaje de ${name}`,
        text: message,
        confirmButtonColor: '#0A2463',
        confirmButtonText: 'Cerrar'
    });
};

/**
 * Animates a number from start to end
 */
function animateValue(id, start, end, duration) {
    if (start === end) return;
    const range = end - start;
    let current = start;
    const increment = end > start ? 1 : -1;
    const stepTime = Math.abs(Math.floor(duration / range));
    const obj = document.getElementById(id);
    
    // Fallback if numbers are huge to avoid freezing
    if (range > 100) {
        obj.innerHTML = end;
        return;
    }

    const timer = setInterval(() => {
        current += increment;
        obj.innerHTML = current;
        if (current == end) {
            clearInterval(timer);
        }
    }, stepTime);
}
