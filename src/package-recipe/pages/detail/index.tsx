import { ScrollView, Text, View } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import type { ReactNode } from 'react';
import ButtonBase from '../../../components/beui/ButtonBase';
import { catalogRoute, openRecipeEntry } from '../../../features/recipes/routes';
import { useRecipeResource } from '../../../features/recipes/useRecipeResource';
import type { EntryLink, EntrySection } from '../../entries';
import './index.css';

function LinkedText({ text, links }: { text: string; links?: EntryLink[] }) {
  const parts: ReactNode[] = [];
  let offset = 0;

  for (const { label, targetId } of links ?? []) {
    if (!label || !targetId) continue;
    const start = text.indexOf(label, offset);
    if (start === -1) continue;
    if (start > offset) parts.push(<Text key={offset}>{text.slice(offset, start)}</Text>);
    parts.push(
      <ButtonBase key={`link-${start}`} variant="link" onClick={() => void openRecipeEntry(targetId)}>
        <Text>{label}</Text>
      </ButtonBase>,
    );
    offset = start + label.length;
  }

  if (offset < text.length) parts.push(<Text key={offset}>{text.slice(offset)}</Text>);
  return <>{parts}</>;
}

function SectionBlocks({ blocks }: { blocks: EntrySection['blocks'] }) {
  return blocks.map((block, index) => {
    if (block.type === 'text') {
      return <View className="detail-paragraph" key={index}><LinkedText {...block} /></View>;
    }

    if (block.type === 'table') {
      return (
        <ScrollView scrollX className="detail-table-scroll" key={index}>
          <View className="detail-table" ariaRole="table">
            {[block.columns, ...block.rows].map((row, rowIndex) => (
              <View className="detail-table-row" ariaRole="row" key={rowIndex}>
                {row.map((cell, columnIndex) => (
                  <Text className="detail-table-cell" ariaRole={rowIndex === 0 ? 'columnheader' : 'cell'} key={columnIndex}>
                    {cell}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      );
    }

    const items = block.items.filter(({ text }) => text.trim());
    if (items.length === 0) return null;
    const baseDepth = Math.min(...items.map(({ depth }) => depth));
    const numbers: number[] = [];
    return (
      <View className="detail-list" ariaRole="list" key={index}>
        {items.map((item, itemIndex) => {
          const depth = item.depth - baseDepth;
          numbers.length = depth + 1;
          numbers[depth] = (numbers[depth] ?? 0) + 1;
          return (
            <View
              className="detail-list-row"
              style={depth ? { paddingLeft: Taro.pxTransform(28 * depth) } : undefined}
              ariaRole="listitem"
              key={itemIndex}
            >
              {block.ordered
                ? <Text className="detail-list-number">{numbers[depth]}.</Text>
                : <View className="detail-list-dot" ariaHidden />}
              <View className="detail-list-content"><LinkedText {...item} /></View>
            </View>
          );
        })}
      </View>
    );
  });
}

function backToCatalog() {
  void Taro.reLaunch({ url: catalogRoute });
}

function returnToPreviousPage() {
  if (Taro.getCurrentPages().length > 1) {
    void Taro.navigateBack({ delta: 1 }).catch(backToCatalog);
  } else {
    backToCatalog();
  }
}

export default function DetailPage() {
  const { params } = useRouter();
  const id = typeof params.id === 'string' ? params.id : '';
  const { result, retry } = useRecipeResource('entry', id);
  const entry = result.status === 'ready' ? result.data : null;

  return (
    <View className="cookmate-surface">
      <View className="detail">
        {process.env.TARO_ENV === 'h5' && id && (entry || result.status !== 'ready') && (
          <View className="detail-back"><ButtonBase variant="ghost" onClick={returnToPreviousPage}>返回</ButtonBase></View>
        )}
        {entry ? (
          <>
            <View className="detail-title" ariaRole="heading"><LinkedText text={entry.name} links={entry.titleLinks} /></View>
            {entry.sections.map((section, index) => {
              const previous = entry.sections[index - 1];
              const changedAt = section.headings.findIndex((heading, level) => heading !== previous?.headings[level]);
              const headings = changedAt === -1 ? [] : section.headings.slice(changedAt);

              return (
                <View className="detail-section" key={index}>
                  {headings.map((heading, level) => (
                    <Text className={`detail-heading${changedAt + level > 0 ? ' detail-heading--nested' : ''}`} ariaRole="heading" key={level}>
                      {heading.replace(/[：:]$/, '')}
                    </Text>
                  ))}
                  <SectionBlocks blocks={section.blocks} />
                </View>
              );
            })}
            {entry.type === 'recipe' && !entry.hasMethod ? (
              <View className="detail-section">
                <Text className="detail-heading" ariaRole="heading">做法</Text>
                <Text className="detail-muted">来源未公布制作方法。</Text>
              </View>
            ) : null}
            <View className="detail-source">
              <Text className="detail-heading" ariaRole="heading">来源</Text>
              <Text className="detail-muted" userSelect>CookLikeHOC · {entry.source.path}</Text>
            </View>
          </>
        ) : id && result.status === 'loading' ? (
          <View className="detail-empty"><Text className="detail-muted" ariaRole="status">正在加载详情…</Text></View>
        ) : result.status === 'error' ? (
          <View className="detail-empty">
            <Text className="detail-title" ariaRole="heading">详情加载失败</Text>
            <ButtonBase onClick={retry}>重试</ButtonBase>
          </View>
        ) : (
          <View className="detail-empty">
            <Text className="detail-title" ariaRole="heading">找不到这条菜谱</Text>
            <ButtonBase onClick={backToCatalog}><Text>返回菜谱目录</Text></ButtonBase>
          </View>
        )}
      </View>
    </View>
  );
}
