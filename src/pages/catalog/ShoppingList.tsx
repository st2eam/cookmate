import { Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useEffect, useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import { openStockForPurchase } from '../../features/together/household';
import ButtonBase from '../../components/beui/ButtonBase';
import { formatIngredientAmount, type getShoppingList } from '../../features/recipes/shopping';
import { shoppingIngredientLabel } from './shoppingIngredientLabel';
import './shopping.css';

interface ShoppingListProps {
  list: ReturnType<typeof getShoppingList>;
  ingredientsStatus: 'loading' | 'error' | 'ready';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRemove: (id: string) => void;
  onOpenEntry: (id: string) => void;
  onRetry: () => void;
}

type Ingredient = ShoppingListProps['list']['ingredients'][number];

type OpenEntry = ShoppingListProps['onOpenEntry'];
type Checklist = Map<string, string>;
type IngredientUse = Ingredient['uses'][number];

const checklistKey = 'cookmate.shopping.checklist.v1';
const ingredientSections = [
  { category: 'main', title: '主食材' },
  { category: 'pantry', title: '调味料与常备', hint: '先查家里，缺的再买。' },
  { category: 'preparation', title: '烹调准备' },
];

function readChecklist(): Checklist {
  try {
    const saved: unknown = Taro.getStorageSync(checklistKey);
    if (Array.isArray(saved)) {
      return new Map(saved.filter((pair): pair is [string, string] =>
        Array.isArray(pair) && pair.length === 2 && pair.every((value) => typeof value === 'string')));
    }
  } catch {
    // The checklist still works in memory when storage is unavailable.
  }
  return new Map();
}

function hasReferenceAmount(use: IngredientUse) {
  return Boolean(use.amount || use.basis || use.uncertain);
}

function describeRecipeAmounts(uses: IngredientUse[], ingredient: Ingredient) {
  const detailed = uses.filter(hasReferenceAmount);
  if (!detailed.length) return ['未注明用量'];

  const label = shoppingIngredientLabel(ingredient.name);
  const groups = new Map<string, { name: string; basis?: string; amounts: string[] }>();
  for (const use of detailed) {
    const useLabel = shoppingIngredientLabel(use.sourceName ?? use.name);
    const name = useLabel === label ? '' : useLabel;
    const basis = use.basis === '工艺用量' ? '制作步骤' : use.basis;
    const key = JSON.stringify([name, basis]);
    const group = groups.get(key) ?? { name, basis, amounts: [] };
    if (!(ingredient.uses.length === 1 && ingredient.amount && use.amount === ingredient.amount)) {
      group.amounts.push(formatIngredientAmount(use));
    }
    groups.set(key, group);
  }
  return [...groups.values()].map(({ name, basis, amounts }) => (
    [name, amounts.join('、'), basis].filter(Boolean).join(' · ')
  ));
}

function IngredientNotes({ ingredient }: { ingredient: Ingredient }) {
  if (!ingredient.uses.some(hasReferenceAmount)) return null;

  const byRecipe = new Map<string, IngredientUse[]>();
  for (const use of ingredient.uses) {
    const records = byRecipe.get(use.recipeId);
    if (records) records.push(use);
    else byRecipe.set(use.recipeId, [use]);
  }

  return (
    <View className="shopping-ingredient__notes" ariaLabel="菜谱原文用量">
      {[...byRecipe].map(([id, uses]) => (
        <View key={id} className="shopping-ingredient__source">
          <Text className="shopping-ingredient__recipe">{uses[0].recipeName}</Text>
          <View className="shopping-ingredient__source-values">
            {describeRecipeAmounts(uses, ingredient).map((amount, index) => <Text key={index}>{amount}</Text>)}
          </View>
        </View>
      ))}
    </View>
  );
}

function ChecklistRow({ ingredient, checked, onToggle, onOpenEntry }: {
  ingredient: Ingredient; checked: boolean; onToggle: () => void; onOpenEntry: OpenEntry;
}) {
  const { amount, recipeLabel, archiveId } = ingredient;
  const name = shoppingIngredientLabel(ingredient.name);
  const purchaseAmount = amount ? `采购 ${amount}` : undefined;
  const label = [name, recipeLabel, purchaseAmount, checked ? '已备齐，取消标记' : '标为已备齐'].filter(Boolean).join('，');

  return (
    <View className="shopping-ingredient" ariaRole="listitem">
      <View className="shopping-ingredient__head">
        <ButtonBase variant="row" label={label} pressed={checked} onClick={onToggle}>
          <View className="shopping-check" ariaHidden />
          <View className="shopping-checklist__item">
            <Text className="shopping-ingredient__name">{name}</Text>
            {recipeLabel ? <Text className="shopping-ingredient__recipe-label">{recipeLabel}</Text> : null}
          </View>
          {purchaseAmount ? <Text className="shopping-checklist__amount">{purchaseAmount}</Text> : null}
        </ButtonBase>
        {archiveId ? (
          <View className="shopping-archive">
            <ButtonBase variant="link" label={`查看${name}配料档案`} onClick={() => onOpenEntry(archiveId)}>配料档案</ButtonBase>
          </View>
        ) : null}
      </View>
      {checked ? <ButtonBase variant="link" label={`将${name}记入库存`} onClick={() => {
        void openStockForPurchase(name);
      }}>记入库</ButtonBase> : null}
      <IngredientNotes ingredient={ingredient} />
    </View>
  );
}

type ShoppingContentProps = Omit<ShoppingListProps, 'open'> & {
  checked: Checklist;
  onToggle: (ingredient: Ingredient) => void;
};

function ShoppingContent({
  list: { dishes, ingredients, missingDishes }, ingredientsStatus, onOpenChange, onRemove, onOpenEntry, onRetry,
  checked, onToggle,
}: ShoppingContentProps) {
  const [showDishes, setShowDishes] = useState(false);
  const dishCount = `已选 ${dishes.length} 道菜`;
  const sections = ingredientSections.map((section) => ({
    ...section, rows: ingredients.filter(({ category }) => category === section.category),
  })).filter(({ rows }) => rows.length > 0);
  const isChecked = (ingredient: Ingredient) => checked.get(ingredient.key) === ingredient.checkVersion;
  const checkedCount = ingredients.filter(isChecked).length;
  const hasAmounts = ingredients.some(({ amount }) => amount);
  const hasCookingAmounts = ingredients.some(({ uses }) => uses.some(({ basis }) => basis === '工艺用量'));
  const listGuide = [
    hasAmounts ? '采购量按每道菜各做一份计算。' : '按计划份数备齐后勾选。',
    hasCookingAmounts ? '「制作步骤」的用量仅供参考，原文未注明份数。' : '',
  ].join('');

  return (
    <View className="shopping-list">
      {dishes.length ? (
        <>
          <View className="shopping-toolbar">
            {ingredientsStatus === 'ready' && ingredients.length ? (
              <Text className="shopping-toolbar__count" ariaRole="status">已备齐 {checkedCount} / {ingredients.length} 项</Text>
            ) : null}
            <ButtonBase variant="ghost" expanded={showDishes} label={dishCount} onClick={() => setShowDishes((value) => !value)}>
              <Text>{dishCount}</Text>
              <View className={`shopping-chevron${showDishes ? ' shopping-chevron--expanded' : ''}`} ariaHidden />
            </ButtonBase>
          </View>
          {showDishes ? (
            <View className="shopping-dishes" ariaRole="list" ariaLabel="已选菜品">
              {dishes.map(({ id, name }) => (
                <View className="shopping-dish" ariaRole="listitem" key={id}>
                  <ButtonBase variant="link" label={`查看菜谱 ${name}`} onClick={() => onOpenEntry(id)}>
                    <Text className="shopping-dish__name">{name}</Text>
                  </ButtonBase>
                  <ButtonBase variant="ghost" label={`移除${name}`} onClick={() => onRemove(id)}>移除</ButtonBase>
                </View>
              ))}
            </View>
          ) : null}
          {ingredientsStatus === 'ready' && missingDishes.length ? (
            <View className="shopping-unlisted">
              <Text className="shopping-guide" ariaRole="status">这些菜谱没有可列入清单的食材，请打开原文确认。</Text>
              {missingDishes.map(({ id, name }) => (
                <ButtonBase key={id} variant="link" onClick={() => onOpenEntry(id)}>{name}</ButtonBase>
              ))}
            </View>
          ) : null}
          {ingredients.length ? (
            <View className="shopping-checklist">
              <Text className="shopping-guide">{listGuide}</Text>
              {sections.map(({ title, hint, rows }) => (
                <View className="shopping-section" key={title}>
                  <View className="shopping-section__heading">
                    <Text className="shopping-section__title" ariaRole="heading">{title}</Text>
                    {hint ? <Text className="shopping-section__hint">{hint}</Text> : null}
                  </View>
                  <View ariaRole="list" ariaLabel={title}>
                    {rows.map((ingredient) => (
                      <ChecklistRow key={ingredient.key} ingredient={ingredient} checked={isChecked(ingredient)}
                        onToggle={() => onToggle(ingredient)} onOpenEntry={onOpenEntry} />
                    ))}
                  </View>
                </View>
              ))}
            </View>
          ) : null}
          {ingredientsStatus === 'loading' && <Text className="shopping-list__empty" ariaRole="status">正在加载食材…</Text>}
          {ingredientsStatus === 'error' && (
            <View className="shopping-list__empty shopping-list__retry">
              <Text ariaRole="status">食材暂时没加载出来</Text>
              <ButtonBase onClick={onRetry}>重新加载食材</ButtonBase>
            </View>
          )}
        </>
      ) : (
        <View className="shopping-list__retry shopping-list__empty">
          <Text>清单现在空了。</Text>
          <ButtonBase onClick={() => onOpenChange(false)}>继续选菜</ButtonBase>
        </View>
      )}
    </View>
  );
}

export default function ShoppingList({ open, ...content }: ShoppingListProps) {
  const { list: { dishes, ingredients }, ingredientsStatus, onOpenChange } = content;
  const [checked, setChecked] = useState(readChecklist);

  useEffect(() => {
    try {
      Taro.setStorageSync(checklistKey, [...checked]);
    } catch {
      // A failed write does not undo the current checklist.
    }
  }, [checked]);

  function toggleIngredient({ key, checkVersion }: Ingredient) {
    setChecked((current) => {
      const next = new Map(current);
      if (next.get(key) === checkVersion) next.delete(key);
      else next.set(key, checkVersion);
      return next;
    });
  }

  if (!dishes.length && !open) return null;

  const count = `已选 ${dishes.length} 道菜`;
  const ingredientCount = ingredientsStatus === 'ready' ? ` · ${ingredients.length} 项` : '';

  return (
    <>
      {dishes.length ? (
        <View className="shopping-bar" ariaHidden={process.env.TARO_ENV === 'weapp' && open}>
          <View className="shopping-bar__summary" ariaRole="status">
            <Text className="shopping-bar__title">{count + ingredientCount}</Text>
            {dishes.length === 1 ? <Text className="shopping-bar__preview">{dishes[0].name}</Text> : null}
          </View>
          <ButtonBase variant="solid" onClick={() => onOpenChange(true)}>查看清单</ButtonBase>
        </View>
      ) : null}
      <BottomSheet title="食材清单" open={open} onOpenChange={onOpenChange}>
        <ShoppingContent {...content} checked={checked} onToggle={toggleIngredient} />
      </BottomSheet>
    </>
  );
}
