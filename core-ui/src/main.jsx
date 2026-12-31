import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { createApi } from './services/api.js';
import './styles.css';

// Sem configuração autorizada, o serviço deve falhar fechado. Não existe modo demo automático.
const api = createApi();
createRoot(document.getElementById('root')).render(<App api={api}/>);
