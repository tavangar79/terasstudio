import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { ConfigProvider, App as AntApp } from 'antd';
import faIR from 'antd/locale/fa_IR';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/700.css';
import './style.css';
import { AuthProvider } from './auth';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* direction="rtl" + Persian locale for all Ant Design components */}
    <ConfigProvider direction="rtl" locale={faIR} theme={{ token: { fontFamily: 'Vazirmatn, Tahoma, sans-serif', colorPrimary: '#b71c1c' } }}>
      <AntApp>
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  </StrictMode>,
);
