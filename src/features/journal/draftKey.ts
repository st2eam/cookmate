export function diaryDraftKey(actor: string | undefined, homeId: string | undefined, item?: { id: string }) {
  return 'cookmate.diary.draft.v1.' + [actor ?? 'device', homeId ?? '', item?.id ?? 'new'].map(encodeURIComponent).join(':');
}
