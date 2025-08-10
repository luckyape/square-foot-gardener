import { useEffect, useState } from 'react';

function App() {
  const [status, setStatus] = useState<string>('…');

  useEffect(() => {
    const base = import.meta.env.VITE_API_BASE as string | undefined;
    const url = `${base ?? ''}/health`;
    fetch(url)
      .then((r) => r.json())
      .then((j) => setStatus(j.ok ? 'OK' : 'NOT OK'))
      .catch(() => setStatus('ERROR'));
  }, []);

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 24 }}>
      <h1>Web</h1>
      <p>Health: {status}</p>
    </div>
  );
}

export default App;

