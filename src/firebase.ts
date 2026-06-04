import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { getFirestore, doc, getDocFromServer, collection, setDoc, deleteDoc, getDocs, onSnapshot } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDVhf05Gs9eYBrR8oz4-rzee68n1eJ_TGA",
  authDomain: "educative-platforme.firebaseapp.com",
  projectId: "educative-platforme",
  storageBucket: "educative-platforme.firebasestorage.app",
  messagingSenderId: "700276771207",
  appId: "1:700276771207:web:607f75e638449e3291eb22"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Sign in anonymously to ensure our Firestore rules (which usually protect read/write with isSignedIn) can pass
export async function authenticateUser() {
  try {
    await signInAnonymously(auth);
    console.log("Logged in anonymously to Firebase.");
  } catch (error) {
    console.error("Firebase Anonymous Auth failed", error);
    throw error;
  }
}

// Seed helper for initial run

export async function seedDatabase(state: any) {
  try {
    for (const c of state.classes) {
      await setDoc(doc(db, "classes", c.id), c);
    }
    for (const s of state.students) {
      await setDoc(doc(db, "students", s.id), s);
    }
    for (const t of state.teachers) {
      await setDoc(doc(db, "teachers", t.id), t);
    }
    for (const g of state.grades) {
      await setDoc(doc(db, "grades", g.id), g);
    }
    for (const h of state.homework) {
      await setDoc(doc(db, "homework", h.id), h);
    }
    for (const a of state.announcements) {
      await setDoc(doc(db, "announcements", a.id), a);
    }
    for (const att of state.attendance) {
      await setDoc(doc(db, "attendance", att.id), att);
    }
    for (const sch of state.schedules) {
      await setDoc(doc(db, "schedules", sch.id), sch);
    }
    console.log("Database seeded successfully with initial data.");
  } catch (err) {
    console.error("Error seeding database:", err);
  }
}

// Validation function required by the System Guide
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("Please check your Firebase configuration or internet connection. Client is offline.");
    } else {
      console.log("Firestore connection check completed.", error);
    }
  }
}

// Error handlers as specified in the SKILL.md
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
