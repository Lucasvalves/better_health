'use client'

import Link from 'next/link'
import styles from './page.module.scss'
import { MdMenu } from 'react-icons/md'
import { Nav } from './Nav'
import { enumsRoutes } from '@/shared/enums/enumsRoutes'
import { useHeaderModel } from './header-model'
import { MenuMobile } from './MenuMobile'

export default function Header() {
  const { setMenuMobileIsVisible, menuMobileIsVisible } = useHeaderModel()

  return (
    <header className={styles.container}>
      <div className={styles.wrapper}>
        <Link
          href={enumsRoutes.HOME}
          className={styles.logo}
          aria-label="Better Health, página inicial"
        />
        <Nav />
        <button
          type="button"
          className={styles.menuButton}
          onClick={() => setMenuMobileIsVisible(true)}
          aria-label="Abrir menu"
          aria-expanded={menuMobileIsVisible}
        >
          <MdMenu size={28} />
        </button>
      </div>
      <MenuMobile
        menuMobileIsVisible={menuMobileIsVisible}
        setMenuMobileIsVisible={setMenuMobileIsVisible}
      />
    </header>
  )
}
