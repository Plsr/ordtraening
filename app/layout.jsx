import "./globals.css";

export const metadata = {
  title: "Ordtræning",
  description: "Lyt til danske ord og find det billede, der passer.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="da">
      <body>{children}</body>
    </html>
  );
}
