// 从 GitHub 读最近一年的活跃度，重写 docs/activity.js。
// 由 .github/workflows/update-activity.yml 每天运行；之后再跑 tools/build.cjs 重新生成主页卡片。
const fs = require('fs'), path = require('path');
const login = process.env.LOGIN, token = process.env.GH_TOKEN;
if (!login || !token) { console.error('需要 LOGIN 和 GH_TOKEN 两个环境变量'); process.exit(1); }
const query = 'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}';

(async () => {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'profile-activity' },
    body: JSON.stringify({ query, variables: { login } })
  });
  const body = await res.json().catch(() => ({}));
  const cal = body.data && body.data.user && body.data.user.contributionsCollection.contributionCalendar;
  // 读不到就直接失败，不去覆盖已有的数据
  if (!res.ok || !cal) { console.error('读取失败', res.status, JSON.stringify(body.errors || body).slice(0, 400)); process.exit(1); }
  const days = cal.weeks.flatMap(w => w.contributionDays);
  if (!days.length) { console.error('日历是空的'); process.exit(1); }
  const data = {
    total: cal.totalContributions,
    first: days[0].date,
    last: days[days.length - 1].date,
    days: days.filter(d => d.contributionCount).map(d => `${d.date.slice(2)}:${d.contributionCount}`).join(' ')
  };
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'activity.js'),
    `/* 最近一年的 GitHub 活跃度。由 tools/update-activity.cjs 每天重写。 */\nself.ACTIVITY = ${JSON.stringify(data)};\n`);
  console.log(`${login}: ${data.total} contributions, ${data.first} to ${data.last}`);
})();
