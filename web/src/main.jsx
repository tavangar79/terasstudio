import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './style.css';
import { DirectionProvider } from '@/components/ui/direction';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from './auth';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* rtl = menus, dialogs and selects open the Persian way */}
    <DirectionProvider dir="rtl">
      <TooltipProvider>
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
        <Toaster />
      </TooltipProvider>
    </DirectionProvider>
  </StrictMode>,
);
