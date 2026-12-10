import { Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useEffect, useRef, useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import SwipeRow from '../../components/beui/SwipeRow';
import UndoNotice from '../../components/beui/UndoNotice';
import { openStockForPurchase } from '../../features/together/household';
import ButtonBase from '../../components/beui/ButtonBase';
import Icon from '../../components/beui/Icon';
import { formatIngredientAmount, type getShoppingList } from '../../features/recipes/shopping';
import { shoppingIngredientLabel } from './shoppingIngredientLabel';
import './shopping.css';

interface ShoppingListProps {
  list: ReturnType<typeof getShoppingList>;
  ingredientsStatus: 'loading' | 'error' | 'ready';
  open: boolean;
  inline?: boolean;
  recent: { id: string; name: string }[];
  undo?: string;
  onUndo: (id: string) => void;
  onDismissUndo: () => void;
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
          <View className="shopping-check" ariaHidden>
            {checked ? <Icon name="check-inverse" size={14} /> : null}
          </View>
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

type ShoppingContentProps = Omit<ShoppingListProps, 'open' | 'inline'> & {
  checked: Checklist;
  onToggle: (ingredient: Ingredient) => void;
};

function ShoppingContent({
  list: { dishes, ingredients, missingDishes }, ingredientsStatus, onOpenChange, onRemove, onOpenEntry, onRetry,
  checked, onToggle, recent, undo, onUndo, onDismissUndo,
}: ShoppingContentProps) {
  const [showDishes, setShowDishes] = useState(false);
  const [showBought, setShowBought] = useState(false);
  const [showRecent, setShowRecent] = useState(false);
  const [swipe, setSwipe] = useState('');
  const [settling, setSettling] = useState<Set<string>>(() => new Set());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const root = useRef<HTMLElement | null>(null);
  useEffect(() => () => { timers.current.forEach(clearTimeout); timers.current.clear(); }, []);
  const dishCount = `已选 ${dishes.length} 道菜`;
  const sections = ingredientSections.map((section) => ({
    ...section, rows: ingredients.filter(({ category }) => category === section.category),
  })).filter(({ rows }) => rows.length > 0);
  const isChecked = (ingredient: Ingredient) => checked.get(ingredient.key) === ingredient.checkVersion;
  const checkedCount = ingredients.filter(isChecked).length;
  const bought = ingredients.filter((ingredient) => isChecked(ingredient) && !settling.has(ingredient.key));
  const hasAmounts = ingredients.some(({ amount }) => amount);
  const hasCookingAmounts = ingredients.some(({ uses }) => uses.some(({ basis }) => basis === '工艺用量'));
  const listGuide = [
    hasAmounts ? '采购量按每道菜各做一份计算。' : '按计划份数备齐后勾选。',
    hasCookingAmounts ? '「制作步骤」的用量仅供参考，原文未注明份数。' : '',
  ].join('');

  function toggle(ingredient: Ingredient) {
    const key = ingredient.key;
    const active = timers.current.get(key);
    if (active) clearTimeout(active);
    timers.current.delete(key);
    if (!isChecked(ingredient)) {
      setSettling((current) => new Set(current).add(key));
      const timer = setTimeout(() => {
        timers.current.delete(key);
        const area = root.current;
        const focus = area?.contains(document.activeElement) ? document.activeElement : undefined;
        const currentRow = focus?.closest('.shopping-ingredient');
        const next = currentRow?.nextElementSibling?.querySelector<HTMLElement>('[role=button]');
        setSettling((current) => { const pending = new Set(current); pending.delete(key); return pending; });
        if (currentRow) {
          requestAnimationFrame(() => {
            if (currentRow.isConnected) return;
            (next?.isConnected ? next : area?.querySelector<HTMLElement>('.shopping-bought-toggle [role=button]'))?.focus();
          });
        }
      }, 300);
      timers.current.set(key, timer);
    } else if (active) {
      setSettling((current) => { const pending = new Set(current); pending.delete(key); return pending; });
    }
    onToggle(ingredient);
  }

  return (
    <View className="shopping-list" ref={process.env.TARO_ENV === 'h5' ? root : undefined}>
      {undo ? <UndoNotice key={undo} text="已移除菜谱" onUndo={() => onUndo(undo)} onExpire={onDismissUndo} /> : null}
      {dishes.length ? (
        <>
          <View className="shopping-toolbar">
            {ingredientsStatus === 'ready' && ingredients.length ? (
              <Text className="shopping-toolbar__count" ariaRole="status">已买 {checkedCount} / {ingredients.length} 项</Text>
            ) : null}
            <ButtonBase variant="ghost" expanded={showDishes} label={dishCount} onClick={() => setShowDishes((value) => !value)}>
              <Text>{dishCount}</Text>
              <Icon name={showDishes ? 'chevron-up' : 'chevron-down'} size={15} />
            </ButtonBase>
          </View>
          {showDishes ? (
            <View className="shopping-dishes" ariaRole="list" ariaLabel="已选菜品">
              {dishes.map(({ id, name }) => (
                <View ariaRole="listitem" key={id}>
                  <SwipeRow open={swipe === id} onOpenChange={(open) => setSwipe(open ? id : '')}
                    label={`从清单移除${name}`} onRemove={() => { setSwipe(''); onRemove(id); }}>
                    <ButtonBase variant="link" label={`查看菜谱 ${name}`} onClick={() => onOpenEntry(id)}>
                      <Text className="shopping-dish__name">{name}</Text>
                    </ButtonBase>
                  </SwipeRow>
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
              {sections.map((section) => ({ ...section, rows: section.rows.filter((row) => !isChecked(row) || settling.has(row.key)) }))
                .filter(({ rows }) => rows.length).map(({ title, hint, rows }) => (
                <View className="shopping-section" key={title}>
                  <View className="shopping-section__heading">
                    <Text className="shopping-section__title" ariaRole="heading">{title}</Text>
                    {hint ? <Text className="shopping-section__hint">{hint}</Text> : null}
                  </View>
                  <View ariaRole="list" ariaLabel={title}>
                    {rows.map((ingredient) => (
                      <ChecklistRow key={ingredient.key} ingredient={ingredient} checked={isChecked(ingredient)}
                        onToggle={() => toggle(ingredient)} onOpenEntry={onOpenEntry} />
                    ))}
                  </View>
                </View>
              ))}
              {bought.length ? (
                <View className="shopping-section">
                  <View className="shopping-bought-toggle">
                    <ButtonBase variant="row" expanded={showBought} onClick={() => setShowBought((visible) => !visible)}>
                      <Text>已买 · {bought.length} 项</Text>
                      <Icon name={showBought ? 'chevron-up' : 'chevron-down'} size={15} />
                    </ButtonBase>
                  </View>
                  {showBought ? <View ariaRole="list" ariaLabel="已买食材">
                    {bought.map((ingredient) => (
                      <ChecklistRow key={ingredient.key} ingredient={ingredient} checked
                        onToggle={() => toggle(ingredient)} onOpenEntry={onOpenEntry} />
                    ))}
                  </View> : null}
                </View>
              ) : null}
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
      {recent.length ? (
        <View className="shopping-section">
          <ButtonBase variant="link" expanded={showRecent} onClick={() => setShowRecent((shown) => !shown)}>最近移除 · {recent.length} 道</ButtonBase>
          {showRecent ? recent.map(({ id, name }) => (
            <View key={id} className="shopping-dish">
              <Text className="shopping-dish__name">{name}</Text>
              <ButtonBase variant="ghost" label={`恢复${name}`} onClick={() => onUndo(id)}>恢复</ButtonBase>
            </View>
          )) : null}
        </View>
      ) : null}
    </View>
  );
}

export default function ShoppingList({ open, inline, ...content }: ShoppingListProps) {
  const { list: { dishes }, onOpenChange, recent, undo, onUndo, onDismissUndo } = content;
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

  if (!dishes.length && !open && !recent.length) return null;

  if (inline) return (
    <View className="shopping-panel" ariaRole="region" ariaLabel="食材清单">
      <View className="shopping-panel__title">
        <Text ariaRole="heading">食材清单</Text>
        <ButtonBase variant="ghost" onClick={() => onOpenChange(false)}>关闭</ButtonBase>
      </View>
      <View className="shopping-panel__body beui-scrollbar">
        <ShoppingContent {...content} checked={checked} onToggle={toggleIngredient} />
      </View>
    </View>
  );

  return (
    <>
      {dishes.length || recent.length ? (
        <View className="shopping-bar" ariaHidden={process.env.TARO_ENV === 'weapp' && open}>
          {!open && undo ? <UndoNotice key={undo} text="已移除菜谱" onUndo={() => onUndo(undo)} onExpire={onDismissUndo} /> : null}
          <ButtonBase variant={dishes.length ? 'solid' : 'outline'} onClick={() => onOpenChange(true)}>
            {dishes.length ? `食材清单 · ${dishes.length} 道菜` : '食材清单 · 最近移除'}
          </ButtonBase>
        </View>
      ) : null}
      <BottomSheet title="食材清单" open={open} onOpenChange={onOpenChange} dragToDismiss>
        <ShoppingContent {...content} checked={checked} onToggle={toggleIngredient} />
      </BottomSheet>
    </>
  );
}
