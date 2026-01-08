import { auth } from '../../js/firebase.js';
import { updateProfile, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import { checkAuthState, logoutAdmin } from '../../js/auth.js';

// Verify Auth
checkAuthState();

document.addEventListener('DOMContentLoaded', async () => {
    // Logout Logic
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

    // Load User Data - Improved Logic
    const loadUserData = (user) => {
        if (user) {
            console.log("Loading user data:", user.email);
            const nameInput = document.getElementById('displayName');
            const emailInput = document.getElementById('displayEmail');
            
            if (nameInput) nameInput.value = user.displayName || '';
            if (emailInput) emailInput.value = user.email || '';
        }
    };

    // Check immediately if already available
    if (auth.currentUser) {
        loadUserData(auth.currentUser);
    }

    // Also listen for changes (handles refresh/initial load)
    auth.onAuthStateChanged((user) => {
        loadUserData(user);
    });

    // Handle Profile Update
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const displayName = document.getElementById('displayName').value.trim();
            const user = auth.currentUser;

            if (!user) return;

            try {
                await updateProfile(user, {
                    displayName: displayName
                });

                Swal.fire({
                    icon: 'success',
                    title: 'Perfil Actualizado',
                    text: 'Tu nombre visible ha sido cambiado exitosamente.',
                    confirmButtonColor: '#0A2463'
                });

            } catch (error) {
                console.error("Error updating profile:", error);
                Swal.fire('Error', 'No se pudo actualizar el perfil.', 'error');
            }
        });
    }

    // Handle Password Update
    const passwordForm = document.getElementById('passwordForm');
    if (passwordForm) {
        passwordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const newPassword = document.getElementById('newPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const user = auth.currentUser;

            if (!user) return;

            if (newPassword !== confirmPassword) {
                Swal.fire('Error', 'Las contraseñas no coinciden.', 'error');
                return;
            }

            if (newPassword.length < 6) {
                Swal.fire('Error', 'La contraseña debe tener al menos 6 caracteres.', 'error');
                return;
            }

            try {
                await updatePassword(user, newPassword);

                await Swal.fire({
                    icon: 'success',
                    title: 'Contraseña Actualizada',
                    text: 'Tu contraseña ha sido cambiada. Por favor inicia sesión nuevamente.',
                    confirmButtonColor: '#0A2463'
                });

                await logoutAdmin();

            } catch (error) {
                console.error("Error updating password:", error);
                if (error.code === 'auth/requires-recent-login') {
                    Swal.fire('Seguridad', 'Para cambiar tu contraseña, por favor cierra sesión e inicia nuevamente para verificar tu identidad.', 'warning');
                } else {
                    Swal.fire('Error', 'No se pudo cambiar la contraseña: ' + error.message, 'error');
                }
            }
        });
    }
});
