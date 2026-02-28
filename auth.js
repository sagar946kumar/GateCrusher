// ═══════════════════════════════════════════════════════════════
// GATECRUSHER — FIREBASE AUTHENTICATION MODULE
// ═══════════════════════════════════════════════════════════════

// ╔═══════════════════════════════════════════════════════════════╗
// ║  🔧 FIREBASE CONFIG — REPLACE WITH YOUR VALUES              ║
// ║  Go to: Firebase Console → Project Settings → Your apps     ║
// ║  Copy the config object and paste below                     ║
// ╚═══════════════════════════════════════════════════════════════╝
const firebaseConfig = {
    apiKey: "AIzaSyD_eM4YdvKmUjdsKAesGqHmAzMvlHalLSg",
    authDomain: "gatecrusher-16db4.firebaseapp.com",
    projectId: "gatecrusher-16db4",
    storageBucket: "gatecrusher-16db4.firebasestorage.app",
    messagingSenderId: "510810642027",
    appId: "1:510810642027:web:c0e2b3f47599f40702c32e",
    measurementId: "G-9SNG6BT5BW"
};

// ═══════════════════════════════════════════════════════════════
// INITIALIZE FIREBASE
// ═══════════════════════════════════════════════════════════════
let auth, db, googleProvider;
let MOCK_MODE = false;

try {
    if (typeof firebase !== 'undefined') {
        firebase.initializeApp(firebaseConfig);
        auth = firebase.auth();
        db = firebase.firestore && firebase.firestore();
        googleProvider = new firebase.auth.GoogleAuthProvider();
        googleProvider.setCustomParameters({ prompt: 'select_account' });
        console.log('✅ Firebase initialized');
    } else {
        throw new Error('Firebase SDK not loaded');
    }
} catch (e) {
    console.warn('⚠️ auth.js: Firebase initialization failed. Switching to MOCK_MODE.', e.message);
    MOCK_MODE = true;
}

// ═══════════════════════════════════════════════════════════════
// GOOGLE SIGN-IN
// ═══════════════════════════════════════════════════════════════
async function signInWithGoogle() {
    if (MOCK_MODE) {
        return mockLogin("Google User", "google-user@example.com");
    }
    try {
        const result = await auth.signInWithPopup(googleProvider);
        const user = result.user;
        // ...

        // Store user info in localStorage for quick access
        const userData = {
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
            initials: getInitials(user.displayName)
        };
        localStorage.setItem('gatecrusher_user', JSON.stringify(userData));

        console.log('✅ Signed in:', user.displayName);
        // Redirect to dashboard
        window.location.href = 'dashboard.html';
        return user;

    } catch (error) {
        console.error('❌ Sign-in error:', error);

        // Handle specific errors
        if (error.code === 'auth/popup-closed-by-user') {
            showAuthError('Sign-in cancelled. Please try again.');
        } else if (error.code === 'auth/network-request-failed') {
            showAuthError('Network error. Please check your connection.');
        } else if (error.code === 'auth/popup-blocked') {
            showAuthError('Pop-up blocked. Please allow pop-ups for this site.');
        } else {
            showAuthError(`Sign-in failed (${error.code}). ${error.message}`);
        }
        return null;
    }
}

// ═══════════════════════════════════════════════════════════════
// EMAIL/PASSWORD SIGN-UP
// ═══════════════════════════════════════════════════════════════
async function signUpWithEmail(name, email, password) {
    if (MOCK_MODE || email === 'demo@gatecrusher.com') {
        return mockLogin(name || "Demo User", email);
    }
    try {
        const result = await auth.createUserWithEmailAndPassword(email, password);
        // ...
        const user = result.user;

        // Update display name
        await user.updateProfile({
            displayName: name
        });

        // Store user info
        const userData = {
            uid: user.uid,
            displayName: name,
            email: user.email,
            photoURL: null,
            initials: getInitials(name)
        };
        localStorage.setItem('gatecrusher_user', JSON.stringify(userData));

        console.log('✅ Account created:', name);
        window.location.href = 'dashboard.html';
        return user;

    } catch (error) {
        console.error('❌ Sign-up error:', error);

        if (error.code === 'auth/email-already-in-use') {
            showAuthError('This email is already registered. Try logging in.');
        } else if (error.code === 'auth/weak-password') {
            showAuthError('Password must be at least 6 characters.');
        } else if (error.code === 'auth/invalid-email') {
            showAuthError('Please enter a valid email address.');
        } else {
            showAuthError('Sign-up failed. Please try again.');
        }
        return null;
    }
}

