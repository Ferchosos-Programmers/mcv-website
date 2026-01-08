import { db } from './firebase.js';
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

// Contact form validation and submission
document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('contactForm');

  if (form) {
    form.addEventListener('submit', async function(e) {
      e.preventDefault();

      // Get form values
      const nombre = document.getElementById('nombre').value.trim();
      const email = document.getElementById('email').value.trim();
      const telefono = document.getElementById('telefono').value.trim();
      const servicio = document.getElementById('servicio').value;
      const mensaje = document.getElementById('mensaje').value.trim();

      // Validate form
      let isValid = true;

      // Reset validation states
      form.querySelectorAll('.form-control, .form-select').forEach(field => {
        field.classList.remove('is-invalid', 'is-valid');
      });

      // Validate nombre
      if (nombre.length < 3) {
        document.getElementById('nombre').classList.add('is-invalid');
        isValid = false;
      } else {
        document.getElementById('nombre').classList.add('is-valid');
      }

      // Validate email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        document.getElementById('email').classList.add('is-invalid');
        isValid = false;
      } else {
        document.getElementById('email').classList.add('is-valid');
      }

      // Validate telefono
      if (telefono.length < 10) {
        document.getElementById('telefono').classList.add('is-invalid');
        isValid = false;
      } else {
        document.getElementById('telefono').classList.add('is-valid');
      }

      // Validate servicio
      if (!servicio) {
        document.getElementById('servicio').classList.add('is-invalid');
        isValid = false;
      } else {
        document.getElementById('servicio').classList.add('is-valid');
      }

      // Validate mensaje
      if (mensaje.length < 10) {
        document.getElementById('mensaje').classList.add('is-invalid');
        isValid = false;
      } else {
        document.getElementById('mensaje').classList.add('is-valid');
      }

      // If form is valid, submit
      if (isValid) {
        
        // Show Loading
        Swal.fire({
          title: 'Enviando...',
          text: 'Por favor espera mientras enviamos tu mensaje.',
          didOpen: () => {
             Swal.showLoading();
          },
          allowOutsideClick: false
        });

        try {
            // 1. Save to Firebase
            await addDoc(collection(db, "mensajes"), {
                nombre,
                email,
                telefono,
                servicio,
                mensaje,
                createdAt: serverTimestamp(),
                read: false
            });

            // 2. Send Email via FormSubmit (AJAX)
            await fetch("https://formsubmit.co/ajax/mcv.sge@gmail.com", {
                method: "POST",
                headers: { 
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    _subject: `Nuevo Mensaje de Contacto - MCV Website`,
                    nombre: nombre,
                    email: email,
                    telefono: telefono,
                    servicio: servicio,
                    mensaje: mensaje,
                    _template: "table",
                    _cc: "mcv.backup@gmail.com" // Backup/Carbon Copy for internal tracking.
                })
            });

            // Success Message
            Swal.fire({
            title: '¡Mensaje Enviado!',
            text: 'Gracias por contactarnos. Nuestro equipo te responderá a la brevedad posible.',
            icon: 'success',
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#0A2463', // MCV Primary Blue
            background: '#fff',
            iconColor: '#D4AF37', // MCV Gold
            customClass: {
                title: 'font-times fw-bold',
                popup: 'rounded-4 shadow-lg'
            }
            });
            
            // Reset form
            form.reset();
            form.querySelectorAll('.form-control, .form-select').forEach(field => {
            field.classList.remove('is-valid');
            });

        } catch (error) {
            console.error("Error sending message:", error);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'Hubo un problema al enviar tu mensaje. Por favor intenta nuevamente o contáctanos por WhatsApp.',
                confirmButtonColor: '#d33'
            });
        }
      }
    });

    // Real-time validation
    const inputs = form.querySelectorAll('.form-control, .form-select');
    inputs.forEach(input => {
      input.addEventListener('blur', function() {
        if (this.value.trim()) {
          this.classList.remove('is-invalid');
          this.classList.add('is-valid');
        }
      });
    });
  }
});
