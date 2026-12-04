export const todayRoute = '/pages/today/index';

export const activities = [
  { id: 'small-story', minutes: 5, remote: true, title: '各分享一件今天的小事', detail: '5 分钟 · 异地也能聊', invitation: '今晚想听你讲一件今天的小事，你愿意和我交换一件吗？' },
  { id: 'song', minutes: 5, remote: true, title: '给彼此选一首歌', detail: '5 分钟 · 异地也能玩', invitation: '挑一首今天想让我听的歌吧，我也挑一首给你。' },
  { id: 'walk', minutes: 20, remote: false, title: '一起去散步', detail: '20 分钟 · 在附近走走', invitation: '我们找个时间出去走走，聊聊今天？' },
  { id: 'movie', minutes: 10, remote: true, title: '各选一部想看的电影', detail: '10 分钟 · 先选片，下次一起看', invitation: '我们各挑一部想看的电影，找一天一起看吧。' },
  { id: 'cook', minutes: 40, remote: false, title: '一起试一道新菜', detail: '40 分钟 · 一起准备晚饭', invitation: '找一天一起试一道新菜？我们可以各提一道。' },
  { id: 'photo', minutes: 5, remote: true, title: '交换一张今天的照片', detail: '5 分钟 · 异地也能玩', invitation: '想看看你今天随手拍的一张照片，我也发一张给你。' },
  { id: 'tea', minutes: 10, remote: false, title: '一起喝杯热茶', detail: '10 分钟 · 在家歇一会儿', invitation: '等会儿一起喝杯茶？今天就歇几分钟。' },
  { id: 'thank-you', minutes: 5, remote: true, title: '说一件今天想感谢的事', detail: '5 分钟 · 一句话也可以', invitation: '今天有件小事想谢谢你，等你有空我讲给你听。' },
] as const;

export const recommendationFilters = [
  { id: 'all', name: '随便看看' },
  { id: 'short', name: '10 分钟内' },
  { id: 'remote', name: '异地也适合' },
];

export function recommendationMatches(activity: (typeof activities)[number], filter: string) {
  if (filter === 'short') return activity.minutes <= 10;
  if (filter === 'remote') return activity.remote;
  return true;
}

export function findActivity(id: string) {
  return activities.find((activity) => activity.id === id);
}

export function dailyActivityIndex(day = new Date()) {
  const calendarDay = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86_400_000;
  return ((calendarDay % activities.length) + activities.length) % activities.length;
}

export function invitePath(activityId: string) {
  return `${todayRoute}?idea=${encodeURIComponent(activityId)}`;
}
