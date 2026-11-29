import { createTheme, type MantineColorsTuple } from '@mantine/core'

const accent: MantineColorsTuple = [
  '#f3eeff',
  '#e4d9ff',
  '#c7b4fe',
  '#a78bfa',
  '#8b6cf6',
  '#7c5cf0',
  '#6d4ce6',
  '#5a3dc2',
  '#49329c',
  '#382776',
]

const success: MantineColorsTuple = [
  '#e8faf2',
  '#c8f3e0',
  '#95e8c4',
  '#55dda0',
  '#2fd089',
  '#1fb877',
  '#189a64',
  '#147b51',
  '#105d3e',
  '#0b402b',
]

const warning: MantineColorsTuple = [
  '#fff6e6',
  '#ffe8c2',
  '#ffd08a',
  '#f5a524',
  '#e89410',
  '#c97c0c',
  '#a4650c',
  '#804e0c',
  '#5c390b',
  '#3d2608',
]

const danger: MantineColorsTuple = [
  '#ffeceb',
  '#ffd4d1',
  '#ffaca6',
  '#ff6b6b',
  '#ff453a',
  '#e53329',
  '#c02921',
  '#9a211b',
  '#741916',
  '#4f110f',
]

const fontApple =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif'

export const theme = createTheme({
  primaryColor: 'accent',
  fontFamily: fontApple,
  defaultRadius: 'xl',
  colors: {
    accent,
    success,
    warning,
    danger,
  },
  headings: {
    fontFamily: fontApple,
    fontWeight: '600',
  },
  components: {
    Button: {
      defaultProps: { radius: 'xl' },
    },
    Modal: {
      defaultProps: { radius: 'xl', centered: true },
    },
    Drawer: {
      defaultProps: { radius: 'xl' },
    },
  },
})
