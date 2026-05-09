import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore"; // AGREGÁ ESTA LÍNEA
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "TU_API_KEY",
  authDomain: "historiaslab-7672a.firebaseapp.com",
  projectId: "historiaslab-7672a",
  storageBucket: "historiaslab-7672a.firebasestorage.app",
  messagingSenderId: "TU_ID",
  appId: "TU_APP_ID"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app); 
export const storage = getStorage(app);