import { Text, View } from '@tarojs/components';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import { formatIngredientAmount, type getShoppingList } from '../../features/recipes/shopping';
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

export default function ShoppingList({
  list, ingredientsStatus, open, onOpenChange, onRemove, onOpenEntry, onRetry,
}: ShoppingListProps) {
  const { dishes, ingredients, preview } = list;
  if (!dishes.length) return null;

  const summary = preview.map(({ name, use }) =>
    `${name} ${formatIngredientAmount(use)}${use.basis ? `／${use.basis}` : ''}`).join(' · ');
  const count = `已选 ${dishes.length} 道菜`;
  const ingredientCount = ingredientsStatus === 'ready' ? ` · ${ingredients.length} 种食材` : '';

  return (
    <>
      <View className="shopping-bar" ariaHidden={process.env.TARO_ENV === 'weapp' && open}>
        <View className="shopping-bar__summary" ariaRole="status">
          <Text className="shopping-bar__title">
            {dishes.length === 1 ? dishes[0].name : count + ingredientCount}
          </Text>
          {summary ? <Text className="shopping-bar__preview">{summary}</Text> : null}
        </View>
        <ButtonBase variant="solid" onClick={() => onOpenChange(true)}>查看清单</ButtonBase>
      </View>

      <BottomSheet title="食材清单" open={open} onOpenChange={onOpenChange}>
        <View className="shopping-list">
          <View className="shopping-dishes" ariaLabel="已选菜品">
            {dishes.map(({ id, name }) => (
              <View className="shopping-dish" key={id}>
                <Text className="shopping-dish__name">{name}</Text>
                <ButtonBase variant="ghost" label={`移除${name}`} onClick={() => onRemove(id)}>移除</ButtonBase>
              </View>
            ))}
          </View>

          <View ariaRole="list">
            {ingredients.map(({ key, name, archiveId, total, uses }) => (
              <View className="shopping-ingredient" ariaRole="listitem" key={key}>
                <View className="shopping-ingredient__header">
                  <Text className="shopping-ingredient__name">{name}</Text>
                  {total ? <Text className="shopping-ingredient__total">合计 {total}</Text> : null}
                </View>
                {uses.map((use, index) => (
                  <View className="shopping-usage" key={`${use.recipeId}-${index}`}>
                    <ButtonBase variant="link" label={`查看菜谱 ${use.recipeName}`} onClick={() => onOpenEntry(use.recipeId)}>
                      <Text>{use.recipeName}</Text>
                    </ButtonBase>
                    <View className="shopping-usage__measure">
                      <Text className={use.amount ? 'shopping-usage__amount' : undefined}>{formatIngredientAmount(use)}</Text>
                      {use.basis ? <Text>{use.basis}</Text> : null}
                    </View>
                  </View>
                ))}
                {archiveId ? (
                  <View className="shopping-archive">
                    <ButtonBase variant="link" label={`查看${name}配料档案`} onClick={() => onOpenEntry(archiveId)}>
                      配料档案
                    </ButtonBase>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
          {ingredientsStatus === 'loading' && <Text className="shopping-list__empty" ariaRole="status">正在加载食材…</Text>}
          {ingredientsStatus === 'error' && (
            <View className="shopping-list__empty shopping-list__retry">
              <Text ariaRole="status">食材加载失败</Text>
              <ButtonBase onClick={onRetry}>重试</ButtonBase>
            </View>
          )}
          {ingredientsStatus === 'ready' && !ingredients.length &&
            <Text className="shopping-list__empty">所选菜品的来源未列出食材。</Text>}
        </View>
      </BottomSheet>
    </>
  );
}
