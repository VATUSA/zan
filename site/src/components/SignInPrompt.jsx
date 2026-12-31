import { useAuth } from '../context/AuthContext'
import { PRIMARY } from './ui'

// What a page shows someone who has to log in before they can use it.
export function SignInPrompt({ title, children }) {
  const { loginWithVatsim } = useAuth()
  return (
    <div>
      <h1 className="display text-[clamp(60px,10vw,132px)]">{title}</h1>
      <div className="mt-6 max-w-[52ch] text-[17px] text-muted leading-relaxed">{children}</div>
      <button type="button" onClick={loginWithVatsim} className={`${PRIMARY} mt-8 !px-7 !py-3.5`}>Login</button>
    </div>
  )
}
