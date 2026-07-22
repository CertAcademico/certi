import './globals.css';

export const metadata = {
  title: 'Trivia Innovación Certicámara',
  description: 'Trivia interactiva para Certiencuentro 2026',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
