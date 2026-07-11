import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// ⚠️ PASTE YOUR OWN FIREBASE CONFIG HERE ⚠️
// Get this from: Firebase Console → Project Settings → General →
// "Your apps" → Web app → the firebaseConfig object.
// See README.md for the full step-by-step.
const firebaseConfig = {
  apiKey: "AIzaSyDIEgIFicC2Q3Tbn7XmqcRqGBApfDy2o10",
  authDomain: "rp-digitech-invoice.firebaseapp.com",
  projectId: "rp-digitech-invoice",
  storageBucket: "rp-digitech-invoice.firebasestorage.app",
  messagingSenderId: "335615224633",
  appId: "1:335615224633:web:73e0a74400567785ad56e8",
  measurementId: "G-54ERJSPXJ8",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
