import { db } from './firebase.js';
import { collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

// Pricing functionality
document.addEventListener('DOMContentLoaded', async () => {
    // Load Plans (Data)
    await loadPlans();
});

/**
 * Loads plans from Firestore and renders them
 */
async function loadPlans() {
    console.log("Starting loadPlans...");
    const softwareContainer = document.getElementById('software-plans-container');

    try {
        console.log("Querying firestore...");
        const q = query(collection(db, "planes"), orderBy("price", "asc"));
        const querySnapshot = await getDocs(q);
        console.log("Snapshot size:", querySnapshot.size);

        // Clear Loading Spinners
        if(softwareContainer) softwareContainer.innerHTML = '';

        if (querySnapshot.empty) {
            console.warn("No plans found in Firestore.");
            const emptyMsg = `<div class="col-12 text-center text-muted">No hay planes disponibles por el momento.</div>`;
            if(softwareContainer) softwareContainer.innerHTML = emptyMsg;
            return;
        }

        let softwareCount = 0;

        querySnapshot.forEach((doc) => {
            const plan = doc.data();
            console.log("Processing plan:", plan);

            if (plan.category === 'software' && softwareContainer) {
                const cardHtml = createPlanCard(plan);
                softwareContainer.innerHTML += cardHtml;
                softwareCount++;
            }
        });

        console.log(`Rendered: ${softwareCount} software plans.`);

    } catch (error) {
        console.error("Error loading plans:", error);
        // Fallback for user view
        const errorMsg = `<div class="col-12 text-center text-danger">
            <i class="bi bi-exclamation-triangle"></i> Error al cargar planes.
            <br><small class="text-muted">${error.message}</small>
        </div>`;
        if(softwareContainer) softwareContainer.innerHTML = errorMsg;
    }
}

function createPlanCard(plan) {
    const isFeatured = plan.featured;
    
    // 1. Contextual Icon based on name
    let planIcon = 'bi-rocket-takeoff'; // Default
    const nameLower = plan.name.toLowerCase();
    if(nameLower.includes('básico') || nameLower.includes('basic')) planIcon = 'bi-rocket-takeoff';
    if(nameLower.includes('pro') || nameLower.includes('profesional')) planIcon = 'bi-lightning-charge';
    if(nameLower.includes('empresa') || nameLower.includes('business')) planIcon = 'bi-briefcase';
    if(nameLower.includes('premium') || nameLower.includes('gold')) planIcon = 'bi-crown';

    // 2. Parse features
    let featuresList = [];
    if (Array.isArray(plan.features)) {
        featuresList = plan.features;
    } else if (typeof plan.features === 'string') {
        featuresList = plan.features.split('\n');
    }

    const featuresHtml = featuresList.map(feature => {
        const isExcluded = feature.startsWith('*');
        const text = isExcluded ? feature.substring(1).trim() : feature;
        const iconClass = isExcluded ? 'bi-x-circle' : 'bi-check-circle-fill';
        const liClass = isExcluded ? 'disabled-feature' : 'included-feature';
        
        return `<li class="${liClass}"><i class="bi ${iconClass}"></i> <span>${text}</span></li>`;
    }).join('');

    const cardClass = isFeatured ? 'pricing-card featured' : 'pricing-card';
    const badgeHtml = isFeatured ? '<div class="plan-label">MEJOR VALOR</div>' : '';
    const btnClass = isFeatured ? 'btn-premium-gold' : 'btn-outline-modern';

    // Formatting price with comma
    const formattedPrice = plan.price.toLocaleString();

    return `
        <div class="col-lg-4">
            <div class="${cardClass}">
                ${badgeHtml}
                <div class="pricing-header-modern">
                    <div class="header-icon-box">
                        <i class="bi ${planIcon}"></i>
                    </div>
                    <h3 class="plan-name">${plan.name}</h3>
                    <div class="price-box">
                        <span class="currency">${plan.currency || '$'}</span>
                        <span class="amount">${formattedPrice}</span>
                        <span class="period">${plan.period || ''}</span>
                    </div>
                </div>
                <div class="pricing-body-modern">
                    <ul class="premium-features">
                        ${featuresHtml}
                    </ul>
                    <div class="mt-auto px-2">
                        <a href="contacto.html" class="btn ${btnClass} w-100">Solicitar Ahora</a>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Add CSS animation
const style = document.createElement('style');
style.textContent = `
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;
document.head.appendChild(style);
