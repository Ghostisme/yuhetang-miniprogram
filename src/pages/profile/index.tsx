import { withLaunchNotice } from '../../components/LaunchNotice'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import { dialogLabels, t, useI18n } from '../../i18n'
import Taro from '@tarojs/taro'
import { Button, Text, View } from '@tarojs/components'
import CustomerProfileCard from '../../components/CustomerProfile'
import { CustomerLoginHero } from '../../components/CustomerLogin'
import { useCustomerSession } from '../../hooks/useCustomerSession'
import { memberEdition, memberHome } from '../../utils/client-edition'
import { logout } from '../../services/api'
import './index.scss'

function Profile() {
  const { locale } = useI18n()
  const signedIn = useCustomerSession()
  async function signOut() {
    const result = await Taro.showModal({ ...dialogLabels('退出登录'), title: t('退出当前登录'), content: t('退出后不会删除您的会员资料、余额与消费记录。') })
    if (result.confirm) logout()
  }
  return <View className={`page profile-page locale-${locale}`}>{signedIn ? <View className='section'><View className='customer-heading-top'><Text className='eyebrow'>YOUR PROFILE</Text><LanguageSwitcher compact /></View><View className='heading'>{t(memberEdition ? '我的资料' : '个人资料')}</View><CustomerProfileCard showWallet={!memberEdition} />{memberEdition && <View className='member-profile-links'><Button className='secondary' onClick={() => { void Taro.navigateTo({ url: '/pages/legal/index?kind=privacy' }) }}>{t('隐私说明')}</Button><Button className='secondary' onClick={() => { void Taro.navigateTo({ url: '/pages/legal/index?kind=terms' }) }}>{t('用户协议')}</Button><Button className='secondary' onClick={() => { void signOut() }}>{t('退出登录')}</Button></View>}<Button className='secondary' onClick={() => { if (Taro.getCurrentPages().length > 1) void Taro.navigateBack(); else void Taro.switchTab({ url: memberEdition ? memberHome : '/pages/orders/index' }) }}>{t("返回")}</Button></View> : <CustomerLoginHero withTabbar={memberEdition} onSignedIn={() => {}} />}</View>
}

export default withLaunchNotice(Profile)
