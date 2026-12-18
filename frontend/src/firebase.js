
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, GithubAuthProvider,signInWithPopup,sendPasswordResetEmail,createUserWithEmailAndPassword,
signInWithEmailAndPassword } from "firebase/auth";


const firebaseConfig = {
  apiKey: "AIzaSyDe1i2Uop8NObwlj-jcdxINFTK1YbM2gpU",
  authDomain: "smart-daily-planner-72fde.firebaseapp.com",
  projectId: "smart-daily-planner-72fde",
  storageBucket: "smart-daily-planner-72fde.firebasestorage.app",
  messagingSenderId: "687313038065",
  appId: "1:687313038065:web:7703ca444704386d4189750"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
export const githubProvider = new GithubAuthProvider();

export const signInWithGoogle = () =>
  signInWithPopup(auth, googleProvider);

export const signInWithGitHub = () =>
  signInWithPopup(auth, githubProvider);

export const resetUserPassword = (email) =>
  sendPasswordResetEmail(auth, email);

export const registerWithEmail = (email, password) => {
  return createUserWithEmailAndPassword(auth, email, password);
};

export const loginWithEmail = (email, password) => {
  return signInWithEmailAndPassword(auth, email, password);
};