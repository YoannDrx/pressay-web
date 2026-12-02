import type { NextConfig } from "next";

const modelRedirects = [
  {
    source: "/pressay/parakeet-v3/v1/parakeet-tdt-0.6b-v3-Q8_0.gguf",
    destination:
      "https://huggingface.co/memoravox/parakeet-tdt-0.6b-v3-gguf/resolve/main/parakeet-tdt-0.6b-v3-Q8_0.gguf?download=true",
  },
  {
    source: "/pressay/whisper-small/v1/whisper-small-Q8_0.gguf",
    destination:
      "https://huggingface.co/memoravox/whisper-small-gguf/resolve/main/whisper-small-Q8_0.gguf?download=true",
  },
  {
    source: "/pressay/whisper-large/v1/whisper-large-v3-Q5_K_M.gguf",
    destination:
      "https://huggingface.co/memoravox/whisper-large-v3-gguf/resolve/main/whisper-large-v3-Q5_K_M.gguf?download=true",
  },
  {
    // Upstream Handy's public conversion (MIT), pinned to an immutable
    // revision. The app checks size and SHA-256 against the signed catalog.
    source: "/pressay/whisper-turbo/v1/whisper-large-v3-turbo-Q5_K_M.gguf",
    destination:
      "https://huggingface.co/handy-computer/whisper-large-v3-turbo-gguf/resolve/5eaf945c7978e564bae5b28a5b1639dd93c2bfb1/whisper-large-v3-turbo-Q5_K_M.gguf?download=true",
  },
] as const;

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  experimental: {
    ...(process.env.NEXT_DIST_DIR === ".next-account" ? { turbopackFileSystemCacheForDev: false } : {}),
    // Public pages render per request (CSP nonce), so a stylesheet request is
    // always on the critical path: inline it into the HTML instead. style-src
    // already allows inline styles; scripts keep their nonce.
    inlineCss: true,
  },
  async rewrites() {
    const updatesHost = [
      { type: "host" as const, value: "updates.press-say.app" },
    ];
    return {
      beforeFiles: [
        // Endpoint baked into every public beta.
        {
          source: "/latest.json",
          has: updatesHost,
          destination: "/updates/latest.json",
        },
        {
          source: "/:target/:arch/:version",
          has: updatesHost,
          destination: "/updates/:target/:arch/:version",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      {
        source: "/silero_vad_v4.onnx",
        has: [{ type: "host" as const, value: "models.press-say.app" }],
        destination:
          "https://models.press-say.app/pressay/silero-vad/v4/silero_vad_v4.onnx",
        permanent: false,
      },
      ...modelRedirects.map(({ source, destination }) => ({
        source,
        has: [{ type: "host" as const, value: "models.press-say.app" }],
        destination,
        permanent: false,
      })),
      {
        source: "/",
        has: [{ type: "host", value: "updates.press-say.app" }],
        destination: "https://press-say.app/",
        permanent: false,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.press-say.app" }],
        destination: "https://press-say.app/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // The Content-Security-Policy header is set per request by proxy.ts
          // because it carries a fresh script nonce.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), geolocation=(), microphone=(), payment=(self)",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