// ═══════════════════════════════════════════════════════════════
// EMAIL/PASSWORD LOGIN
// ═══════════════════════════════════════════════════════════════
async function loginWithEmail(email, password) {
    // Special bypass for demo
    if (email === 'demo@gatecrusher.com' || MOCK_MODE) {
        console.log('💡 Using Demo/Mock Login');
        return mockLogin("Demo User", email);
    }

    try {
        const result = await auth.signInWithEmailAndPassword(email, password);
        const user = result.user;

        // Store user info
        const userData = {
            uid: user.uid,
            displayName: user.displayName || email.split('@')[0],
            email: user.email,
            photoURL: user.photoURL,
            initials: getInitials(user.displayName || email.split('@')[0])
        };
        localStorage.setItem('gatecrusher_user', JSON.stringify(userData));

        console.log('✅ Logged in:', user.displayName || user.email);
        window.location.href = 'dashboard.html';
        return user;

    } catch (error) {
        console.error('❌ Login error:', error);

        if (error.code === 'auth/user-not-found') {
            showAuthError('No account found. Try "demo@gatecrusher.com" to test.');
        } else if (error.code === 'auth/wrong-password') {
            showAuthError('Incorrect password. Try "demo@gatecrusher.com" (pass: any).');
        } else if (error.code === 'auth/invalid-email') {
            showAuthError('Please enter a valid email address.');
        } else {
            showAuthError(`Login failed: ${error.message}`);
        }
        return null;
    }
}

// ═══════════════════════════════════════════════════════════════
// MOCK LOGIN HELPER
// ═══════════════════════════════════════════════════════════════
function mockLogin(name, email) {
    const userData = {
        uid: 'mock-' + Date.now(),
        displayName: name,
        email: email,
        photoURL: null,
        initials: getInitials(name)
    };
    localStorage.setItem('gatecrusher_user', JSON.stringify(userData));
    localStorage.setItem('gatecrusher_mock', 'true');
    console.log('✅ Mock Logged in:', name);
    setTimeout(() => window.location.href = 'dashboard.html', 500);
    return userData;
}

// ═══════════════════════════════════════════════════════════════
// PASSWORD RESET
// ═══════════════════════════════════════════════════════════════
async function resetPassword(email) {
    try {
        await auth.sendPasswordResetEmail(email);
        return { success: true, message: 'Password reset email sent! Check your inbox.' };
    } catch (error) {
        console.error('❌ Password reset error:', error);
        if (error.code === 'auth/user-not-found') {
            return { success: false, message: 'No account found with this email.' };
        }
        return { success: false, message: 'Failed to send reset email. Try again.' };
    }
}

// ═══════════════════════════════════════════════════════════════
// SIGN OUT
// ═══════════════════════════════════════════════════════════════
async function signOutUser() {
    try {
        await auth.signOut();
        localStorage.removeItem('gatecrusher_user');
        console.log('✅ Signed out');
        window.location.href = 'index.html';
    } catch (error) {
        console.error('❌ Sign-out error:', error);
    }
}

// ═══════════════════════════════════════════════════════════════
// PHONE AUTHENTICATION (Mobile Login)
// ═══════════════════════════════════════════════════════════════
let confirmationResult;

// Initialize Recaptcha
function initRecaptcha() {
    if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier('recaptcha-container', {
            'size': 'invisible',
            'callback': (response) => {
                // reCAPTCHA solved, allow signInWithPhoneNumber.
            }
        });
    }
}

