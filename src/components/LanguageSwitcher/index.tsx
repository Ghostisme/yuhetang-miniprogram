import { Button, Text, View } from '@tarojs/components'
import { chooseLanguage, useI18n } from '../../i18n'
import './index.scss'

export default function LanguageSwitcher({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  const { locale, languageName } = useI18n()
  return <View className={`language-switcher${compact ? ' compact' : ''}${light ? ' light' : ''}`}>
    <Button className='language-button' hoverClass='language-button-hover' aria-label='中文 / English / 日本語' onClick={() => { void chooseLanguage() }}>
      <View className='language-globe'><View className='language-meridian' /><View className='language-equator' /></View>
      <Text className='language-name'>{locale === 'en' ? 'English' : languageName}</Text><View className='language-chevron' />
    </Button>
  </View>
}
