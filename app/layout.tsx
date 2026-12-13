import "./globals.css";
export const metadata = {
  title: "LuxeRetail — The Flash Sale",
  description: "Discover the latest LuxeRetail edit.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
