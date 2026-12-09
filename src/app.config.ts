export default defineAppConfig({
  pages: ['pages/journal/index', 'pages/home/index', 'pages/profile/index', 'pages/today/index', 'pages/catalog/index', 'pages/records/index'],
  subPackages: [{ root: 'package-recipe', pages: ['pages/detail/index'] }],
  window: {
    navigationBarTitleText: 'Cookmate',
    navigationBarBackgroundColor: '#f8f7f3',
    navigationBarTextStyle: 'black',
    backgroundColor: '#f8f7f3',
  },
  tabBar: {
    backgroundColor: '#f8f7f3',
    color: '#55594f',
    selectedColor: '#33583a',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/journal/index', text: '首页',
        iconPath: 'assets/tab-home.png', selectedIconPath: 'assets/tab-home-active.png',
      },
      {
        pagePath: 'pages/home/index', text: '家',
        iconPath: 'assets/tab-household.png', selectedIconPath: 'assets/tab-household-active.png',
      },
      {
        pagePath: 'pages/profile/index', text: '我的',
        iconPath: 'assets/tab-profile.png', selectedIconPath: 'assets/tab-profile-active.png',
      },
    ],
  },
});
