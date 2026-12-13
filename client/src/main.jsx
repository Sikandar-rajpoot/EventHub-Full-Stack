import React from 'react';
import { preload } from 'react-dom';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { heroMedia } from './lib/heroMedia.js';
import './styles.css';
import './ticketing.css';

if (!location.hash || location.hash === '#/') {
  if (matchMedia(heroMedia.mobileQuery).matches) {
    preload(heroMedia.mobile, { as: 'image', fetchPriority: 'high' });
  } else {
    preload(heroMedia.medium, { as: 'image', imageSrcSet: heroMedia.srcSet, imageSizes: heroMedia.sizes, fetchPriority: 'high' });
  }
}
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
