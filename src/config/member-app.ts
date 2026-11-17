// This is the complete public member product, used unchanged for review and release.
// Booking and service pages are absent from its native route manifest.
export const memberAppConfig = {
  pages: ['pages/member/index', 'pages/consumption/index', 'pages/profile/index', 'pages/wallet/index', 'pages/login/index', 'pages/legal/index'],
  window: { navigationBarTitleText: '裕和堂会员中心', navigationBarBackgroundColor: '#faf9f3', navigationBarTextStyle: 'black' as const, backgroundColor: '#faf9f3' },
  tabBar: {
    color: '#8b9788', selectedColor: '#405c49', backgroundColor: '#faf9f3', borderStyle: 'white' as const,
    list: [
      { pagePath: 'pages/member/index', iconPath: 'assets/tabbar/home.png', selectedIconPath: 'assets/tabbar/home-active.png', text: '会员中心' },
      { pagePath: 'pages/consumption/index', iconPath: 'assets/tabbar/orders.png', selectedIconPath: 'assets/tabbar/orders-active.png', text: '消费记录' },
      { pagePath: 'pages/profile/index', iconPath: 'assets/tabbar/profile.png', selectedIconPath: 'assets/tabbar/profile-active.png', text: '我的资料' },
    ],
  },
  style: 'v2' as const, lazyCodeLoading: 'requiredComponents' as const,
}
