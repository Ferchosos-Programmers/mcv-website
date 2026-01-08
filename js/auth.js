import { auth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from './firebase.js';

// Admin Login
export async function loginAdmin(email, password) {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        // In a real app, you would check if this user has 'admin' role in Firestore
        console.log("Admin logged in:", user.email);
        return user;
    } catch (error) {
        console.error("Login failed:", error.message);
        throw error;
    }
}

// Admin Logout
export async function logoutAdmin() {
    try {
        await signOut(auth);
        console.log("Admin logged out");
        // Redirect to the main website index
        // We assume this is called from /admin/, so we go up one level. 
        // If called from root, we might need absolute path. Using absolute relative to root is safer if possible, 
        // but "../index.html" works for admin pages.
        // Let's use a smarter check or just absolute path if on server. 
        window.location.href = "../index.html"; 
    } catch (error) {
        console.error("Logout failed:", error.message);
        throw error;
    }
}

// Check Auth State
export function checkAuthState() {
    onAuthStateChanged(auth, (user) => {
        const path = window.location.pathname;
        const isAdminPage = path.includes("/admin/") && !path.includes("login.html");
        
        if (user) {
            console.log("User is authenticated:", user.email);
            // If on login page, redirect to dashboard
            if (path.includes("login.html") || path.includes("/admin/login.html")) {
                window.location.href = "dashboard.html";
            }
        } else {
            console.log("No user authenticated");
            // ONLY redirect to login if we are trying to access a protected admin page
            if (isAdminPage) {
                // If we are in /admin/ subfolder, we can just go to login.html in the same folder (or ../admin/login.html)
                // Assuming we are in /admin/dashboard.html, "login.html" is correct.
                window.location.href = "login.html";
            }
        }
    });
}
