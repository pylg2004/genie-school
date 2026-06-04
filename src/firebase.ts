import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import {
  getFirestore,
  doc,
  getDocFromServer,
  setDoc,
  collection
} from "firebase/firestore";

// 1. Configuration sécurisée via les variables d'environnement (Netlify)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// 2. Initialisation
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// 3. Authentification Anonyme (pour les règles Firestore)
export async function authenticateUser() {
  try {
    await signInAnonymously(auth);
    console.log("Authentification anonyme réussie.");
  } catch (error) {
    console.error("Échec authentification Firebase:", error);
    throw error;
  }
}

// 4. Fonction de Seed (pour initialiser tes données scolaires)
export async function seedDatabase(state: any) {
  try {
    const collections = ['classes', 'students', 'teachers', 'grades', 'homework', 'announcements', 'attendance', 'schedules'];
    for (const colName of collections) {
      if (state[colName]) {
        for (const item of state[colName]) {
          await setDoc(doc(db, colName, item.id), item);
        }
      }
    }
    console.log("Base de données initialisée avec succès.");
  } catch (err) {
    console.error("Erreur lors du seeding:", err);
  }
}

// 5. Validation de connexion
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    console.warn("Connexion impossible. Vérifiez les variables d'environnement.", error);
  }
}