import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import ManageUsers from './pages/ManageUsers';
import ManageTenants from './pages/ManageTenants';
import ManageItems from './pages/ManageItems';
import ManageLessons from './pages/ManageLessons';

function App() {
  const token = localStorage.getItem('admin_token');
  const userStr = localStorage.getItem('admin_user');
  const user = userStr ? JSON.parse(userStr) : null;

  return (
    <Router>
      <Routes>
        <Route path="/login" element={!token ? <Login /> : <Navigate to="/" />} />
        
        <Route path="/" element={token ? <Layout user={user} /> : <Navigate to="/login" />}>
          <Route index element={<Navigate to="/users" />} />
          <Route path="users" element={<ManageUsers user={user} />} />
          <Route path="tenants" element={<ManageTenants user={user} />} />
          <Route path="items" element={<ManageItems />} />
          <Route path="lessons" element={<ManageLessons />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
