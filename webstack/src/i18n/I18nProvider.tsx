import type { ReactNode } from 'react'
import { I18nContext } from './context'
import type { I18nState } from './context'

export function I18nProvider(props: { value: I18nState; children: ReactNode }) {
  return (
    <I18nContext.Provider value={props.value}>
      {props.children}
    </I18nContext.Provider>
  )
}
