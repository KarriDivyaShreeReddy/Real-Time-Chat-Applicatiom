import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './context/store';
import App from './App';
import './index.css';

// Polyfill minimal process env for browser libs that check process
if (typeof window !== 'undefined' && typeof window.process === 'undefined') {
  window.process = { env: {} };
}

// readable-stream and some old browser libs call process.nextTick
if (typeof window !== 'undefined' && window.process && typeof window.process.nextTick !== 'function') {
  window.process.nextTick = (cb, ...args) => Promise.resolve().then(() => cb(...args));
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>
);
