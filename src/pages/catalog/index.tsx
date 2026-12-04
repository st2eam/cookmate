import { PageMeta, Text, View } from '@tarojs/components';
import Taro, { useDidHide, useDidShow } from '@tarojs/taro';
import { useEffect, useMemo, useState } from 'react';
import ButtonBase from '../../components/beui/ButtonBase';
import Input from '../../components/beui/Input';
import Tabs from '../../components/beui/Tabs';
import { createCatalog } from '../../features/recipes/catalog';
import { openRecipeEntry } from '../../features/recipes/routes';
import { getShoppingList, validShoppingSelection } from '../../features/recipes/shopping';
import { useRecipeResource } from '../../features/recipes/useRecipeResource';
import ShoppingList from './ShoppingList';
import './index.css';

const pageSize = 24;
const storageKey = 'cookmate.shopping.selection.v1';

function restoreSelection() {
  try {
    return validShoppingSelection(Taro.getStorageSync(storageKey));
  } catch {
    return [];
  }
}

export default function CatalogPage() {
  const [categoryId, setCategoryId] = useState('');
  const [keyword, setKeyword] = useState('');
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [selected, setSelected] = useState(restoreSelection);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const { result: catalogResult, retry: retryCatalog } = useRecipeResource('catalog');
  const catalogData = catalogResult.status === 'ready' ? catalogResult.data : undefined;
  const catalog = useMemo(() => catalogData && createCatalog(catalogData), [catalogData]);
  const categoryNames = useMemo(() => new Map(catalog?.categories.map(({ id, name }) => [id, name])), [catalog]);
  const results = useMemo(() => catalog?.searchRecipes({ categoryId, keyword }) ?? [], [catalog, categoryId, keyword]);
  const hasSelection = selected.some((id) => catalog?.namesById.has(id));
  const { result: shoppingResult, retry: retryShopping } = useRecipeResource('shopping', '', hasSelection);
  const shoppingEntries = shoppingResult.status === 'ready' ? shoppingResult.data.entries : undefined;
  const shopping = useMemo(() =>
    catalog && getShoppingList(selected, catalog.namesById, shoppingEntries), [selected, catalog, shoppingEntries]);
  const sheetVisible = pageVisible && sheetOpen && hasSelection;
  const selectedIds = useMemo(() => new Set(selected), [selected]);

  useDidShow(() => setPageVisible(true));
  useDidHide(() => setPageVisible(false));

  useEffect(() => {
    try {
      Taro.setStorageSync(storageKey, selected);
    } catch {
      // React state still holds the selection for this visit.
    }
  }, [selected]);

  function toggleRecipe(id: string) {
    if (selectedIds.has(id)) {
      removeRecipe(id);
    } else {
      setSelected((current) => current.includes(id) ? current : [...current, id]);
    }
  }

  function removeRecipe(id: string) {
    setSelected((current) => current.filter((recipeId) => recipeId !== id));
    if (shopping?.dishes.length === 1) setSheetOpen(false);
  }

  async function openEntry(id: string) {
    setPageVisible(false);
    if (!await openRecipeEntry(id)) setPageVisible(true);
  }

  function selectCategory(id: string) {
    if (id === categoryId) return;
    setCategoryId(id);
    setVisibleCount(pageSize);
  }

  function updateKeyword(value: string) {
    setKeyword(value);
    setVisibleCount(pageSize);
  }

  return (
    <>
      {process.env.TARO_ENV === 'weapp' ? <PageMeta pageStyle={sheetVisible ? 'overflow: hidden;' : ''} /> : null}
      <View className="cookmate-surface">
        <View className={`catalog${hasSelection ? ' catalog--shopping' : ''}`} ariaHidden={process.env.TARO_ENV === 'weapp' && sheetVisible}>
          <View className="catalog-header">
            <Text className="catalog-title" ariaRole="heading">菜谱</Text>
            <Input value={keyword} placeholder="搜索菜名或食材" onChange={updateKeyword} />
          </View>

          {catalog && (
            <Tabs label="菜谱分类" value={categoryId}
              items={[{ id: '', name: '全部' }, ...catalog.categories]} onChange={selectCategory} />
          )}

          {!catalog ? (
            <View className="catalog-empty">
              <Text ariaRole="status">{catalogResult.status === 'error' ? '菜谱加载失败' : '正在加载菜谱…'}</Text>
              {catalogResult.status === 'error' && <ButtonBase onClick={retryCatalog}>重试</ButtonBase>}
            </View>
          ) : results.length ? (
            <View className="catalog-results">
              {results.slice(0, visibleCount).map((recipe) => {
                const name = catalog.namesById.get(recipe.id) ?? recipe.name;
                const checked = selectedIds.has(recipe.id);
                return (
                  <View className="catalog-row" key={recipe.id}>
                    <ButtonBase
                      variant="row"
                      pressed={checked}
                      label={process.env.TARO_ENV === 'weapp' ? `${checked ? '取消选择' : '加入清单'}${name}` : name}
                      onClick={() => toggleRecipe(recipe.id)}
                    >
                      <View className="catalog-checkbox" ariaHidden />
                      <Text className="catalog-recipe-name">{name}</Text>
                      {!categoryId && <Text className="catalog-row-category" ariaHidden>{categoryNames.get(recipe.categoryId)}</Text>}
                    </ButtonBase>
                    <ButtonBase variant="ghost" label={`查看${name}详情`} onClick={() => void openEntry(recipe.id)}>详情</ButtonBase>
                  </View>
                );
              })}
              {visibleCount < results.length ? (
                <View className="catalog-more">
                  <ButtonBase onClick={() => setVisibleCount((count) => count + pageSize)}>
                    <Text>加载更多</Text>
                  </ButtonBase>
                </View>
              ) : null}
            </View>
          ) : (
            <View className="catalog-empty">
              <Text ariaRole="status">没有找到符合条件的菜谱</Text>
            </View>
          )}
        </View>

        {shopping && (
          <ShoppingList
            list={shopping}
            ingredientsStatus={shoppingResult.status}
            open={sheetVisible}
            onOpenChange={setSheetOpen}
            onRemove={removeRecipe}
            onOpenEntry={(id) => void openEntry(id)}
            onRetry={retryShopping}
          />
        )}
      </View>
    </>
  );
}
