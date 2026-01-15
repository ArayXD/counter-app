// app.js
import { auth, db } from './firebase-config.js';
import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut,
    onAuthStateChanged 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { 
    doc, 
    getDoc, 
    setDoc, 
    onSnapshot 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// DOM Elements
const authScreen = document.getElementById('auth-screen');
const counterScreen = document.getElementById('counter-screen');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const authBtn = document.getElementById('auth-btn');
const toggleBtn = document.getElementById('toggle-btn');
const authError = document.getElementById('auth-error');
const authSubtitle = document.getElementById('auth-subtitle');
const logoutBtn = document.getElementById('logout-btn');
const userEmailSpan = document.getElementById('user-email');
const countDisplay = document.getElementById('count');
const progressFill = document.getElementById('progress-fill');
const celebrationModal = document.getElementById('celebration-modal');
const counterBtns = document.querySelectorAll('.counter-btn');
const clearBtn = document.getElementById('clear-btn');

// State
let isLoginMode = true;
let currentUser = null;
let currentCount = 0;
let unsubscribe = null;

// Auth Mode Toggle
toggleBtn.addEventListener('click', () => {
    isLoginMode = !isLoginMode;
    authBtn.textContent = isLoginMode ? 'Login' : 'Sign Up';
    authSubtitle.textContent = isLoginMode ? 'Login to your account' : 'Create a new account';
    toggleBtn.textContent = isLoginMode ? "Don't have an account? Sign up" : 'Already have an account? Login';
    authError.textContent = '';
});

// Auth Button Handler
authBtn.addEventListener('click', async () => {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    
    if (!email || !password) {
        authError.textContent = 'Please enter email and password';
        return;
    }
    
    try {
        authBtn.disabled = true;
        authError.textContent = '';
        
        if (isLoginMode) {
            await signInWithEmailAndPassword(auth, email, password);
        } else {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            // Initialize user's counter in Firestore
            await setDoc(doc(db, 'users', userCredential.user.uid), {
                email: email,
                count: 0,
                createdAt: new Date()
            });
        }
    } catch (error) {
        console.error('Auth error:', error);
        if (error.code === 'auth/email-already-in-use') {
            authError.textContent = 'Email already in use';
        } else if (error.code === 'auth/invalid-email') {
            authError.textContent = 'Invalid email address';
        } else if (error.code === 'auth/weak-password') {
            authError.textContent = 'Password should be at least 6 characters';
        } else if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
            authError.textContent = 'Invalid email or password';
        } else {
            authError.textContent = 'An error occurred. Please try again.';
        }
    } finally {
        authBtn.disabled = false;
    }
});

// Enter key support
emailInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') authBtn.click();
});
passwordInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') authBtn.click();
});

// Logout Handler
logoutBtn.addEventListener('click', async () => {
    try {
        await signOut(auth);
    } catch (error) {
        console.error('Logout error:', error);
    }
});

// Counter Button Handlers
counterBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
        // Skip the clear button as it has its own handler
        if (btn.id === 'clear-btn') return;
        
        const value = parseInt(btn.dataset.value);
        const newCount = Math.max(0, currentCount + value); // Prevent negative counts
        
        if (newCount >= 500) {
            await updateCount(500);
            handleGoalReached();
        } else {
            await updateCount(newCount);
        }
    });
});

// Clear Button Handler
clearBtn.addEventListener('click', async () => {
    if (confirm('Are you sure you want to reset your counter to 0?')) {
        await updateCount(0);
    }
});

// Update count in Firestore
async function updateCount(newCount) {
    if (!currentUser) return;
    
    try {
        await setDoc(doc(db, 'users', currentUser.uid), {
            count: newCount
        }, { merge: true });
    } catch (error) {
        console.error('Error updating count:', error);
    }
}

// Handle goal reached
function handleGoalReached() {
    celebrationModal.classList.remove('hidden');
    
    // Vibrate if supported
    if (navigator.vibrate) {
        navigator.vibrate([200, 100, 200, 100, 200]);
    }
    
    // Reset after 3 seconds
    setTimeout(async () => {
        celebrationModal.classList.add('hidden');
        await updateCount(0);
    }, 3000);
}

// Update UI with count
function updateCountDisplay(count) {
    currentCount = count;
    countDisplay.textContent = count;
    const progress = Math.min((count / 500) * 100, 100);
    progressFill.style.width = `${progress}%`;
}

// Auth State Observer
onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUser = user;
        userEmailSpan.textContent = user.email;
        
        // Switch to counter screen
        authScreen.classList.add('hidden');
        counterScreen.classList.remove('hidden');
        
        // Listen to real-time count updates
        const userDocRef = doc(db, 'users', user.uid);
        
        // Check if user document exists, create if not
        const docSnap = await getDoc(userDocRef);
        if (!docSnap.exists()) {
            await setDoc(userDocRef, {
                email: user.email,
                count: 0,
                createdAt: new Date()
            });
        }
        
        // Subscribe to real-time updates
        unsubscribe = onSnapshot(userDocRef, (doc) => {
            if (doc.exists()) {
                const data = doc.data();
                updateCountDisplay(data.count || 0);
            }
        });
        
        // Clear auth inputs
        emailInput.value = '';
        passwordInput.value = '';
        authError.textContent = '';
    } else {
        currentUser = null;
        
        // Unsubscribe from real-time updates
        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
        
        // Switch to auth screen
        counterScreen.classList.add('hidden');
        authScreen.classList.remove('hidden');
        
        // Reset counter display
        updateCountDisplay(0);
    }
});