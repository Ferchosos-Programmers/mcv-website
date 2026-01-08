import { loginAdmin } from './auth.js';

// Logic to handle the modal login
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('navbarLoginForm');
    const errorMsg = document.getElementById('navbarLoginError');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('navEmail').value;
            const password = document.getElementById('navPassword').value;
            const btn = loginForm.querySelector('button[type="submit"]');
            
            // UI Loading
            const originalText = btn.innerHTML;
            btn.innerHTML = '<div class="spinner-border spinner-border-sm" role="status"></div>';
            btn.disabled = true;
            errorMsg.classList.add('d-none');

            try {
                const user = await loginAdmin(email, password);
                
                // Success Alert
                await Swal.fire({
                    title: '¡Bienvenido!',
                    text: 'Iniciando sesión en el panel administrativo...',
                    icon: 'success',
                    timer: 1500,
                    showConfirmButton: false,
                    confirmButtonColor: '#0A2463',
                    iconColor: '#D4AF37'
                });

                window.location.href = "admin/dashboard.html";
            } catch (error) {
                console.error("Modal login error:", error);
                
                // Error Alert
                Swal.fire({
                    title: 'Error de Acceso',
                    text: 'Las credenciales proporcionadas son incorrectas.',
                    icon: 'error',
                    confirmButtonText: 'Intentar de nuevo',
                    confirmButtonColor: '#dc3545',
                    background: '#fff',
                    customClass: {
                        popup: 'rounded-4'
                    }
                });

                btn.innerHTML = originalText;
                btn.disabled = false;
            }
        });
    }
});
