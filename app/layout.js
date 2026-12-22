import "./globals.css";

export const metadata = {
  title: "Larpedo: real or LARP?",
  description: "Paste a bold claim. Larpedo hunts down the evidence.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}