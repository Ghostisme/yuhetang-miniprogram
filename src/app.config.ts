import { memberAppConfig } from './config/member-app'

export default defineAppConfig(process.env.TARO_APP_EDITION === 'member' ? memberAppConfig : {
  pages: ['pages/home/index', 'pages/catalog/index', 'pages/stores/index', 'pages/contact/index', 'pages/orders/index', 'pages/booking/index', 'pages/chat/index', 'pages/store-detail/index', 'pages/login/index', 'pages/legal/index', 'pages/profile/index', 'pages/wallet/index', 'pages/consumption/index'],
  window: { navigationBarTitleText: '裕和堂', navigationBarBackgroundColor: '#faf9f3', navigationBarTextStyle: 'black', backgroundColor: '#faf9f3' },
  tabBar: {
    color: '#8b9788', selectedColor: '#405c49', backgroundColor: '#faf9f3', borderStyle: 'white',
    list: [{ pagePath: 'pages/home/index', iconPath: 'assets/tabbar/home.png', selectedIconPath: 'assets/tabbar/home-active.png', text: '首页' }, { pagePath: 'pages/catalog/index', iconPath: 'assets/tabbar/care.png', selectedIconPath: 'assets/tabbar/care-active.png', text: '养护' }, { pagePath: 'pages/stores/index', iconPath: 'assets/tabbar/stores.png', selectedIconPath: 'assets/tabbar/stores-active.png', text: '门店' }, { pagePath: 'pages/contact/index', iconPath: 'assets/tabbar/contact.png', selectedIconPath: 'assets/tabbar/contact-active.png', text: '客服' }, { pagePath: 'pages/orders/index', iconPath: 'assets/tabbar/orders.png', selectedIconPath: 'assets/tabbar/orders-active.png', text: '我的预约' }],
  },
  style: 'v2', lazyCodeLoading: 'requiredComponents',
})