async function signInWithPhone(phoneNumber) {
    try {
        initRecaptcha();
        const appVerifier = window.recaptchaVerifier;
        confirmationResult = await auth.signInWithPhoneNumber(phoneNumber, appVerifier);
        return { success: true };
    } catch (error) {
        console.error('❌ Phone sign-in error:', error);
        if (error.code === 'auth/invalid-phone-number') {
            showAuthError('Invalid phone number format. Please use +[code][number]');
        } else if (error.code === 'auth/too-many-requests') {
            showAuthError('Too many requests. Please try again later.');
        } else {
            showAuthError('Failed to send OTP. Please try again.');
        }
        return { success: false, error: error.code };
    }
}

async function verifyOTP(otp) {
    try {
        if (!confirmationResult) {
            showAuthError('Session expired. Please request a new OTP.');
            return null;
        }
        const result = await confirmationResult.confirm(otp);
        const user = result.user;

        // Store user info
        const userData = {
            uid: user.uid,
            displayName: user.displayName || 'User',
            email: user.email || user.phoneNumber,
            photoURL: user.photoURL,
            initials: getInitials(user.displayName || 'U')
        };
        localStorage.setItem('gatecrusher_user', JSON.stringify(userData));

        console.log('✅ Phone verified:', user.uid);
        window.location.href = 'dashboard.html';
        return user;
    } catch (error) {
        console.error('❌ OTP verification error:', error);
        if (error.code === 'auth/invalid-verification-code') {
            showAuthError('Invalid OTP. Please check and try again.');
        } else {
            showAuthError('Verification failed. Try again.');
        }
        return null;
    }
}

// ═══════════════════════════════════════════════════════════════
// AUTH STATE OBSERVER
// ═══════════════════════════════════════════════════════════════
function onAuthStateChange(callback) {
    // If we're in Mock Mode, we rely on LocalStorage
    if (localStorage.getItem('gatecrusher_mock') === 'true' || MOCK_MODE) {
        const user = getStoredUser();
        if (callback) callback(user, !!user);
        return;
    }

    if (!auth) {
        const user = getStoredUser();
        if (callback) callback(user, !!user);
        return;
    }

    auth.onAuthStateChanged((user) => {
        if (user) {
            const userData = {
                uid: user.uid,
                displayName: user.displayName || user.email.split('@')[0],
                email: user.email,
                photoURL: user.photoURL,
                initials: getInitials(user.displayName || user.email.split('@')[0])
            };
            localStorage.setItem('gatecrusher_user', JSON.stringify(userData));
            if (callback) callback(userData, true);
        } else {
            localStorage.removeItem('gatecrusher_user');
            if (callback) callback(null, false);
        }
    });
}

// ═══════════════════════════════════════════════════════════════
// AUTH GUARDS
// ═══════════════════════════════════════════════════════════════

// Protect a page — redirect to login if not authenticated
function requireAuth() {
    onAuthStateChange((user, isLoggedIn) => {
        if (!isLoggedIn) {
            window.location.href = 'login.html';
        }
    });
}

// Redirect away from login page if already authenticated
function redirectIfLoggedIn() {
    onAuthStateChange((user, isLoggedIn) => {
        if (isLoggedIn) {
            window.location.href = 'dashboard.html';
        }
    });
}

// ═══════════════════════════════════════════════════════════════
// UI HELPERS
// ═══════════════════════════════════════════════════════════════

// Get initials from full name
function getInitials(name) {
    if (!name) return '??';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
}

// Get stored user data (quick, no async)
function getStoredUser() {
    const data = localStorage.getItem('gatecrusher_user');
    return data ? JSON.parse(data) : null;
}

