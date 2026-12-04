import { Image, PageMeta, ScrollView, Text, View } from '@tarojs/components';
import Taro, { useDidHide, useDidShow } from '@tarojs/taro';
import { useEffect, useMemo, useState, type PropsWithChildren } from 'react';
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

function ResultsScroll({ children, label }: PropsWithChildren<{ label: string }>) {
  const webProps = process.env.TARO_ENV === 'h5' ? { tabIndex: 0 } : {};
  return (
    <ScrollView {...webProps} className="catalog-results-scroll beui-scrollbar" scrollY ariaRole="region" ariaLabel={label}>
      {children}
    </ScrollView>
  );
}

interface RecipeRowProps {
  name: string;
  description?: string;
  imageUrl?: string;
  selected: boolean;
  onSelect: () => void;
  onDetails: () => void;
}

function RecipeRow({ name, description, imageUrl, selected, onSelect, onDetails }: RecipeRowProps) {
  const [failedImage, setFailedImage] = useState<string>();
  const showImage = imageUrl && imageUrl !== failedImage;
  return (
    <View className={`catalog-row${selected ? ' catalog-row--selected' : ''}`}>
      <ButtonBase
        variant="row"
        pressed={selected}
        label={process.env.TARO_ENV === 'weapp' ? `${selected ? '取消选择' : '加入清单'}${name}` : undefined}
        onClick={onSelect}
      >
        <View className="catalog-checkbox" ariaHidden />
        <View className="catalog-row-media" ariaHidden>
          {showImage ? (
            <Image className="catalog-row-image" src={imageUrl} mode="aspectFill" lazyLoad
              onError={() => setFailedImage(imageUrl)} />
          ) : <Text className="catalog-row-no-image">暂无图</Text>}
        </View>
        <View className="catalog-row-copy">
          <Text className="catalog-recipe-name">{name}</Text>
          {description ? <Text className="catalog-row-subtitle">{description}</Text> : null}
        </View>
      </ButtonBase>
      <ButtonBase variant="ghost" label={`查看${name}详情`} onClick={onDetails}>详情</ButtonBase>
    </View>
  );
}

