const { createHash, randomBytes, randomInt } = require('node:crypto');
const cloudbase = require('@cloudbase/node-sdk');
const wx = require('wx-server-sdk');
const { createHouseholdService } = require('./service');

wx.init({ env: wx.DYNAMIC_CURRENT_ENV });
const app = cloudbase.init({ env: cloudbase.SYMBOL_CURRENT_ENV });
const db = app.database();

const collections = {
  profile: 'cookmate_profiles', home: 'cookmate_homes', invite: 'cookmate_invites',
  login: 'cookmate_browser_codes', session: 'cookmate_browser_sessions', item: 'cookmate_home_items',
  operation: 'cookmate_operations', journal: 'cookmate_journal',
};

function store(client) {
  const doc = (kind, id) => client.collection(collections[kind]).doc(id);
  return {
    async get(kind, id) {
      try {
        const { data } = await doc(kind, id).get();
        return Array.isArray(data) ? data[0] : data;
      } catch (error) {
        if (['DATABASE_DOCUMENT_NOT_EXIST', 'DOCUMENT_NOT_FOUND'].includes(error.code) ||
            /document (?:does not exist|not found)/i.test(error.message)) return undefined;
        throw error;
      }
    },
    async set(kind, id, data) {
      await doc(kind, id).set(data);
    },
    async list(homeId, offset) {
      const { data } = await client.collection(collections.item).where({ homeId })
        .orderBy('_id', 'asc').skip(offset).limit(100).get();
      return data;
    },
    async listJournal(scope, offset, size) {
      const { data } = await client.collection(collections.journal).where({ scope })
        .orderBy('_id', 'asc').skip(offset).limit(size).get();
      return data;
    },
  };
}

const service = createHouseholdService({
  store: store(db), transaction: (action) => db.runTransaction((tx) => action(store(tx))),
  now: () => Date.now(),
  hash: (value) => createHash('sha256').update(value).digest('hex'),
  random: () => randomBytes(24).toString('hex'),
  loginCode: () => String(randomInt(10_000_000, 100_000_000)),
  backupSecret: process.env.COOKMATE_BACKUP_SECRET,
  media: {
    async upload(cloudPath, fileContent) {
      const reply = await app.uploadFile({ cloudPath, fileContent });
      return reply.fileID;
    },
    async urls(files) {
      if (!files.length) return {};
      const result = await app.getTempFileURL({ fileList: files.map((fileID) => ({ fileID, maxAge: 600 })) });
      return Object.fromEntries(result.fileList.map(({ fileID, tempFileURL }) => [fileID, tempFileURL]));
    },
    async read(fileID) {
      return (await app.downloadFile({ fileID })).fileContent;
    },
  },
  lookup: process.env.AMAP_WEB_SERVICE_KEY ? async (query, city, page) => {
    const target = new URL('https://restapi.amap.com/v5/place/text');
    target.search = new URLSearchParams({
      key: process.env.AMAP_WEB_SERVICE_KEY, keywords: query, page_size: '15', page_num: String(page),
      ...(city ? { region: city, city_limit: 'true' } : {}),
    });
    const reply = await fetch(target, { signal: AbortSignal.timeout(7500) });
    const result = await reply.json();
    if (result.status !== '1' || !Array.isArray(result.pois)) {
      throw Object.assign(new Error('高德地点搜索暂时不可用。'), { name: 'HouseholdError', code: 'UNAVAILABLE' });
    }
    return result.pois.flatMap((item) => {
      const [lng, lat] = String(item.location ?? '').split(',').map(Number);
      return Number.isFinite(lng) && Number.isFinite(lat) ? [{
        poiId: item.id, title: item.name, lat, lng,
        city: item.cityname || item.pname || '', cityCode: item.citycode || item.adcode || '',
        address: [item.cityname, item.adname, item.address].filter((value) => typeof value === 'string').join(''),
      }] : [];
    });
  } : undefined,
});

exports.main = async (event, context) => {
  const wxContext = wx.getWXContext();
  const appId = process.env.COOKMATE_WEAPP_APP_ID;
  const weapp = appId && wxContext.APPID === appId && wxContext.OPENID ? wxContext.OPENID : undefined;
  const webUid = weapp ? undefined : app.auth().getUserInfo().uid;
  try {
    const data = await service(event, { weapp, webUid });
    return { ok: true, data };
  } catch (error) {
    if (error.name === 'HouseholdError') return { ok: false, error: error.message, code: error.code };
    console.error('Household request failed', { code: error.code ?? error.name, requestId: context?.request_id });
    return { ok: false, code: 'UNAVAILABLE', error: '家庭服务暂时不可用，请重试。' };
  }
};
