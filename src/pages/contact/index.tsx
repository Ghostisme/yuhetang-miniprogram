import { withLaunchNotice } from '../../components/LaunchNotice'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import OptionSelect from '../../components/OptionSelect'
import { t, useI18n } from '../../i18n'
import { useState } from 'react'
import { useDidShow } from '@tarojs/taro'
import { Text, View } from '@tarojs/components'
import { ContactChannels } from '../../components/CustomerService'
import PageState from '../../components/PageState'
import { useSite } from '../../hooks/useSite'
import { contactState, themeStyle } from '../../services/site'
import './index.scss'

function Contact() {
  const { locale } = useI18n()
  const { site, error, refresh } = useSite()
  const [storeId, setStoreId] = useState(contactState.storeId)
  useDidShow(() => setStoreId(contactState.storeId))
  if (!site) return <PageState error={t(error)} retry={() => { void refresh(true) }} />
  const stores = site.stores.filter(item => item.enabled)
  const store = stores.find(item => item.id === storeId)
  const names = [t('品牌客服 · 总部接待'), ...stores.map(item => item.name)]
  return <View className={`page contact-page locale-${locale}`} style={themeStyle(site)}>
    <View className='page-heading'><View className='customer-heading-top'><Text className='eyebrow'>ALWAYS HERE FOR YOU</Text><LanguageSwitcher compact /></View><View className='heading'>{t("您的需要，我们在听")}</View><View className='muted'>{t("预约、养护与到店安排，都可以在这里聊聊。")}</View></View>
    <View className='contact-center-body'>
      <OptionSelect title={t('接待门店')} options={names} value={stores.findIndex(item => item.id === store?.id) + 1} onChange={index => { const id = stores[index - 1]?.id || ''; contactState.storeId = id; setStoreId(id) }}><View className='contact-store-picker'><View><Text className='contact-store-label'>{t("接待门店")}</Text><View className='contact-store-name'>{store?.name || names[0]}</View></View><Text className='contact-store-change'>{t("切换 ›")}</Text></View></OptionSelect>
      <ContactChannels key={store?.id || 'brand'} site={site} storeId={store?.id} />
      <View className='contact-center-note'><Text>{t("每一次沟通，都认真对待")}</Text><View>{store?.hours ? t('门店营业时间 {hours}', { hours: store.hours }) : t('门店工作人员会在营业时间为您回复。')}</View></View>
    </View>
  </View>
}

export default withLaunchNotice(Contact)
