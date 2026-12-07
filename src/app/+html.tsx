import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html'
import type { ReactNode } from 'react'

/**
 * Root HTML for the web build: PWA manifest, icons, theme colour, social cards.
 *
 * SDK 58: the document context nodes MUST be spread in, otherwise the JS
 * bundles and CSS are not injected and the page never hydrates.
 */
export default function Root({ children }: { children: ReactNode }) {
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext()

  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover" />
        <title>OpenCircle</title>
        <meta name="description" content="Open-source USDC wallet: Send, Receive, Swap, Bridge on Arc Mainnet" />
        <meta name="application-name" content="OpenCircle" />
        <meta name="theme-color" content="#122d45" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="OpenCircle" />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="icon" type="image/svg+xml" href="/icons/icon.svg" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192x192.png" />
        <meta property="og:title" content="OpenCircle" />
        <meta property="og:description" content="Open-source USDC wallet: Send, Receive, Swap, Bridge" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="/icons/icon-512x512.png" />
        <ScrollViewStyleReset />
        {headNodes}
        <style dangerouslySetInnerHTML={{ __html: css }} />
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  )
}

const css = `
html, body { background: #f9f9fc; }
body { overscroll-behavior-y: none; -webkit-font-smoothing: antialiased; }
input::placeholder, textarea::placeholder { color: #a9b4c4; }
`
