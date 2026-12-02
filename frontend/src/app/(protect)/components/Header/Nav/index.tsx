'use client'

import styles from './page.module.scss'
import { useHeaderModel } from '../header-model'
import { mainLinks, profileLinks } from '../links'
import { enumsRoutes } from '@/shared/enums/enumsRoutes'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CgProfile } from 'react-icons/cg'
import { useEffect, useRef, useState } from 'react'
import { FiLogOut } from 'react-icons/fi'

export const Nav = () => {
  const { logout } = useHeaderModel()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  const profileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const isActive = (href: string) =>
    href === enumsRoutes.HOME ? pathname === href : pathname.startsWith(href)

  return (
    <nav className={styles.container} aria-label="Principal">
      {mainLinks.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className={styles.link}
          aria-current={isActive(href) ? 'page' : undefined}
        >
          {label}
        </Link>
      ))}
      <div className={styles.profile} ref={profileRef}>
        <button
          type="button"
          className={styles.profileButton}
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={open}
        >
          <CgProfile size={18} />
          Perfil
        </button>

        <ul
          className={`${styles.dropdownMenu} ${open ? styles.open : ''}`}
          hidden={!open}
        >
          {profileLinks.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className={styles.dropdownMenuItem}
                aria-current={isActive(href) ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            </li>
          ))}
          <li className={styles.separator}>
            <Link
              href={enumsRoutes.AUTHENTICATION}
              className={styles.dropdownMenuItem}
              onClick={logout}
            >
              <FiLogOut aria-hidden="true" />
              Sair
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  )
}
