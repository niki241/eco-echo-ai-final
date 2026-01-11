
import React from 'react';
import { createRoot } from 'react-dom/client';
// Fix: Changed import to a named import, assuming App component is exported as a named export.
import { App } from './App.tsx';
import { AuthProvider } from './contexts/AuthContext.tsx';
import { auth } from './firebaseConfig.ts'; // Import auth from firebaseConfig (now global compat instance)

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

// Function to wait for Firebase Auth to be ready
const waitForFirebaseAuthReady = (): Promise<void> => {
  return new Promise((resolve) => {
    // Defensive check: auth should ideally be defined by firebaseConfig.ts at this point
    if (!auth) {
      console.error("Firebase Auth object is undefined during pre-render check. This indicates a critical module loading issue.");
      return resolve(); // Resolve immediately to prevent infinite loading, but log the error.
    }
    
    // onAuthStateChanged fires immediately with the current user state
    // (or null if no user), signifying that the auth component is registered.
    const unsubscribe = auth.onAuthStateChanged(() => { // Use auth.onAuthStateChanged
      console.log("Firebase Auth service ready (pre-render check).");
      unsubscribe(); // Unsubscribe after the first event
      resolve();
    });
  });
};

// Main async rendering function to ensure Firebase is ready before mounting React
async function renderApp() {
  // Show a simple loading state directly in HTML while waiting for Firebase Auth
  rootElement.innerHTML = `
    <div class="min-h-screen flex items-center justify-center bg-[#020617] text-[#00FF41]">
      <svg class="animate-spin h-10 w-10 text-[#00FF41]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <span class="ml-3 text-lg font-mono">INITIALIZING FIREBASE...</span>
    </div>
  `;

  // Await Firebase Auth readiness
  await waitForFirebaseAuthReady();

  // Once ready, mount the React application
  const root = createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <AuthProvider>
        <App />
      </AuthProvider>
    </React.StrictMode>
  );
}

renderApp();