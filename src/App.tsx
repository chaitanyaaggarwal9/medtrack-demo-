import type { ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import AuthProvider from './components/AuthProvider.tsx';
import RequireAuth from './components/RequireAuth.tsx';
import AboutPage from './pages/AboutPage.tsx';
import LandingPage from './pages/LandingPage.tsx';
import LoginPage from './pages/LoginPage.tsx';
import MedicineFormPage from './pages/MedicineFormPage.tsx';
import MedicinesPage from './pages/MedicinesPage.tsx';
import NotFoundPage from './pages/NotFoundPage.tsx';
import TodayRoute from './pages/TodayRoute.tsx';

/** Pages with the user's data: signed-out visitors go to /login. */
const guarded = (page: ReactNode) => <RequireAuth>{page}</RequireAuth>;

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/app" element={guarded(<TodayRoute />)} />
        <Route path="/app/medicines" element={guarded(<MedicinesPage />)} />
        <Route
          path="/app/medicines/new"
          element={guarded(<MedicineFormPage />)}
        />
        <Route
          path="/app/medicines/:id/edit"
          element={guarded(<MedicineFormPage />)}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  );
}
