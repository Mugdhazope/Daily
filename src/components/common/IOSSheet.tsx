import { Drawer, Modal } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactNode } from 'react'
import styles from './IOSSheet.module.css'

interface IOSSheetProps {
  opened: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  size?: string | number
}

export function IOSSheet({ opened, onClose, title, children, size = '92%' }: IOSSheetProps) {
  const isMobile = useMediaQuery('(max-width: 61.99em)')

  if (isMobile) {
    return (
      <Drawer
        opened={opened}
        onClose={onClose}
        position="bottom"
        title={title}
        size={size}
        padding="md"
        classNames={{ content: styles.drawer, header: styles.header, title: styles.title }}
        overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      >
        {children}
      </Drawer>
    )
  }

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={title}
      size="md"
      classNames={{ content: styles.modal, header: styles.header, title: styles.title }}
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
    >
      {children}
    </Modal>
  )
}
