// 按菜谱分类排列。食材图形按从底层到点缀的顺序绘制。
export const savory = {
  // 炒菜
  'stir-fried-f78c6d9f03071030': ['plate', 'dry', 'cabbage:14', 'egg:10', 'carrot:6:0.72'], // 包菜炒鸡蛋
  'stir-fried-85ad920bb2c1449e': ['oval', 'dry', 'bamboo-shoot:12:0.94', 'pork:7:0.82', 'scallion:5:0.85', 'chili:5:0.54'], // 小炒脆笋
  'stir-fried-02c79f8daeb6c2c3': ['plate', 'dry', 'yam:12', 'ear:9:0.96', 'carrot:6:0.82'], // 山药炒木耳
  'stir-fried-0b7ce55dcf4e46da': ['oval', 'dry', 'stem:10:0.9', 'beef:11:1.07', 'chili:7:0.57'], // 爆炒牛肉
  'stir-fried-e7dc73e8f462cb88': ['bowl', 'dark', 'chicken:10:1.1', 'bean:17:0.82', 'scallion:5:0.77'], // 经典毛豆烧鸡
  'stir-fried-cdf6bde4f9d6a4c7': ['oval', 'dry', 'carrot:17:0.74', 'shred:11:0.94', 'scallion:4:0.75'], // 胡萝卜炒肉丝
  'stir-fried-83ce6f2fdbc724b9': ['plate', 'dry', 'stem:15:0.98', 'ear:9', 'chili:4:0.66'], // 蒜苔炒木耳
  'stir-fried-2db7a07d1aaeed2e': ['oval', 'dry', 'stem:14:0.97', 'bean-curd:9:0.97', 'chili:6:0.68'], // 蒜苔炒香干
  'stir-fried-9f2274aee5b910d1': ['plate', 'dry', 'stem:11:0.94', 'gizzard:12:0.86', 'chili:8:0.62', 'garlic:4:0.57'], // 蒜苔炒鸡胗
  'stir-fried-eb7981e8f66db21b': ['plate', 'dry', 'yellow-stem:18:0.92', 'egg:9:1.05', 'chili:5:0.69'], // 蒜黄炒鸡蛋
  'stir-fried-f64189e9198bf3bf': ['plate', 'dry', 'bean:17:0.94', 'shrimp:8:0.88', 'chili:4:0.61'], // 蚕豆炒虾仁
  'stir-fried-814765d3b06cc1ac': ['oval', 'dry', 'broccoli:10', 'white-chicken:9:0.9', 'carrot:5:0.76'], // 西兰花炒鸡胸肉
  'stir-fried-d73818d14ec0e1ad': ['plate', 'dry', 'stem:12:0.96', 'carrot:6:0.79', 'shrimp:9:0.91'], // 西芹炒虾仁
  'stir-fried-d149ed51db030836': ['plate', 'dry', 'greens:15:1.06', 'tofu-skin:7:0.88'], // 豆皮毛白菜
  'stir-fried-9d99d4a1862efec5': ['plate', 'dry', 'cabbage:17:0.93', 'garlic:4:0.58', 'chili:8:0.59'], // 酸辣包菜
  'stir-fried-acaa5a4a674f7648': ['oval', 'dry', 'cabbage:12:1.13', 'stem:7:0.83', 'chili:6:0.56'], // 酸辣大白菜，菜梗单独铺一层
  'stir-fried-df7e6db801d04ab0': ['plate', 'dry', 'bean:18:0.95', 'pepper:10:0.8', 'garlic:3:0.6'], // 青椒毛豆米
  'stir-fried-77b937d605e6da7a': ['oval', 'dry', 'greens:14:1.07', 'mushroom:7:0.94'], // 香菇青菜
  'stir-fried-dce0a637283e6f36': ['bowl', 'dark', 'pork:10:1.12', 'quail-egg:7:1.03', 'greens:3:0.71'], // 鹌鹑蛋红烧肉
  'stir-fried-5611dbacc01a32c9': ['plate', 'dry', 'cucumber:13:0.94', 'sausage:9:0.89', 'garlic:4:0.57'], // 黄瓜炒红肠

  // 蒸菜
  'steamed-fc622560b9cb414e': ['oval', 'steam', 'fish-head:1:2.25', 'chili:15:0.78', 'scallion:6:0.56'], // 剁椒鱼头（草鱼头版）
  'steamed-1701ad62df026a83': ['bowl', 'steam', 'meatball:1:2.15', 'yolk:1:1.12', 'scallion:4:0.55'], // 咸蛋黄狮子头（蒸制版）
  'steamed-98a6878dde4d52f4': ['steamer', 'steam', 'glutinous-ball:4:1.28', 'scallion:4:0.5'], // 珍珠糯米肉丸
  'steamed-136c93bdc57ccc5c': ['bowl', 'red', 'tomato:8:0.97', 'meatball:5:1.22', 'mushroom:7:0.78'], // 番茄菌菇肉丸
  'steamed-3079b12221b8f5f4': ['bowl', 'gold', 'tofu-skin:4:1.47', 'scallion:5:0.55'], // 百叶包肉，底汁用老鸡汤
  'steamed-b7b8f7e112f212f8': ['bowl', 'steam', 'meat-patty:1:2.65', 'steamed-egg:1:1.48', 'scallion:4:0.54', 'chili:3:0.47'], // 肉饼蒸蛋（常规版）
  'steamed-7f0f6afaf640b471': ['bowl', 'steam', 'meat-patty:1:2.65', 'yam:6:0.32', 'steamed-egg:1:1.48', 'scallion:4:0.54', 'chili:3:0.47'], // 肉饼蒸蛋（马蹄版），白色小粒表现马蹄
  'steamed-ed0a2a1aa0746bde': ['oval', 'gold', 'chicken:9:1.02', 'white-chicken:4:0.86', 'scallion:8:0.63'], // 葱油鸡（小母鸡版）
  'steamed-3321771b1d5dfb32': ['oval', 'gold', 'white-chicken:12:1.03', 'scallion:8:0.62'], // 葱油鸡（白切鸡版）
  'steamed-0f75b3d29da776e1': ['oval', 'gold', 'white-chicken:8:1.23', 'scallion:8:0.64'], // 葱油鸡（鸡排腿版），切块较宽
  'steamed-f1bf0e9bebaf26c7': ['plate', 'steam', 'pumpkin:10:1.14', 'date:1:0.95'], // 蒸南瓜
  'steamed-b4ae180dc0103e20': ['bowl', 'dark', 'tofu:10:1.13'], // 蒸嫩豆腐，出锅淋豉油
  'steamed-855b5f28b9710e9d': ['oval', 'dark', 'fish:7:1.22', 'chili:5:0.66', 'scallion:6:0.68'], // 豉汁鱼块
  'steamed-0fc1243971279d26': ['bowl', 'steam', 'pea:18:0.95', 'pork:8:0.52', 'carrot:5:0.52'], // 豌豆肉末
  'steamed-e9b8a94cdabdcd13': ['bowl', 'steam', 'bean:18:1.03', 'pepper:8:0.69'], // 青椒蒸豆米
  'steamed-e89640d24516deba': ['oval', 'steam', 'bean-curd:11:1.05', 'sausage:8:0.92'], // 香肠蒸豆干
  'steamed-a2ce5eded3e3f75a': ['oval', 'red', 'chicken:9:1.02', 'white-chicken:4:0.86', 'garlic:4:0.5', 'scallion:6:0.56'], // 香辣红油鸡（小母鸡版）
  'steamed-096bf91e232b970c': ['oval', 'red', 'white-chicken:12:1.03', 'garlic:4:0.5', 'scallion:6:0.56'], // 香辣红油鸡（白切鸡版）
  'steamed-cfcc30e0049dcfeb': ['oval', 'red', 'white-chicken:8:1.23', 'garlic:4:0.5', 'scallion:6:0.56'], // 香辣红油鸡（鸡排腿版），切块较宽

  // 炖菜
  'stewed-88b7853a8487e904': ['bowl', 'dark', 'chicken:10:1.04', 'mushroom:10:0.89'], // 小鸡炖蘑菇
  'stewed-84f2dfd34cfb5edf': ['bowl', 'red', 'chicken:10:1.04', 'rice-cake:9:0.98', 'chili:5:0.58'], // 甜辣辣年糕烧鸡
  'stewed-aed5111066c6032b': ['bowl', 'dark', 'wintermelon:13:1.06', 'garlic:4:0.63', 'chili:5:0.56'], // 红烧冬瓜
  'stewed-05c7eefb3e14677f': ['bowl', 'dark', 'pork:4:0.67', 'bean-curd:12:1.12', 'ear:6:0.86', 'garlic:4:0.59'], // 肉汁素鸡，汤料含少量肉片
  'stewed-51c558f77b16694d': ['bowl', 'red', 'greens:8:0.74', 'blood-curd:8:1.02', 'tofu:8:1.07', 'scallion:5:0.85', 'chili:5:0.5'], // 酸菜血旺豆腐
  'stewed-664270fb0f62d5fe': ['bowl', 'dark', 'chicken:11:1.08', 'chestnut:9:1.05', 'chili:4:0.55'], // 金秋板栗烧鸡
  'stewed-6c5ebd8bf2728af5': ['bowl', 'gold', 'egg:13:0.96', 'fish:10:0.49', 'scallion:6:0.71'], // 银鱼浦鸡蛋，小鱼片代银鱼

  // 砂锅菜
  'clay-pot-4ede8927bb4bfe2c': ['clay', 'gold', 'noodles:5:0.83', 'greens:8:0.79', 'mushroom:6:0.64', 'fish:10:1.01', 'scallion:5:0.57'], // 砂锅老坛酸菜鱼
  'clay-pot-dcd7d357447bb8fb': ['clay', 'dark', 'bean-curd:13:1.04', 'ear:7:0.86', 'pepper:6:0.69', 'garlic:3:0.58'], // 砂锅肉汁素鸡
  'clay-pot-b2c71063d3b5151d': ['clay', 'green', 'tofu:12:1.06', 'chicken:9:0.98', 'pepper:8:0.73'], // 砂锅豆花鸡
  'clay-pot-9d9729d4c2ff661b': ['clay', 'red', 'onion:8:0.91', 'fry:8:0.72', 'squid:10:1.06', 'chili:5:0.63', 'scallion:4:0.56'], // 砂锅香辣鱿鱼，薯条形代焯过的土豆条

  // 汤品
  'soup-cd1b6c05ee3dd67f': ['bowl', 'gold', 'chicken:4:1.06', 'yam:7:1.05', 'lotus-seed:6:0.85', 'date:3:0.86'], // 山药莲子鸡汤
  'soup-8075cd4c5c3d5060': ['bowl', 'gold', 'chicken:7:1.23'], // 老鸡汤
  'soup-448d7fe3a9fc54d9': ['bowl', 'gold', 'chicken:4:1.06', 'mushroom:9:0.82'], // 菌菇鸡汤
  'soup-04f9d4e25dbfa3a5': ['bowl', 'gold', 'chicken:12:0.78'], // 金牌老母鸡汤，鸡肉剁小块

  // 卤味
  'braised-bfc5f61ee2537c8d': ['plate', 'dark', 'sausage:8:1.23'], // 卤肉肠
  'braised-45303b71c251dc9f': ['bowl', 'dark', 'meatball:1:2.18', 'yolk:1:1.12'], // 咸蛋黄狮子头（卤制版）
  'braised-f5aa42a42873fbf8': ['oval', 'dark', 'pork:6:1.42'], // 把子肉
  'braised-2eb6e76e6a7be222': ['plate', 'dark', 'kelp:12:1.04'], // 海带结
  'braised-8f1a3dba8e38117c': ['oval', 'dark', 'pepper:8:1.22'], // 薄皮青椒

  // 烫菜
  'blanched-afb4fbd2fa62629f': ['oval', 'dry', 'shrimp:8:1.17', 'scallion:5:0.58'], // 白灼虾（8只）
  'blanched-d36b33e949daf8b8': ['plate', 'dry', 'greens:14:1.12'], // 葱油生菜，宽叶为主
  'blanched-34cc51991a93a12b': ['oval', 'dry', 'stem:8:1.02', 'greens:10:0.94'], // 葱油青菜，露出菜梗

  // 铜锅菜
  'hot-pot-f4366cfc89be4fb6': ['copper', 'dark', 'onion:8:0.82', 'mushroom:8:0.69', 'beef:12:1.05'], // 铜锅安格斯肥牛
  'hot-pot-4df213d2cd4a4e0d': ['copper', 'red', 'cabbage:8:0.86', 'stem:6:0.76', 'ear:6:0.73', 'pork:11:0.97', 'chili:6:0.63', 'garlic:4:0.49', 'scallion:4:0.52'], // 铜锅川味水煮肉片
  'hot-pot-13a2d94ee8a544ed': ['copper', 'red', 'cabbage:6:0.79', 'mushroom:6:0.62', 'greens:5:0.67', 'tomato:8:0.98', 'shrimp-ball:8:0.96', 'scallion:4:0.53'], // 铜锅番茄虾滑
  'hot-pot-4f11ae4207a5ac59': ['copper', 'green', 'tofu:13:1.02', 'white-chicken:9:0.94', 'pepper:8:0.69'], // 铜锅豆花鸡

  // 炸制小吃
  'fried-ec89bce6336f3d9e': ['board', 'dry', 'sausage-link:2:1.66'], // 炸肉肠
  'fried-9f613c1b17e4cf7e': ['plate', 'dry', 'cutlet:1:2.55'], // 炸鸡排（普通鸡排）
  'fried-67b459dd7ed61599': ['board', 'dry', 'cutlet:1:2.35', 'seeds:9:0.52'], // 炸鸡排（调理鸡排），细粒代面包糠
  'fried-09897d5b25c7d4ed': ['plate', 'dry', 'wing:6:1.25'], // 脆皮鸡翅
  'fried-c7548b72b7ba30fe': ['board', 'dry', 'fry:18:1.03'], // 薯条
};
