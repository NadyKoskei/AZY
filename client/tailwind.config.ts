import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans:    ['DM Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Playfair Display', 'ui-serif', 'Georgia', 'serif'],
      },
      colors: {
        azy: {
          red:          '#C8332A',
          'red-dark':   '#A8281F',
          green:        '#1A6B3A',
          'green-light':'#DFF0E4',
          black:        '#1A1816',
          cream:        '#FDFBF8',
        },
      },
      // Make CSS variables available as Tailwind utilities
      backgroundColor: {
        'surface-base':        'var(--surface-base)',
        'surface-cream':       'var(--surface-cream)',
        'surface-red-tint':    'var(--surface-red-tint)',
        'surface-green-tint':  'var(--surface-green-tint)',
      },
      textColor: {
        'text-primary':   'var(--text-primary)',
        'text-secondary': 'var(--text-secondary)',
        'text-muted':     'var(--text-muted)',
        'azy-red':        'var(--azy-red)',
        'azy-green':      'var(--azy-green)',
      },
      borderColor: {
        'border-subtle': 'var(--border-subtle)',
        'border-faint':  'var(--border-faint)',
      },
    },
  },
  plugins: [],
}

export default config
