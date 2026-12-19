const apiUrl = import.meta.env.VITE_API_URL
if (!apiUrl) {
  throw new Error('VITE_API_URL não definido')
}

export const env = {
  VITE_API_URL: apiUrl,
}
