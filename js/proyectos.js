import { db } from './firebase.js';
import { 
    collection, 
    getDocs, 
    query, 
    orderBy 
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', async () => {
    await loadProjects();
});

async function loadProjects() {
    const projectsGrid = document.getElementById('projectsGrid');
    
    // Show loading state
    projectsGrid.innerHTML = `
        <div class="col-12 text-center py-5">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Cargando...</span>
            </div>
        </div>
    `;

    try {
        const q = query(collection(db, "proyectos"), orderBy("createdAt", "desc"));
        const querySnapshot = await getDocs(q);
        
        projectsGrid.innerHTML = '';

        if (querySnapshot.empty) {
            projectsGrid.innerHTML = `
                <div class="col-12 text-center py-5">
                    <p class="text-muted">No hay proyectos para mostrar aún.</p>
                </div>
            `;
            return;
        }

        querySnapshot.forEach((doc) => {
            const project = doc.data();
            
            const catLower = project.category.toLowerCase();
            // Mantener lógica de filtrado interno para asegurar que solo aparezca software
            if (catLower.includes('seguridad') || catLower.includes('vigilancia') || catLower.includes('acceso') || catLower.includes('alarmas')) {
                return;
            }

            const card = `
                <div class="col-lg-4 col-md-6 project-item">
                    <div class="project-card">
                        <div class="project-image">
                            <span class="category-badge">${project.category}</span>
                            <img src="${project.image}" alt="${project.title}" onerror="this.src='https://via.placeholder.com/600x400?text=MCV+Portfolio'"/>
                            <div class="project-overlay">
                                <div class="view-project-btn">
                                    <i class="bi bi-code-slash"></i>
                                </div>
                            </div>
                        </div>
                        <div class="project-content">
                            <h5 class="fw-bold">${project.title}</h5>
                            <p class="text-muted small" style="display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; height: 4.8em;">
                                ${project.description}
                            </p>
                            <div class="text-end mt-2">
                                <span class="text-muted x-small">${project.date || ''}</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            projectsGrid.innerHTML += card;
        });

    } catch (error) {
        console.error("Error loading projects:", error);
        projectsGrid.innerHTML = `
            <div class="col-12 text-center py-5 text-danger">
                <p>Error al cargar los proyectos. Por favor, intenta más tarde.</p>
            </div>
        `;
    }
}
