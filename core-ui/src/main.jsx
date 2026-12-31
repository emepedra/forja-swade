import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { createApi } from './services/api.js';
import './styles.css';

// Sem configuração autorizada, o serviço deve falhar fechado. Não existe modo demo automático.
async function boot(){
 // Só a configuração local explicitamente preparada para este build é carregada.
 await new Promise(resolve=>{
  const script=document.createElement('script');
  script.src='/runtime-config.local.js';
  script.onload=resolve;script.onerror=resolve;
  document.head.append(script);
 });
 const api=createApi();
 createRoot(document.getElementById('root')).render(<App api={api}/>);
}
boot();
