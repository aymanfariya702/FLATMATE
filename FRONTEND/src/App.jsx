import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './layouts/MainLayout';
import AccommodationPage from './pages/AccommodationPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import DashboardPage from './pages/DashboardPage';
import FlatmateDetailPage from './pages/FlatmateDetailPage';
import FlatmatesPage from './pages/FlatmatesPage';
import HomePage from './pages/HomePage';
import {
  AboutPage,
  ContactPage,
  PrivacyPage,
  TermsPage,
} from './pages/InfoPages';
import LoginPage from './pages/LoginPage';
import MessagesPage from './pages/MessagesPage';
import OwnerDashboardPage from './pages/OwnerDashboardPage';
import ProfilePage from './pages/ProfilePage';
import PropertyDetailPage from './pages/PropertyDetailPage';
import RegisterPage from './pages/RegisterPage';
import RentCalculatorPage from './pages/RentCalculatorPage';

function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/accommodation" element={<AccommodationPage />} />
        <Route path="/accommodation/:id" element={<PropertyDetailPage />} />
        <Route path="/flatmates" element={<FlatmatesPage />} />
        <Route path="/flatmates/:profileId" element={<FlatmateDetailPage />} />
        <Route path="/rent-calculator" element={<RentCalculatorPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner/dashboard"
          element={
            <ProtectedRoute allowedRoles={['owner']}>
              <OwnerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/messages"
          element={
            <ProtectedRoute>
              <MessagesPage />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}

export default App;
