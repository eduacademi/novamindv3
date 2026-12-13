import { initializeApp, cert, getApps, App } from "firebase-admin/app";
import { getAuth, Auth } from "firebase-admin/auth";
import { getFirestore, Firestore } from "firebase-admin/firestore";
import { env } from "./env";

let firebaseAdminApp: App | null = null;
let firebaseAuth: Auth | null = null;
let firestore: Firestore | null = null;

try {
  const existing = getApps();
  if (existing.length > 0) {
    firebaseAdminApp = existing[0];
  } else if (env.firebaseServiceAccount) {
    firebaseAdminApp = initializeApp({ credential: cert(JSON.parse(env.firebaseServiceAccount)) });
  } else if (env.firebaseProjectId) {
    // Without credentials we can still verify ID tokens (public certs),
    // but Firestore access requires a service account.
    firebaseAdminApp = initializeApp({ projectId: env.firebaseProjectId });
  }

  if (firebaseAdminApp) {
    firebaseAuth = getAuth(firebaseAdminApp);
    if (env.firebaseServiceAccount) {
      firestore = getFirestore(firebaseAdminApp, env.firestoreDatabaseId);
    }
  }
} catch (error) {
  console.warn("Firebase Admin initialization warning:", error);
}

/** Returns the admin Firestore instance, or null when no service account is configured. */
export function getAdminDb(): Firestore | null {
  return firestore;
}

export { firebaseAdminApp, firebaseAuth };
