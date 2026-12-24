import "@fontsource-variable/plus-jakarta-sans/index.css";
import "@fontsource-variable/space-grotesk/index.css";
import "./globals.css";
import Shell from "../components/Shell";

export const metadata = {
  title: "VocalDNA · Find your sound",
  description: "Record your voice and explore pitch on your own device.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  const palette = JSON.parse(process.env.NEXT_PUBLIC_PALETTE!);
  const style = Object.fromEntries(
    Object.entries(palette).map(([key, value]) => ["--" + key, value]),
  );
  return (
    <html lang="en" style={style}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
