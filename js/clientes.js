// Import Firebase
import { db } from './firebase.js';
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', async function() {
  // 1. Initialize Animations
  setupAnimations();
  
  // 2. Load Clients from Firebase
  await loadClients();
});

async function loadClients() {
  const clientsGrid = document.getElementById('clientsGrid');
  if (!clientsGrid) return;

  try {
    const querySnapshot = await getDocs(collection(db, "clientes"));
    
    clientsGrid.innerHTML = ''; 

    if (querySnapshot.empty) {
        return;
    }

    querySnapshot.forEach((doc) => {
        const client = doc.data();
        if (client.status === 'Activo') {
             const clientCard = `
                <div class="col-lg-3 col-md-4 col-sm-6">
                    <div class="client-premium-card">
                        <div class="client-logo-wrapper">
                            <img
                                src="${client.logo}"
                                alt="${client.name}"
                                title="${client.name}"
                                onerror="this.src='https://via.placeholder.com/200x120?text=${encodeURIComponent(client.name)}'"
                            />
                        </div>
                        <div class="client-info">
                            <h5 class="client-name">${client.name}</h5>
                        </div>
                        <div class="card-glow"></div>
                    </div>
                </div>
            `;
            clientsGrid.innerHTML += clientCard;
        }
    });

  } catch (error) {
    console.error("Error loading clients:", error);
  }
}

function setupAnimations() {
  const counters = document.querySelectorAll('.counter');
  const speed = 200; 

  const animateCounter = (counter) => {
    const target = +counter.getAttribute('data-target');
    const increment = target / speed;

    const updateCount = () => {
      const count = +counter.innerText;

      if (count < target) {
        counter.innerText = Math.ceil(count + increment);
        setTimeout(updateCount, 10);
      } else {
        counter.innerText = target;
      }
    };

    updateCount();
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(counter => {
    observer.observe(counter);
  });
}