// Show auth error message on the login page
function showAuthError(message) {
    // Remove any existing error
    const existing = document.querySelector('.auth-error');
    if (existing) existing.remove();

    // Create error element
    const errorEl = document.createElement('div');
    errorEl.className = 'auth-error';
    errorEl.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="7" stroke="#FF6B6B" stroke-width="1.5"/>
            <path d="M8 5v3M8 10v.5" stroke="#FF6B6B" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <span>${message}</span>
    `;

    // Insert before the first form
    const form = document.querySelector('.auth-form:not(.auth-form-hidden)');
    if (form) {
        form.insertBefore(errorEl, form.firstChild);
    }

    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (errorEl.parentNode) {
            errorEl.style.opacity = '0';
            errorEl.style.transform = 'translateY(-10px)';
            setTimeout(() => errorEl.remove(), 300);
        }
    }, 5000);
}

// Show success message
function showAuthSuccess(message) {
    const existing = document.querySelector('.auth-success');
    if (existing) existing.remove();

    const successEl = document.createElement('div');
    successEl.className = 'auth-success';
    successEl.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="7" stroke="#9DFF00" stroke-width="1.5"/>
            <path d="M5 8.5l2 2 4-4" stroke="#9DFF00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>${message}</span>
    `;

    const form = document.querySelector('.auth-form:not(.auth-form-hidden)');
    if (form) {
        form.insertBefore(successEl, form.firstChild);
    }

    setTimeout(() => {
        if (successEl.parentNode) {
            successEl.style.opacity = '0';
            successEl.style.transform = 'translateY(-10px)';
            setTimeout(() => successEl.remove(), 300);
        }
    }, 5000);
}

// Update navbar UI based on auth state (for landing page)
function updateNavForAuth() {
    const user = getStoredUser();
    const navActions = document.querySelector('.nav-actions');

    if (user && navActions) {
        navActions.innerHTML = `
            <a href="dashboard.html" class="btn btn-ghost">Dashboard</a>
            <div class="user-profile" id="userProfileNav">
                ${user.photoURL
                ? `<img src="${user.photoURL}" alt="${user.displayName}" class="user-avatar-img" referrerpolicy="no-referrer">`
                : `<div class="user-avatar">${user.initials}</div>`
            }
                <span class="user-name">${user.displayName.split(' ')[0]}</span>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M4 6l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </div>
        `;

        const profileTrigger = document.getElementById('userProfileNav');
        setupProfileDropdown(profileTrigger);
    }
}

// Update dashboard navbar with user info
function updateDashboardNav() {
    const user = getStoredUser();
    const userProfile = document.getElementById('userProfile');
    const dashTitle = document.querySelector('.dash-title');

    if (user && userProfile) {
        userProfile.innerHTML = `
            ${user.photoURL
                ? `<img src="${user.photoURL}" alt="${user.displayName}" class="user-avatar-img" referrerpolicy="no-referrer">`
                : `<div class="user-avatar">${user.initials}</div>`
            }
            <span class="user-name">${user.displayName.split(' ')[0]}</span>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M4 6l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        `;

        setupProfileDropdown(userProfile);

        // Update welcome message
        if (dashTitle) {
            const firstName = user.displayName.split(' ')[0];
            dashTitle.innerHTML = `Welcome back, <span class="text-gradient">${firstName}</span> 👋`;
        }
    }
}

// Helper to setup the profile dropdown on any profile element
function setupProfileDropdown(triggerEl) {
    const user = getStoredUser();
    if (!triggerEl || !user) return;

    triggerEl.style.position = 'relative';
    triggerEl.onclick = (e) => {
        e.stopPropagation();
        let dropdown = document.getElementById('profileDropdown');
        if (dropdown) {
            dropdown.classList.toggle('show');
        }
    };

    // Create dropdown if not exists
    if (!document.getElementById('profileDropdown')) {
        const dropdown = document.createElement('div');
        dropdown.id = 'profileDropdown';
        dropdown.className = 'profile-dropdown';
        dropdown.innerHTML = `
            <div class="dropdown-user-info">
                <div class="dropdown-name">${user.displayName}</div>
                <div class="dropdown-email">${user.email}</div>
            </div>
            <div class="dropdown-divider"></div>
            <button class="dropdown-item" onclick="signOutUser()">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 14H3.33A1.33 1.33 0 012 12.67V3.33A1.33 1.33 0 013.33 2H6M10.67 11.33L14 8l-3.33-3.33M14 8H6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                Sign Out
            </button>
        `;
        triggerEl.parentElement.appendChild(dropdown);
    }
}

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('profileDropdown');
    const profile = document.getElementById('userProfile');
    if (dropdown && profile && !profile.contains(e.target)) {
        dropdown.classList.remove('show');
    }
});
