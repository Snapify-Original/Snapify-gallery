import { Route, Routes } from 'react-router-dom';
import GalleryPage from './GalleryPage';

function Home() {
  return (
    <div className="home">
      <div className="home-inner">
        <div className="home-emoji">📸</div>
        <h1>Snapify Gallery</h1>
        <p className="home-lead">Scan the QR code on your photo strip to view your photos</p>
        <p className="home-sub">Your memories, instantly accessible</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/gallery/:token" element={<GalleryPage />} />
      <Route path="*" element={<Home />} />
    </Routes>
  );
}
