'use client'

import Link from 'next/link'
import styles from './styles.module.scss'
import { enumsRoutes } from '@/shared/enums/enumsRoutes'
import { useHeaderModel } from '../header-model'
import { mainLinks, profileLinks } from '../links'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { IoClose } from 'react-icons/io5'
import { FiLogOut } from 'react-icons/fi'

interface Props {
  menuMobileIsVisible: boolean
  setMenuMobileIsVisible: (value: boolean) => void
}

const MenuMobile = ({ menuMobileIsVisible, setMenuMobileIsVisible }: Props) => {
  const { logout } = useHeaderModel()
  const pathname = usePathname()
  const close = () => setMenuMobileIsVisible(false)

  useEffect(() => {
    if (!menuMobileIsVisible) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuMobileIsVisible(false)
    }
    document.addEventListener('keydown', handleEscape)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [menuMobileIsVisible, setMenuMobileIsVisible])

  const renderLink = ({ href, label }: { href: string; label: string }) => (
    <li key={href}>
      <Link
        href={href}
        onClick={close}
        aria-current={pathname === href ? 'page' : undefined}
      >
        {label}
      </Link>
    </li>
  )

  return (
    <div
      className={`${styles.container} ${menuMobileIsVisible ? styles.visible : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      aria-hidden={!menuMobileIsVisible}
      inert={!menuMobileIsVisible}
    >
      <div className={styles.top}>
        <button
          type="button"
          className={styles.closeButton}
          onClick={close}
          aria-label="Fechar menu"
        >
          <IoClose size={28} />
        </button>
      </div>
      <nav aria-label="Menu móvel">
        <ul>{mainLinks.map(renderLink)}</ul>
        <p className={styles.group}>Cadastros e perfil</p>
        <ul>{profileLinks.map(renderLink)}</ul>
        <ul className={styles.logout}>
          <li>
            <Link href={enumsRoutes.AUTHENTICATION} onClick={logout}>
              <FiLogOut aria-hidden="true" />
              Sair
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  )
}

export { MenuMobile }
