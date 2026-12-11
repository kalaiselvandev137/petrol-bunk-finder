let loader = null;

export const MAP_ID = import.meta.env.VITE_GOOGLE_MAP_ID || 'DEMO_MAP_ID';

export function loadGoogleMaps() {
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google);
  if (loader) return loader;

  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!key) return Promise.reject(new Error('VITE_GOOGLE_MAPS_API_KEY is missing in the frontend .env'));

  loader = new Promise((resolve, reject) => {
    window.__gmapsReady = () => resolve(window.google);
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&callback=__gmapsReady`;
    s.async = true;
    s.onerror = () => {
      loader = null;
      reject(new Error('Could not load Google Maps. Check the API key and your network.'));
    };
    document.head.appendChild(s);
  });
  return loader;
}