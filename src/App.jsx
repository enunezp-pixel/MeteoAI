import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Footer from "./components/Layout/Footer";
import { MqttProvider } from './services/Mqtt';
import Header from "./components/Header";
import { SettingsProvider } from './context/SettingsContext';
import SettingsPanel from './components/SettingsPanel';
import ErrorBoundary from './components/ErrorBoundary';
import ToastProvider from './context/ToastContext';
import Dashboard from './pages/Dashboard';
import HistoryPage from './pages/HistoryPage';
import SqlPage from './pages/SqlPage';
import AiPage from './pages/AiPage';
import HighchartsGlobalTheme from './components/Charts/HighchartsGlobalTheme';
import InstallPWA from './components/InstallPWA';

function App() {
  return (
    <Router basename={import.meta.env.BASE_URL}>
      <HighchartsGlobalTheme />
      <ErrorBoundary>
        <ToastProvider>
          <SettingsProvider>
            <MqttProvider>
              <SettingsPanel />
              <InstallPWA />

              <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 rounded-xl py-8 min-h-screen transition-colors duration-300">
                <Header />

                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/history" element={<HistoryPage />} />
                  <Route path="/sql" element={<SqlPage />} />
                  <Route path="/ai" element={<AiPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>

            </MqttProvider>
          </SettingsProvider>
        </ToastProvider>
      </ErrorBoundary>
    </Router>
  );
}

export default App;

