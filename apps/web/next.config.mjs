import tokens from "../../design/design-tokens.json" with { type: "json" };
const review = process.env.VD_REVIEW === "1";
const config = {
  ...(review ? { output: "export", trailingSlash: true } : {}),
  devIndicators: false,
  poweredByHeader: false,
  env: { NEXT_PUBLIC_PALETTE: JSON.stringify(tokens.color) },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; media-src 'self' blob:; worker-src 'self' blob:",
          },
          {
            key: "Permissions-Policy",
            value: "microphone=(self), camera=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
if (review) delete config.headers;
export default config;
