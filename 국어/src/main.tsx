import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import './styles.css';
import './web.css';

if (import.meta.env.MODE === 'web') document.documentElement.classList.add('web-build');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><HashRouter><App/></HashRouter></React.StrictMode>,
);
