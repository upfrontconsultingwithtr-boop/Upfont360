import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        studio: {
          bg: '#0a0a0f',
          surface: '#12121a',
          panel: '#1a1a25',
          border: '#2a2a3a',
          tiff: '#d4a853',
          reco: '#4a9ea8',
          text: '#e8e8f0',
          muted: '#8888a0',
          accent: '#d4a853',
        },
      },
    },
  },
  plugins: [],
}
export default config