export default function CatalogPage() {
  const [categoryId, setCategoryId] = useState('');
  const [keyword, setKeyword] = useState('');
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [selected, setSelected] = useState(restoreSelection);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [removedDish, setRemovedDish] = useState<{ id: string; name: string; index: number } | null>(null);
  const [pageVisible, setPageVisible] = useState(true);
  const { result: catalogResult, retry: retryCatalog } = useRecipeResource('catalog');
  const catalogData = catalogResult.status === 'ready' ? catalogResult.data : undefined;
  const catalog = useMemo(() => catalogData && createCatalog(catalogData), [catalogData]);
  const categoryNames = useMemo(() => new Map(catalog?.categories.map(({ id, name }) => [id, name])), [catalog]);
  const searching = Boolean(keyword.trim());
  const results = useMemo(
    () => catalog?.searchRecipes({ categoryId: searching ? undefined : categoryId, keyword }) ?? [],
    [catalog, searching, categoryId, keyword],
  );
  const recommendations = useMemo(() => catalog?.recommendRecipes() ?? [], [catalog]);
  const hasSelection = selected.some((id) => catalog?.namesById.has(id));
  const { result: shoppingResult, retry: retryShopping } = useRecipeResource('shopping', '', hasSelection);
  const shoppingEntries = shoppingResult.status === 'ready' ? shoppingResult.data.entries : undefined;
  const shopping = useMemo(() =>
    catalog && getShoppingList(selected, catalog.namesById, shoppingEntries), [selected, catalog, shoppingEntries]);
  const sheetVisible = pageVisible && sheetOpen && (hasSelection || Boolean(removedDish));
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
  }

  function removeFromSheet(id: string) {
    const name = catalog?.namesById.get(id);
    if (name) setRemovedDish({ id, name, index: selected.indexOf(id) });
    removeRecipe(id);
  }

  function undoRemoval() {
    if (!removedDish) return;
    setSelected((current) => current.includes(removedDish.id) ? current : [
      ...current.slice(0, removedDish.index), removedDish.id, ...current.slice(removedDish.index),
    ]);
    setRemovedDish(null);
  }

  function changeSheet(open: boolean) {
    setSheetOpen(open);
    if (!open) setRemovedDish(null);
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
      {process.env.TARO_ENV === 'weapp' ? <PageMeta pageStyle="overflow: hidden;" /> : null}
      <View className="cookmate-surface catalog-page">
        <View className={`catalog${hasSelection ? ' catalog--shopping' : ''}`} ariaHidden={process.env.TARO_ENV === 'weapp' && sheetVisible}>
          <View className="catalog-header">
            <Text className="catalog-title" ariaRole="heading">今天吃什么</Text>
            <Input value={keyword} placeholder="搜索菜名或食材" onChange={updateKeyword} />
          </View>

          {!catalog ? (
            <View className="catalog-empty">
              <Text className="catalog-state-title" ariaRole="status">
                {catalogResult.status === 'error' ? '菜谱暂时没加载出来' : '正在加载菜谱…'}
              </Text>
              {catalogResult.status === 'error' && <ButtonBase onClick={retryCatalog}>重新加载</ButtonBase>}
            </View>
          ) : (
            <>
              {!searching ? (
                <View className="catalog-recommendations">
                  <Text className="catalog-section-title" ariaRole="heading">今日推荐</Text>
                  {recommendations.length ? (
                    <View className="catalog-recommendation-list">
                      {recommendations.map(({ id, name, description, imageUrl, categoryId: recipeCategoryId }) => (
                        <RecipeRow
                          key={id}
                          name={catalog.namesById.get(id) ?? name}
                          imageUrl={imageUrl}
                          description={description ?? categoryNames.get(recipeCategoryId)}
                          selected={selectedIds.has(id)}
                          onSelect={() => toggleRecipe(id)}
                          onDetails={() => void openEntry(id)}
                        />
                      ))}
                    </View>
                  ) : <Text className="catalog-row-subtitle">暂时没有推荐菜品。</Text>}
                </View>
              ) : null}

              <Text className="catalog-section-title catalog-directory-heading" ariaRole="heading">
                {searching ? '搜索结果' : '全部菜谱'}
              </Text>

              {!searching ? (
                <Tabs label="菜谱分类" value={categoryId}
                  items={[{ id: '', name: '全部' }, ...catalog.categories]} onChange={selectCategory} />
              ) : null}

              {results.length ? (
                <View className="catalog-results">
                  <ResultsScroll key={searching ? `search:${keyword}` : `category:${categoryId}`}
                    label={searching ? '搜索结果列表' : '全部菜谱列表'}>
                    <View className="catalog-results-head" ariaRole="status">
                      <Text>{`共 ${results.length} 道菜`}</Text>
                      {hasSelection ? <Text>{`已选 ${shopping?.dishes.length ?? 0} 道`}</Text> : null}
                    </View>
                    {results.slice(0, visibleCount).map(({ id, name, description, imageUrl, categoryId: recipeCategoryId }) => (
                      <RecipeRow
                        key={id}
                        name={catalog.namesById.get(id) ?? name}
                        imageUrl={imageUrl}
                        description={description ?? categoryNames.get(recipeCategoryId)}
                        selected={selectedIds.has(id)}
                        onSelect={() => toggleRecipe(id)}
                        onDetails={() => void openEntry(id)}
                      />
                    ))}
                    {visibleCount < results.length ? (
                      <View className="catalog-more">
                        <ButtonBase onClick={() => setVisibleCount((count) => count + pageSize)}>加载更多</ButtonBase>
                      </View>
                    ) : null}
                  </ResultsScroll>
                </View>
              ) : (
                <View className="catalog-empty">
                  <Text className="catalog-state-title" ariaRole="status">
                    {searching ? `没找到与「${keyword.trim()}」匹配的菜` : '这个分类暂时没有菜谱'}
                  </Text>
                  <View className="catalog-state-actions">
                    {searching ? <ButtonBase onClick={() => updateKeyword('')}>清空搜索词</ButtonBase> : null}
                    {!searching && categoryId ? <ButtonBase onClick={() => selectCategory('')}>查看全部分类</ButtonBase> : null}
                  </View>
                </View>
              )}
            </>
          )}
        </View>

        {shopping && (
          <ShoppingList
            list={shopping}
            ingredientsStatus={shoppingResult.status}
            open={sheetVisible}
            onOpenChange={changeSheet}
            onRemove={removeFromSheet}
            removedName={removedDish?.name}
            onUndo={undoRemoval}
            onOpenEntry={(id) => void openEntry(id)}
            onRetry={retryShopping}
          />
        )}
      </View>
    </>
  );
}
