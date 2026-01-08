// Import functions from SDKs
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import { getFirestore, collection, getDocs, addDoc } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

// TODO: Replace with your actual Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyDyVVtcQ8d4GCO9ukRxAWq5RERbGis8lms",
  authDomain: "mcv-website-2025.firebaseapp.com",
  projectId: "mcv-website-2025",
  storageBucket: "mcv-website-2025.firebasestorage.app",
  messagingSenderId: "195733904268",
  appId: "1:195733904268:web:ac0de4fb81803d55b754a9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db, signInWithEmailAndPassword, signOut, onAuthStateChanged, collection, getDocs, addDoc };
