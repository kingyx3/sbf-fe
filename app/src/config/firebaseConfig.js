import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getDatabase, connectDatabaseEmulator } from "firebase/database";
import { getFunctions, connectFunctionsEmulator } from "firebase/functions";
import { getStorage } from "firebase/storage";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { envVars } from "./envConfig";

// E2E builds use real Firebase SDKs against disposable local emulators.
const e2eRequested = process.env.REACT_APP_E2E_EMULATORS === "true";
export const useE2EEmulators = e2eRequested &&
  envVars.REACT_APP_TYPE === "DEV" &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname);
if (e2eRequested && !useE2EEmulators) {
  throw new Error("E2E emulator builds may only run locally with development configuration.");
}
const firebaseConfig = useE2EEmulators ? {
  apiKey: "fake-api-key",
  authDomain: "localhost",
  projectId: "demo-sbfhero-e2e",
  databaseURL: "https://demo-sbfhero-e2e-default-rtdb.firebaseio.com",
  storageBucket: "demo-sbfhero-e2e.appspot.com",
  appId: "1:123456789:web:abcdef",
} : {
  apiKey: envVars.REACT_APP_FB_apiKey,
  authDomain:  envVars.REACT_APP_FB_authDomain,
  databaseURL: envVars.REACT_APP_FB_databaseURL,
  projectId: envVars.REACT_APP_FB_projectId,
  storageBucket: envVars.REACT_APP_FB_storageBucket,
  messagingSenderId: envVars.REACT_APP_FB_messagingSenderId,
  appId: envVars.REACT_APP_FB_appId,
  measurementId: envVars.REACT_APP_FB_measurementId,
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Proactive check for IndexedDB availability
const isIndexedDBAvailable = async () => {
  try {
    if (!window.indexedDB || !indexedDB.databases) return false;
    await indexedDB.databases(); // throws if not available
    return true;
  } catch {
    return false;
  }
};

(async () => {
  if (!envVars.testMode && !useE2EEmulators) {
    const useIndexedDB = await isIndexedDBAvailable();
    try {
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(envVars.REACT_APP_FB_recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
        storage: useIndexedDB ? "indexedDB" : "sessionStorage",
      });

      if (!useIndexedDB) {
        console.warn("[AppCheck] Falling back to sessionStorage early — IndexedDB unavailable.");
      }
    } catch (err) {
      console.error("[AppCheck] Failed to initialize App Check", err);
    }
  }
})();

// Initialize Firebase Services
const auth = getAuth(app);
const db = getFirestore(app);
const realtimeDb = getDatabase(app);
const functions = getFunctions(app, "asia-southeast1");
const storage = getStorage(app);

if (useE2EEmulators) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectDatabaseEmulator(realtimeDb, "127.0.0.1", 9000);
  connectFunctionsEmulator(functions, "127.0.0.1", 5001);
}

// Export Firebase Services
export { auth, db, realtimeDb, functions, storage };
