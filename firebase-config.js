
// firebase-config.js
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyB4humLFzFOfa38QRjkNLymhJWowtkxXTA",
  authDomain: "counter-app-34c9f.firebaseapp.com",
  projectId: "counter-app-34c9f",
  storageBucket: "counter-app-34c9f.firebasestorage.app",
  messagingSenderId: "808447326241",
  appId: "1:808447326241:web:6a117077e9e85c94efcb60",
  measurementId: "G-Z5ZLEWPZ73"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);