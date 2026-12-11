const rawApiUrl = import.meta.env.VITE_API_URL;

export const env = {
  apiUrl: (rawApiUrl && rawApiUrl.trim().length > 0 ? rawApiUrl.trim() : 'http://localhost:3000/api/v1').replace(
    /\/+$/,
    '',
  ),
} as const;
