import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HomePage from './pages/HomePage';
import StudentDashboard from './pages/student/StudentDashboard';
import ValidateTitle from './pages/student/ValidateTitle';
import HistoricalTitles from './pages/student/HistoricalTitles';
import SupervisorsList from './pages/student/SupervisorsList';
import ProposalStatus from './pages/student/ProposalStatus';
import ProfilePage from './pages/student/ProfilePage';
import SupervisorDashboard from './pages/supervisor/SupervisorDashboard';
import StudentRequests from './pages/supervisor/StudentRequests';
import AssignedStudents from './pages/supervisor/AssignedStudents';
import CapacitySettings from './pages/supervisor/CapacitySettings';
import RequestHistory from './pages/supervisor/RequestHistory';
import './App.css';

const studentNav = [
  { path: '/student', label: 'Dashboard', icon: '🏠', end: true },
  { path: '/student/validate', label: 'Validate Title', icon: '🔍' },
  { path: '/student/history', label: 'FYP Past Titles', icon: '📚' },
  { path: '/student/supervisors', label: 'Supervisors', icon: '👨‍🏫' },
  { path: '/student/status', label: 'Application Status', icon: '📋' },
  { path: '/student/profile', label: 'My Profile', icon: '👤' },
];

const supervisorNav = [
  { path: '/supervisor', label: 'Dashboard', icon: '🏠', end: true },
  { path: '/supervisor/requests', label: 'Student Requests', icon: '📨' },
  { path: '/supervisor/assigned', label: 'Assigned Students', icon: '👨‍🎓' },
  { path: '/supervisor/capacity', label: 'Update Capacity', icon: '⚙️' },
  { path: '/supervisor/history', label: 'Request History', icon: '📜' },
];

function ProtectedRoute({ children, role }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to={role === 'supervisor' ? '/login/supervisor' : '/login/student'} replace />;
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'supervisor' ? '/supervisor' : '/student'} replace />;
  }
  return children;
}

function AppRoutes() {
  const { isAuthenticated, user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route
        path="/login/student"
        element={isAuthenticated ? <Navigate to={user.role === 'supervisor' ? '/supervisor' : '/student'} replace /> : <LoginPage role="student" />}
      />
      <Route
        path="/login/supervisor"
        element={isAuthenticated ? <Navigate to={user.role === 'supervisor' ? '/supervisor' : '/student'} replace /> : <LoginPage role="supervisor" />}
      />
      <Route
        path="/register"
        element={isAuthenticated ? <Navigate to={user.role === 'supervisor' ? '/supervisor' : '/student'} replace /> : <RegisterPage />}
      />

      <Route
        path="/student"
        element={
          <ProtectedRoute role="student">
            <Layout role="student" navItems={studentNav} />
          </ProtectedRoute>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="validate" element={<ValidateTitle />} />
        <Route path="history" element={<HistoricalTitles />} />
        <Route path="supervisors" element={<SupervisorsList />} />
        <Route path="status" element={<ProposalStatus />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route
        path="/supervisor"
        element={
          <ProtectedRoute role="supervisor">
            <Layout role="supervisor" navItems={supervisorNav} />
          </ProtectedRoute>
        }
      >
        <Route index element={<SupervisorDashboard />} />
        <Route path="requests" element={<StudentRequests />} />
        <Route path="assigned" element={<AssignedStudents />} />
        <Route path="capacity" element={<CapacitySettings />} />
        <Route path="history" element={<RequestHistory />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
