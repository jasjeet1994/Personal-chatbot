import './globals.css'

export const metadata = {
  title: 'Personal AI Chatbot',
  description: 'Your personal AI assistant powered by Claude',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ height: '100%' }}>{children}</body>
    </html>
  )
}
