export default defineAppConfig({
  pages: ['pages/today/index', 'pages/catalog/index', 'pages/records/index'],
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
        pagePath: 'pages/today/index', text: '今天',
        iconPath: 'assets/tab-home.png', selectedIconPath: 'assets/tab-home-active.png',
      },
      {
        pagePath: 'pages/catalog/index', text: '今天吃什么',
        iconPath: 'assets/tab-chef-hat.png', selectedIconPath: 'assets/tab-chef-hat-active.png',
      },
      {
        pagePath: 'pages/records/index', text: '记录',
        iconPath: 'assets/tab-notes.png', selectedIconPath: 'assets/tab-notes-active.png',
      },
    ],
  },
});
