import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyC6o59N842BEFjC8JwtMJhtr70KdWL693I",
  authDomain: "clothappedutech.firebaseapp.com",
  databaseURL: "https://clothappedutech-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "clothappedutech",
  storageBucket: "clothappedutech.firebasestorage.app",
  messagingSenderId: "468719421411",
  appId: "1:468719421411:web:bd36be6a6d3639d02f82d6",
  measurementId: "G-7Q1N45M0E5"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getDatabase(app);
