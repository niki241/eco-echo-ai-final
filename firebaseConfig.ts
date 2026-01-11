// @ts-ignore: global `firebase` object is available through compat scripts in index.html
const firebase = window.firebase;

const config = { 
   apiKey: 'AIzaSyDrpeuNSU-6Id1_Db8yWtv7VUc_Y1tQfuc',
   authDomain: 'eco-echo-ai.firebaseapp.com',
   projectId: 'eco-echo-ai',
   storageBucket: 'eco-echo-ai.firebasestorage.app',
   messagingSenderId: '17374763354',
   appId: '1:17374763354:web:de6377f11d96eea5eafb63'
};

// Initialize app if it hasn't been already
if (!firebase.apps.length) firebase.initializeApp(config);

// Export the already-initialized instances directly
export const auth = firebase.auth();
export const db = firebase.firestore();
export const serverTimestamp = firebase.firestore.FieldValue.serverTimestamp; // Export serverTimestamp for Firestore operations