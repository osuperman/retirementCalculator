// GitHub Pages serves the site from a subfolder and has no chat server. Ask AI
// stays hidden there unless the build names a server.
export const chatApiUrl = import.meta.env.VITE_CHAT_API_URL
  || (import.meta.env.BASE_URL === '/' ? '/api/chat' : '');
