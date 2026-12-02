import { ImSpinner8 } from 'react-icons/im'
import style from './page.module.scss'

type Props = {
  size?: number
  className?: string
}

export default function Loading({ size = 40, className }: Props) {
  return (
    <div className={style.overlay} role="status" aria-label="Carregando">
      <ImSpinner8 className={`${style.spinner} ${className || ''}`} size={size} />
    </div>
  )
}
