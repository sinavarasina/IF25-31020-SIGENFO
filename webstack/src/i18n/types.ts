import type { ContentMessages } from './contentTypes'
import type { CoreMessages } from './coreTypes'

export { LOCALE_ORDER } from './coreTypes'
export type { CoreMessages, Locale, LocalePreference } from './coreTypes'
export type { ContentMessages } from './contentTypes'

export type Messages = CoreMessages & ContentMessages
