import './globals.css';

export const metadata = {
  title: 'Image Converter - Evangel',
  description: 'Convert images to PDF, PNG, JPEG, JPG, WORD, WEBP, GIF, PPTX and PPT.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
