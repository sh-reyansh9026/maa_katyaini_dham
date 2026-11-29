const normalizeOrigin = (value) => {
  const trimmedValue = value.trim().replace(/\/+$/, "");
  if (!trimmedValue) return null;

  const hasProtocol = /^https?:\/\//i.test(trimmedValue);
  const isLocalhost = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(trimmedValue);
  const url = new URL(
    hasProtocol
      ? trimmedValue
      : `${isLocalhost ? "http" : "https"}://${trimmedValue}`,
  );

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error(`Unsupported CORS origin protocol: ${url.protocol}`);
  }

  return url.origin;
};

export const getAllowedOrigins = (
  configuredOrigins = process.env.CORS_ORIGIN,
) => {
  const origins = configuredOrigins
    ? configuredOrigins.split(",")
    : ["http://localhost:3000", "http://localhost:3001"];

  return [...new Set(origins.map(normalizeOrigin).filter(Boolean))];
};
