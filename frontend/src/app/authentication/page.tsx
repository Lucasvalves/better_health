import { AuthenticationViewModel } from './authentication-view-model'

export default function Home() {
  return (
    <>
      <link
        rel="preload"
        as="image"
        href="/bg-login.png"
        fetchPriority="high"
      />
      <AuthenticationViewModel />
    </>
  )
}
