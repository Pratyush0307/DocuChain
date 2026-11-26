import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { Dashboard } from './pages/Dashboard';
import { RegisterDocument } from './pages/RegisterDocument';
import { VerifyDocument } from './pages/VerifyDocument';
import { DocumentHistory } from './pages/DocumentHistory';
import { Login } from './pages/Login';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/register" element={<RegisterDocument />} />
          <Route path="/verify" element={<VerifyDocument />} />
          <Route path="/history" element={<DocumentHistory />} />
          <Route path="/login" element={<Login />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
