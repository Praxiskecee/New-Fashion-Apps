import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';
import Auth from './components/Auth';
import Upload from './components/Upload';
import './index.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }

  return (
    <div className="app-container">
      {!user ? (
        <Auth />
      ) : (
        <div className="welcome-container">
          <div className="welcome-header">
            <h1>Hallo {user.displayName || user.email}!</h1>
            <button className="btn-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
          <div className="main-content">
            <Upload user={user} />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
