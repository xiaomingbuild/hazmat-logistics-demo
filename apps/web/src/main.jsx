// Demo entry: theme, state store and the application shell.
import React from 'react';
import {createRoot} from 'react-dom/client';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import {Theme} from '../design-system/theme.jsx';
import {StoreProvider} from './shell/StoreProvider.jsx';
import {AppShell} from './shell/AppShell.jsx';
import {ErrorBoundary} from './shell/ErrorPages.jsx';
import './style.css';

dayjs.locale('zh-cn');

createRoot(document.getElementById('root')).render(
  <Theme>
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  </Theme>,
);
