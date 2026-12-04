export default defineAppConfig({
  pages: ['pages/catalog/index'],
  subPackages: [{ root: 'package-recipe', pages: ['pages/detail/index'] }],
  window: {
    navigationBarTitleText: 'Cookmate',
    navigationBarBackgroundColor: '#f8f7f3',
    navigationBarTextStyle: 'black',
    backgroundColor: '#f8f7f3',
  },
});
