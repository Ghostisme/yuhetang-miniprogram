import { useEffect, useRef, useState } from 'react'
import Taro, { useDidHide, useDidShow } from '@tarojs/taro'
import { Button, ScrollView, Text, View } from '@tarojs/components'
import { withLaunchNotice } from '../../components/LaunchNotice'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import CustomerProfileCard from '../../components/CustomerProfile'
import MemberBalanceSummary from '../../components/MemberBalanceSummary'
import { useCustomerSession } from '../../hooks/useCustomerSession'
import { openCustomerLogin, request, toastError } from '../../services/api'
import { t, useI18n } from '../../i18n'
import type { CustomerProfile } from '../../types'
import './index.scss'

function MemberHome() {
  const { locale } = useI18n(), signedIn = useCustomerSession()
  const [profile, setProfile] = useState<CustomerProfile | null>(null), [error, setError] = useState('')
  const sequence = useRef(0)
  async function loadProfile() {
    if (!signedIn) return
    const current = ++sequence.current
    try {
      const own = await request<CustomerProfile>('/api/me/profile')
      if (sequence.current === current) { setProfile(own); setError('') }
    } catch (cause) { if (sequence.current === current) setError((cause as Error).message) }
  }
  useEffect(() => {
    if (signedIn) void loadProfile()
    else { setProfile(null); setError('') }
    return () => { sequence.current++ }
  }, [signedIn])
  useDidShow(() => { void loadProfile() })
  useDidHide(() => { sequence.current++ })
  function openWallet() {
    void (signedIn ? Taro.navigateTo({ url: '/pages/wallet/index' }) : openCustomerLogin('/pages/wallet/index')).catch(toastError)
  }
  return <View className={`page member-page locale-${locale}`}>
    <View className='member-header'>
      <View className='customer-heading-top'><Text className='eyebrow'>YU Health · MEMBERSHIP</Text><LanguageSwitcher compact /></View>
      <View className='member-brand-row'><View className='member-seal' aria-hidden='true'>裕<Text>和</Text></View><View><View className='member-brand'>{t('裕和堂')}</View><Text className='member-brand-sub'>YU Health</Text></View></View>
      <View className='heading'>{t('会员中心')}</View><Text className='member-caption'>{t('余额、消费与资料，清楚掌握。')}</Text>
    </View>
    <ScrollView scrollY className='member-scroll'><View className='member-content'>
      {signedIn ? <>
        {error && <View className='member-error' role='alert'>{t(error)}<Button className='secondary' onClick={() => { void loadProfile() }}>{t('重新加载')}</Button></View>}
        {!profile && !error && <View className='member-help'>{t('正在加载…')}</View>}
        {profile && <><View className='member-greeting'>{t('您好，{name}', { name: profile.name || t('会员朋友') })}</View>{!profile.phoneVerified && <CustomerProfileCard showWallet={false} onChanged={setProfile} />}<MemberBalanceSummary phoneVerified={profile.phoneVerified} /></>}
      </> : <View className='member-welcome'>
        <Text className='member-welcome-kicker'>{t('您的会员服务')}</Text><View className='member-welcome-title'>{t('一处查看，心中有数。')}</View>
        <Text className='member-caption'>{t('登录并授权本人手机号，关联已有会员卡与消费记录。')}</Text>
        <Button className='primary member-sign-in' onClick={() => { void openCustomerLogin('/pages/member/index').catch(toastError) }}>{t('登录会员中心')}<Text aria-hidden='true'>→</Text></Button>
        <Text className='member-private-note'>{t('仅向本人展示关联的会员信息。')}</Text>
      </View>}
      <View className='member-shortcuts'>
        <Button className='member-shortcut' onClick={openWallet}><View className='member-shortcut-copy'><Text className='member-shortcut-title'>{t('会员余额')}</Text><Text>{t('按卡号与门店查看余额明细')}</Text></View><Text className='member-chevron' aria-hidden='true'>›</Text></Button>
        <Button className='member-shortcut' onClick={() => { void Taro.switchTab({ url: '/pages/consumption/index' }).catch(toastError) }}><View className='member-shortcut-copy'><Text className='member-shortcut-title'>{t('消费记录')}</Text><Text>{t('查询历史消费，按日期与门店筛选')}</Text></View><Text className='member-chevron' aria-hidden='true'>›</Text></Button>
        <Button className='member-shortcut' onClick={() => { void Taro.switchTab({ url: '/pages/profile/index' }).catch(toastError) }}><View className='member-shortcut-copy'><Text className='member-shortcut-title'>{t('我的资料')}</Text><Text>{t('维护称呼与授权手机号')}</Text></View><Text className='member-chevron' aria-hidden='true'>›</Text></Button>
      </View>
      <View className='member-help'><View>{t('查询说明')}</View><Text>{t('数据来自已登记或已同步的会员档案，未查询到账户不代表余额为零。')}</Text><Text>{t('如信息有误，请联系为您登记会员资料的门店核对。')}</Text></View>
      <View className='member-footer'><Text>© YU Health</Text><View><Button onClick={() => { void Taro.navigateTo({ url: '/pages/legal/index?kind=terms' }) }}>{t('用户协议')}</Button><Text>·</Text><Button onClick={() => { void Taro.navigateTo({ url: '/pages/legal/index?kind=privacy' }) }}>{t('隐私说明')}</Button></View></View>
    </View></ScrollView>
  </View>
}

export default withLaunchNotice(MemberHome)
