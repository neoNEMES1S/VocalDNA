import tokens from "../../design/design-tokens.json" with { type: "json" };
const config = {
  devIndicators: false,
  env: { NEXT_PUBLIC_PALETTE: JSON.stringify(tokens.color) },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Permissions-Policy",
            value: "microphone=(self), camera=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
export default config;
