import { PageMeta, Text, View } from '@tarojs/components';
import Taro, { useDidHide, useDidShow } from '@tarojs/taro';
import { useEffect, useMemo, useState } from 'react';
import ButtonBase from '../../components/beui/ButtonBase';
import Input from '../../components/beui/Input';
import Tabs from '../../components/beui/Tabs';
import { listCategories, recipeDisplayName, searchRecipes } from '../../features/recipes/catalog';
import { openRecipeEntry } from '../../features/recipes/routes';
import { getShoppingList, validShoppingSelection } from '../../features/recipes/shopping';
import ShoppingList from './ShoppingList';
import './index.css';

const pageSize = 24;
const categories = listCategories();
const categoryTabs = [{ id: '', name: '全部' }, ...categories];
const categoryNames = new Map(categories.map(({ id, name }) => [id, name]));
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
  const sheetVisible = pageVisible && sheetOpen && selected.length > 0;
  const results = useMemo(() => searchRecipes({ categoryId, keyword }), [categoryId, keyword]);
  const shopping = useMemo(() => getShoppingList(selected), [selected]);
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
    if (selected.length === 1) setSheetOpen(false);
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
        <View className={`catalog${selected.length ? ' catalog--shopping' : ''}`} ariaHidden={process.env.TARO_ENV === 'weapp' && sheetVisible}>
          <View className="catalog-header">
            <Text className="catalog-title" ariaRole="heading">菜谱</Text>
            <Input value={keyword} placeholder="搜索菜名或食材" onChange={updateKeyword} />
          </View>

          <Tabs label="菜谱分类" value={categoryId} items={categoryTabs} onChange={selectCategory} />

          {results.length ? (
            <View className="catalog-results">
              {results.slice(0, visibleCount).map((recipe) => {
                const name = recipeDisplayName(recipe);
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

        <ShoppingList
          list={shopping}
          open={sheetVisible}
          onOpenChange={setSheetOpen}
          onRemove={removeRecipe}
          onOpenEntry={(id) => void openEntry(id)}
        />
      </View>
    </>
  );
}
