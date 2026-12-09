export default defineAppConfig({
  pages: ['pages/journal/index', 'pages/home/index', 'pages/profile/index', 'pages/today/index', 'pages/catalog/index', 'pages/records/index'],
  subPackages: [{ root: 'package-recipe', pages: ['pages/detail/index'] }],
  window: {
    navigationBarTitleText: 'Cookmate',
    navigationBarBackgroundColor: '#f7f4ec',
    navigationBarTextStyle: 'black',
    backgroundColor: '#f7f4ec',
  },
  tabBar: {
    backgroundColor: '#f7f4ec',
    color: '#525d50',
    selectedColor: '#315740',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/journal/index', text: '首页',
        iconPath: 'assets/icons/tab-notebook.png', selectedIconPath: 'assets/icons/tab-notebook-active.png',
      },
      {
        pagePath: 'pages/home/index', text: '家',
        iconPath: 'assets/icons/tab-home-2.png', selectedIconPath: 'assets/icons/tab-home-2-active.png',
      },
      {
        pagePath: 'pages/profile/index', text: '我的',
        iconPath: 'assets/icons/tab-user-circle.png', selectedIconPath: 'assets/icons/tab-user-circle-active.png',
      },
    ],
  },
});
