import "./globals.css";

// Website ka title aur description
export const metadata = {
  title: "RAO AI",
  description: "RAO AI - Personal AI Chatbot",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
