// IndexNow 提交：部署后运行 node scripts/indexnow-submit.mjs
// key 文件 client/public/494b713ea585790b03e3660a68f62297.txt 须已上线
const KEY = "494b713ea585790b03e3660a68f62297";
const HOST = "kuangdai.duckdns.org";
const sitemap = await (await fetch(`https://${HOST}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
});
console.log(res.status, urlList.length, "urls");
