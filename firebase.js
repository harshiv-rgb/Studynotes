// Firebase web configuration for the Study Notes project.
// Firebase web config is designed to be included in client apps.
// Protect your data with Firestore Security Rules and authorized domains.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAmFvK2e6VETehNrHlm5nkzePrB0Ehj-40",
  authDomain: "studynotes-9cd84.firebaseapp.com",
  projectId: "studynotes-9cd84",
  storageBucket: "studynotes-9cd84.firebasestorage.app",
  messagingSenderId: "1083129093209",
  appId: "1:1083129093209:web:9612df135afa8f7f892548",
  measurementId: "G-97X4BVF3NE"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
