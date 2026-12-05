// 每项依次为器皿、底色、配料图层，配料按从底到面的顺序排列。
export const staplesAndDrinks = {
  // 主食：汤面保留汤色，盖饭用米饭托住浇头。
  'staples-cd7adc79db72f99c': ['bowl', 'broth', 'kelp:5:.55', 'wonton:13', 'egg-ribbon:6:.7', 'scallion:7:.55'], // Q 弹虾滑馄饨
  'staples-a71d28eab053dc2e': [ // 五彩鸡丝拌面
    'bowl', 'green', 'noodles:13', 'egg-ribbon:6', 'cucumber:6:.75', 'sprout:6:.8', 'carrot:6:.65', 'shred:7:.75',
  ],
  'staples-557abfbafccd1334': ['bowl', 'broth', 'noodles:12', 'mushroom:8', 'white-chicken:5', 'scallion:7:.6'], // 姬松茸菌子鸡汤面
  'staples-cbb528b853c351ed': ['bowl', 'red', 'noodles:10', 'chicken:9:.8', 'chili:6:.75', 'greens:5', 'egg:1:1.25'], // 泡椒鸡杂面
  'staples-8f134189cb09afb9': [ // 笋子鸡丁盖饭（包菜版）
    'plate', 'rice', 'rice:24:.45', 'cabbage:7', 'stem:7:.75', 'chicken:10:.85', 'chili:6:.55', 'egg:1:1.3',
  ],
  'staples-22b3c0b1b4143491': [ // 笋子鸡丁盖饭（菜苔版）
    'plate', 'rice', 'rice:24:.45', 'greens:7:1.15', 'stem:7:.75', 'chicken:10:.85', 'chili:6:.55', 'egg:1:1.3',
  ],
  'staples-a541bfe4bfdc02b2': ['bowl', 'purple', 'rice:28:.45'], // 紫薯杂粮饭
  'staples-1f7a56dde5428f06': ['bowl', 'rice', 'rice:28:.45', 'sweet-potato:7:.65'], // 红米糙米红薯饭
  'staples-29ac981fb7f884d4': ['bowl', 'broth', 'noodles:12', 'greens:5', 'drumstick:1:1.75', 'egg:1:1.35', 'scallion:7:.65'], // 老母鸡汤面
  'staples-c375a494248c1ae6': ['plate', 'rice', 'rice:24:.45', 'tomato:9', 'egg-ribbon:9', 'drumstick:1:1.75'], // 西红柿炒鸡蛋盖饭
  'staples-72600b55c93f8528': ['bowl', 'amber', 'noodles:16', 'scallion:11:.7'], // 阳春面
  'staples-84f7a9bdb16d1e44': ['bowl', 'red', 'noodles:11', 'beef:9', 'greens:5:.75', 'scallion:6:.65'], // 香辣牛腩面
  'staples-6f80bd037fd0d75b': [ // 鱼香肉丝盖饭（包菜版）
    'plate', 'rice', 'rice:24:.45', 'cabbage:7', 'stem:8:.65', 'shred:11', 'carrot:7:.65', 'ear:6:.7', 'egg:1:1.3',
  ],
  'staples-36120df4f504aab9': [ // 鱼香肉丝盖饭（菜苔版）
    'plate', 'rice', 'rice:24:.45', 'greens:7:1.15', 'stem:8:.65', 'shred:11', 'carrot:7:.65', 'ear:6:.7', 'egg:1:1.3',
  ],
  'staples-6967fa3c750ce2c5': ['bowl', 'broth', 'noodles:13', 'chicken:11:.85', 'scallion:9:.65'], // 鸡杂手擀面

  // 早餐：蒸点用蒸笼，炸点露出金黄外皮。
  'breakfast-2109a77495147bea': ['bowl', 'porridge', 'rice:18:.48', 'pork:8:.55', 'preserved-egg:7:.75', 'scallion:8:.6'], // 皮蛋瘦肉粥
  'breakfast-16c644fd9ea8ea8c': ['plate', 'dry', 'fried-rice-cake:3:1.7'], // 糍糕
  'breakfast-33a57a5e00308d57': ['steamer', 'steam', 'rice-ball:2:1.75'], // 糯米杂谷饭团（奥尔良鸡肉馅）
  'breakfast-341ca1a259ee6714': ['steamer', 'steam', 'mantou:3:1.85'], // 老面馒头
  'breakfast-e42e31a047a50b10': ['steamer', 'steam', 'bun:4:1.55'], // 葱香酱肉包
  'breakfast-98ea8f775da70f18': ['board', 'dry', 'roll:3:1.7'], // 蔬菜鸡蛋卷饼
  'breakfast-e4161ce94a5b3d05': ['plate', 'dry', 'potato-cake:3:1.75'], // 香脆土豆丝饼
  'breakfast-569d9a74234aff66': ['oval', 'dry', 'spring-roll:4:1.55'], // 香脆春卷
  'breakfast-184d8af2f62ef212': ['steamer', 'steam', 'shaomai:5:1.4'], // 香菇猪肉烧麦
  'breakfast-b629c09bca0aa211': ['steamer', 'steam', 'green-bun:4:1.55'], // 香菇青菜包（菠菜面皮）
  'breakfast-7b4ccd08e7e75fff': ['bowl', 'broth', 'ear:8:.65', 'shred:8:.75', 'egg-ribbon:11:.85', 'greens:4:.55'], // 鸡丝沙汤
  'breakfast-82c72737522190bd': ['steamer', 'steam', 'wheat-bun:4:1.55'], // 黑全麦鸡丁包

  // 饮品：包装用无标识轮廓，甜羹画出可见配料。
  'drinks-a94287a5f0c69138': ['bottle', 'amber'], // 东方树叶（335mL）
  'drinks-fcdceb0f464482c8': ['bottle', 'clear'], // 农夫山泉矿泉水（运动盖）
  'drinks-935a34e0c980d599': ['bottle', 'red'], // 劲酒
  'drinks-ac3816e158d301d3': ['mug', 'white'], // 原味豆浆（冲调版本）
  'drinks-8a4fe120c91e48aa': ['glass', 'white'], // 原味豆浆（现磨版本）
  'drinks-ee6d48481a7565e6': ['glass', 'white'], // 奶皮子酸奶
  'drinks-0c8b1ff85e5ebffe': ['can', 'red'], // 摩登罐装可乐
  'drinks-0db83a5a99ecdcbc': ['can', 'orange'], // 摩登罐装芬达
  'drinks-a7a7344ce87f6f3b': ['can', 'green'], // 摩登罐装雪碧
  'drinks-7390c7e6185d0467': ['can', 'dark'], // 摩登零度可乐
  'drinks-89624a87e86e6bd2': ['mug', 'porridge'], // 猴头菇山药玉米糊
  'drinks-e8d55c3b391e5ff5': ['glass', 'gold'], // 精酿啤酒330mL
  'drinks-9c9555477b819c7a': ['bowl', 'amber', 'rice:18:.5', 'red-bean:11:.8'], // 红豆酒酿
  'drinks-8996b3982a8eace1': ['carton', 'white'], // 蒙牛纯牛奶（150mL）
  'drinks-1e89294538cbfe54': ['bowl', 'clear', 'rice:18:.45', 'egg-ribbon:12:.75'], // 酒酿蛋花甜羹
  'drinks-bda387a925b828ef': ['bowl', 'clear', 'silver-ear:7', 'pear:6:.95', 'seeds:7:.65'], // 银耳莲子炖梨
  'drinks-f7aafb37df34092f': ['can', 'silver'], // 雪花纯生啤酒（罐装）
};
