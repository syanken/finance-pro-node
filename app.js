const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { PassThrough } = require('stream');
const { json } = require('stream/consumers');
const app = express();
const port = 3001;
const fs = require('fs').promises;

var table;
// 设置视图模板引擎为 EJS
app.set('view engine', 'ejs');
// 设置模板文件所在目录（默认就是 ./views）
app.set('views', './views');
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'src')));
app.use(express.json());
const db = new sqlite3.Database('./db/database.db', (err) => {
	if (err) {
		console.error('无法连接到数据库:', err.message);
	} else {
		console.log('✅ 成功连接到 SQLite 数据库。');
	}
});

app.get('/', (req, res) => {
	res.sendFile(path.join(__dirname, 'public', 'index.html'));
	// res.sendFile(path.join(__dirname,'views','home.html'))
	// const tradepairs = [
	//   ["BNBUSDT", 114.54],
	//   ["BTCUSDT", 114.54],
	//   ["ETHUSDT", 114.54],
	// ];
	// res.render("home", { tradepairs: tradepairs });
});

app.get('/api/alllist', async (req, res) => {
	let sql = 'SELECT items.code,items.name FROM items';

	try {
		const rows = await new Promise((resolve, reject) => {
			db.all(sql, (err, rows) => {
				if (err) {
					reject(err);
				} else {
					resolve(rows);
				}
			});
		});

		// 连接 rows 和 table
		const joinedData = rows.map((row) => {
			const match = table.find((item) => item['股票代码'] === row.code);
			return { ...row, ...match };
		});
		// console.log(table);
		// 发送连接后的数据
		// res.json(joinedData);
		res.json(table);
	} catch (error) {
		return res.status(500).json(error.message);
	}
});

app.get('/api/watchlist', async (req, res) => {
	const userId = req.query.userId;
	const lists = await new Promise((resolve, reject) => {
		db.all('SELECT id, name,description FROM watch_lists WHERE user_id = ?', [userId], (err, rows) => (err ? reject(err) : resolve(rows)));
	});

	const result = await Promise.all(
		lists.map(async (list) => {
			const itemIds = await new Promise((resolve, reject) => {
				db.all('SELECT item_id FROM watch_lists_items WHERE list_id = ?', [list.id], (err, rows) => (err ? reject(err) : resolve(rows.map((r) => r.item_id))));
			});
			const placeholders = itemIds.map(() => '?').join(',');
			const sql = `SELECT id,name,code FROM items WHERE id IN (${placeholders})`;
			const items = await new Promise((resolve, reject) => {
				db.all(sql, itemIds, (err, rows) => (err ? reject(err) : resolve(rows)));
			});
			console.log(items);
			return {
				id: list.id,
				name: list.name,
				description: list.description,
				data: items.map((item) => ({ ...table.find((item2) => item2['股票代码'] === item.code), id: item.id })),
			};
		})
	);
	res.json(result);
});

app.patch('/api/watchlist', async (req, res) => {
	const userId = req.query.userId;
	const { id, name, description } = req.body;
	const fields = [];
	const values = [];
	if (name !== undefined) {
		fields.push('name = ?');
		values.push(name);
	}
	if (description !== undefined) {
		fields.push('description = ?');
		values.push(description);
	}

	if (fields.length === 0) {
		return res.status(400).json({ error: 'No valid fields to update' });
	}

	values.push(id);
	const sql = `UPDATE watch_lists SET ${fields.join(', ')} WHERE id = ?`;

	try {
		await db.run(sql, values);
		res.json({ message: 'Watchlist updated successfully' });
	} catch (error) {
		res.status(500).json({ error: 'Internal server error' });
	}
});

app.get('/api/kline', async (req, res) => {
	try {
		let code = req.query.code;
		let ts = req.query.ts;
		console.log(ts);
		if (!code || !/^[a-zA-Z]{2}\d{6}$/.test(code)) {
			return res.status(400).json({ error: 'Wrong code provided' });
		}
		let data = [];
		if (code) {
			try {
				data = await getKlinebytx(code);
			} catch (error) {
				data = await getKlinebySina(code);
			}
		}
		data.map((item) => {
			item[0] = Math.floor(new Date(item[0]).getTime() / 1000);
		});
		console.log(data);
		// 过滤掉包含 NaN 的数据
		data = data.filter((row) => !row.some(Number.isNaN));
		const responseData = {
			name: '111111',
			data: data,
		};

		// 以 JSON 格式发送数据
		res.json(responseData);
	} catch (error) {
		console.error(error);
		// 发送 500 状态码和错误信息
		res.status(500).json({ details: error.message });
	}
});

app.get('/api/minute', async (req, res) => {
	try {
		let code = req.query.code;
		let data = [];
		if (code) {
			data = await downloadStockMinuteKline(code);
		}
		const responseData = {
			name: '222222',
			data: data,
		};

		// 以 JSON 格式发送数据
		res.json(responseData);
	} catch (error) {
		console.error('读取或解析 CSV 文件出错:', error);
		// 发送 500 状态码和错误信息
		res.status(500).json({ error: '读取或解析 CSV 文件出错', details: error.message });
	}
});

app.use((req, res, next) => {
	res.status(404).send('404');
	next();
});

app.listen(port, () => {
	console.log(`服务器正在监听 http://localhost:${port}`);
});

async function getCoinsKlines() {
	const csvFilePath = path.resolve(__dirname, 'D:/PycharmProjects/PythonProject/klines/BNBUSDT-1h-2025-02.csv');
	// 读取 CSV 文件内容
	const csvData = await fs.readFile(csvFilePath, 'utf8');
	// 解析 CSV 数据
	const rows = csvData.split('\n').slice(1); // 跳过表头
	let data = rows.map((row) => {
		const values = row.split(',');
		const date = new Date(Number(values[0]));

		const year = date.getFullYear();
		const month = String(date.getMonth() + 1).padStart(2, '0'); // 月份从0开始
		const day = String(date.getDate()).padStart(2, '0');
		const hour = String(date.getHours()).padStart(2, '0');
		const datestr = `${year}-${month}-${day}-${hour}:00`;
		return [
			datestr, // 日期
			parseFloat(values[1]), // 开盘价
			parseFloat(values[4]),
			parseFloat(values[3]),
			parseFloat(values[2]),
			parseFloat(values[5]),
		];
	});
	return data;
}

async function getStocksKlines(code) {
	const csvFilePath = path.resolve(__dirname, `D:/PycharmProjects/PythonProject/klines/${code}.csv`);
	// 读取 CSV 文件内容
	const csvData = await fs.readFile(csvFilePath, 'utf8');
	// 解析 CSV 数据
	const rows = csvData.split('\n').slice(1); // 跳过表头
	let data = rows.map((row) => {
		const values = row.split(',');
		return [
			values[0], // 日期
			parseFloat(values[1]), // 开盘价
			parseFloat(values[2]),
			parseFloat(values[4]),
			parseFloat(values[3]),
			parseFloat(values[5]),
		];
	});
	return data;
}

async function getKlinebytx(code) {
	url = 'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=' + code + ',day,,,640,qfq';
	const response = await fetch(url);
	let data = await response.text();
	data = JSON.parse(data)['data'][code];
	const klineKey = data['qfqday'] ? 'qfqday' : 'day';
	data = data[klineKey];
	// console.log(data);
	return data;
	

	//m1,m5,m15,m30,m60,m120
	//默认482
	//https://ifzq.gtimg.cn/appstock/app/kline/mkline?param=sh000001,m1,,320
	//res['data'][code]['m1']

	//1w
	//上市以来
	//https://web.ifzq.gtimg.cn/other/klineweb/klineWeb/weekTrends?code=sh000001&type=raw
	//res['data']

	//day,week,month,year
	//最大2000,fs不可以省略
	//https://proxy.finance.qq.com/ifzqgtimg/appstock/app/newfqkline/get?param=sh000001,day,,,320,qfq
	//res['data'][code]['day']
	
	//day,week,month,year
	//最大2000,fs不可以省略
	//https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=sh000001,day,,,640,qfq
	//res['data'][code]['day']

	//5d:https://web.ifzq.gtimg.cn/appstock/app/day/query?code=sh000001
	//res['data'][code]['data']['data']

	//fs:https://web.ifzq.gtimg.cn/appstock/app/minute/query?code=sh000001
	//res['data'][code]['data']['data']
	}
var l = {
	f2: '最新价',
	f3: '涨跌幅',
	f4: '涨跌额',
	f5: '总手',
	f6: '成交额',
	f7: '振幅',
	f8: '换手率',
	f9: '市盈率',
	f10: '量比',
	f11: '5分钟涨跌幅',
	f12: '股票代码',
	f13: '市场',
	f14: '股票名称',
	f15: '最高价',
	f16: '最低价',
	f17: '开盘价',
	f18: '昨收',
	f20: '总市值',
	f21: '流通市值',
	f22: '涨速',
	f23: '市净率',
	f24: '60日涨跌幅',
	f25: '年初至今涨跌幅',
	f26: '上市日期',
	f28: '昨日结算价',
	f30: '现手',
	f31: '买入价',
	f32: '卖出价',
	f33: '委比',
	f34: '外盘',
	f35: '内盘',
	f36: '人均持股数',
	f37: '净资产收益率(加权)',
	f38: '总股本',
	f39: '流通股',
	f40: '营业收入',
	f41: '营业收入同比',
	f42: '营业利润',
	f43: '投资收益',
	f44: '利润总额',
	f45: '净利润',
	f46: '净利润同比',
	f47: '未分配利润',
	f48: '每股未分配利润',
	f49: '毛利率',
	f50: '总资产',
	f51: '流动资产',
	f52: '固定资产',
	f53: '无形资产',
	f54: '总负债',
	f55: '流动负债',
	f56: '长期负债',
	f57: '资产负债比率',
	f58: '股东权益',
	f59: '股东权益比',
	f60: '公积金',
	f61: '每股公积金',
	f62: '主力净流入',
	f63: '集合竞价',
	f64: '超大单流入',
	f65: '超大单流出',
	f66: '超大单净额',
	f69: '超大单净占比',
	f70: '大单流入',
	f71: '大单流出',
	f72: '大单净额',
	f75: '大单净占比',
	f76: '中单流入',
	f77: '中单流出',
	f78: '中单净额',
	f81: '中单净占比',
	f82: '小单流入',
	f83: '小单流出',
	f84: '小单净额',
	f87: '小单净占比',
	f88: '当日DDX',
	f89: '当日DDY',
	f90: '当日DDZ',
	f91: '5日DDX',
	f92: '5日DDY',
	f94: '10日DDX',
	f95: '10日DDY',
	f97: 'DDX飘红天数(连续)',
	f98: 'DDX飘红天数(5日)',
	f99: 'DDX飘红天数(10日)',
	f100: '	行业',
	f101: '	板块领涨股',
	f102: '	地区板块',
	f103: '	备注',
	f104: '	上涨家数',
	f105: '	下跌家数',
	f106: '	平家家数',
	f112: '	每股收益',
	f113: '	每股净资产',
	f114: '	市盈率（静）',
	f115: '	市盈率（TTM）',
	f124: '	当前交易时间',
	f128: '	板块领涨股',
	f129: '	净利润',
	f130: '	市销率TTM',
	f131: '	市现率TTM',
	f132: '	总营业收入TTM',
	f133: '	股息率',
	f134: '	行业板块的成分股数',
	f135: '	净资产',
	f138: '	净利润TTM',
};

async function getAllStockvalue() {
	const cacheFile = path.join(__dirname, 'cache', 'all_stock_value.json');
	try {
		const stat = await fs.stat(cacheFile);
		const fileDate = stat.mtime.toISOString().slice(0, 10); // "YYYY-MM-DD"
		const today = new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
		if (fileDate === today) {
			console.log('今日已更新，从本地缓存读取');
			const data = await fs.readFile(cacheFile, 'utf-8');
			return JSON.parse(data);
		}
	} catch (err) {}
	const total = 6000;
	var table = [];
	const headers = {
		//'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.3',
		Accept: '*/*',
		'Accept-Encoding': 'gzip, deflate, br, zstd',
		'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8,en-GB;q=0.7,en-US;q=0.6',
		Connection: 'keep-alive',
		Host: 'push2.eastmoney.com',
		Referer: 'https://quote.eastmoney.com/center/gridlist.html',
		'Sec-Fetch-Dest': 'script',
		'Sec-Fetch-Mode': 'no-cors',
		'Sec-Fetch-Site': 'same-site',
		'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36 Edg/139.0.0.0',
		'sec-ch-ua': '"Not;A=Brand";v="99", "Microsoft Edge";v="139", "Chromium";v="139"',
		'sec-ch-ua-mobile': '?0',
		'sec-ch-ua-platform': '"Windows"',
		// Cookie 可选（某些接口需要登录态）
		Cookie: 'qgqp_b_id=d1466b794ec3319aabdf18fbf5e9ef01; quote_lt=1; emshistory=%5B%22%E6%9D%A1%E4%BB%B6%E9%80%89%E8%82%A1%22%2C%22%E9%A2%96%E6%B3%B0%E7%94%9F%E7%89%A9%22%5D; st_nvi=d2FLudZs9WBX_jKBdUfdY52b2; nid=03e4ab7b2a8e519d352329e9061810ae; nid_create_time=1754128619011; gvi=QzDyLzbNmVuaBhyGqM0xV7491; gvi_create_time=1754128619011; st_si=52608381537574; websitepoptg_api_time=1756565583331; fullscreengg=1; fullscreengg2=1; st_asi=delete; grailVote=true; st_pvi=55348804937630; st_sp=2025-03-23%2015%3A13%3A24; st_inirUrl=https%3A%2F%2Fcn.bing.com%2F; st_sn=23; st_psi=20250830232715786-113200301321-5663790127',
	};
	for (let i = 1; i < total / 100 + 1; i++) {
		const url = `https://push2.eastmoney.com/api/qt/clist/get?np=1&fltt=1&invt=2&` + `fs=m:0+t:6,m:0+t:80,m:1+t:2,m:1+t:23,m:0+t:81+s:2048&` + `fields=f12,f13,f14,f1,f2,f4,f3,f152,f5,f6,f7,f15,f18,f16,f17,f10,f8,f9,f23,f20&` + `fid=f12&pn=${i}&pz=100&po=0&dect=1`;
		// const url ='https://quote.eastmoney.com/sz300059.html'
		const response = await fetch(url, { headers }).catch((error) => {
			console.error('Fetch 错误详情:', error);
			console.error('错误类型:', error.name);
			console.error('错误信息:', error.message);
			console.error('URL:', url);
		});
		let data = await response.text();
		// console.log(data);
		data = JSON.parse(data)['data'];
		if (data !== null) {
			data = data['diff'];
			for (let row of data) {
				table.push(changeName(row));
			}
		}
	}
	table = table.map((row) => {
		for (const k in row) {
			const v = row[k];
			if (v === '' || v === '-' || v == null || Number.isNaN(v) || v === 'NaN') {
				row[k] = null;
			}
		}
		return row;
	});
	// 写入缓存目录
	await fs.mkdir(path.dirname(cacheFile), { recursive: true });
	await fs.writeFile(cacheFile, JSON.stringify(table, null, 2), 'utf-8');
	console.log('已爬取并保存今日全市场股票列表');
	console.log(table);
	return table;
}
function changeName(row) {
	let newrow = {};
	for (let key in row) {
		if (l[key]) {
			newrow[l[key]] = row[key];
		}
	}
	if (newrow['换手率']) {
		newrow['换手率'] = newrow['换手率'] / 100;
	}
	if (newrow['开盘价']) {
		newrow['开盘价'] = newrow['开盘价'] / 100;
	}
	if (newrow['昨收']) {
		newrow['昨收'] = newrow['昨收'] / 100;
	}
	if (newrow['最新价']) {
		newrow['最新价'] = newrow['最新价'] / 100;
	}
	if (newrow['最高价']) {
		newrow['最高价'] = newrow['最高价'] / 100;
	}
	if (newrow['最低价']) {
		newrow['最低价'] = newrow['最低价'] / 100;
	}
	// if (newrow["市场"] == 0) {
	//   newrow["股票代码"] = "sz" + newrow["股票代码"];
	// } else {
	//   newrow["股票代码"] = "sh" + newrow["股票代码"];
	// }
	if (newrow['股票代码'].startsWith('00') || newrow['股票代码'].startsWith('30')) {
		newrow['股票代码'] = 'sz' + newrow['股票代码'];
	} else if (newrow['股票代码'].startsWith('60') || newrow['股票代码'].startsWith('68')) {
		newrow['股票代码'] = 'sh' + newrow['股票代码'];
	} else if (newrow['股票代码'].startsWith('8') || newrow['股票代码'].startsWith('92') || newrow['股票代码'].startsWith('43')) {
		newrow['股票代码'] = 'bj' + newrow['股票代码'];
	}
	if (newrow['涨跌幅']) {
		newrow['涨跌幅'] = newrow['涨跌幅'] / 100;
	}
	if (newrow['总市值']) {
		newrow['总市值'] = (newrow['总市值'] / 100000000).toFixed(2);
	}
	if (newrow['总手']) {
		newrow['总手'] = (newrow['总手'] / 10000).toFixed(2);
	}
	return newrow;
}

async function downloadStockHistoryKline({ code, interval = 'day', startdate = '', enddate = '', adjust = 'qfq', all = 0 } = {}) {
	/**
	 * 下载指定股票的历史 K 线数据
	 * 接口来源腾讯
	 * 仅支持上交所和深交所
	 * @param {string} code - 股票代码，上交所代码以 "sh" 开头，例如 "sh600000"，深交所代码以 "sz" 开头，例如 "sz000001"
	 * @param {string} interval - 时间间隔，可选值为 "day"（日 K 线）、"week"（周 K 线）、"month"（月 K 线）
	 * @param {string} startdate - 开始日期，格式为 "YYYY-MM-DD"，例如 "2017-12-01"
	 * @param {string} enddate - 结束日期，格式为 "YYYY-MM-DD"，例如 "2017-12-01"
	 * @param {string} adjust - 复权类型，可选值为 "qfq"（前复权）、"hfq"（后复权）、"raw"/""/"nfn"（不复权）
	 * @param {string} all - 是否返回所有 K 线数据，可选值为 "1"（返回所有 K 线数据）、"0"（返回最近 640 个 K 线数据）
	 * @returns {Promise<Array>} - 包含 K 线数据的数组，每个元素为一个对象，包含日期、开盘价、收盘价、最高价、最低价、成交量等字段
	 */
	if (adjust == 'raw') {
		adjust = '';
	}
	if (startdate || enddate) {
		all = 0;
	}
	let url = `https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=${code},${interval},${startdate},${enddate},640,${adjust}`;
	let data = [];
	if (all == 1) {
		const date = new Date();
		let year = date.getFullYear();
		while (true) {
			let startdate = year - 1 + '-01-01';
			let enddate = year + '-12-31';
			const response = await downloadStockHistoryKline({
				code: code,
				startdate: startdate,
				enddate: enddate,
				all: 0,
			});
			if (response.length > 0) {
				data = response.concat(data);
				year = year - 2;
			} else {
				break;
			}
		}
	} else {
		const response = await fetch(url);
		let res = await response.text();
		data = JSON.parse(res)['data'][code];
		if (adjust + 'day' in data) {
			data = data[adjust + 'day'];
		} else {
			data = data['day'];
			console.log(data);
		}
	}
	if (!data) return [];
	return data;
}

async function downloadStockMinuteKline(code, days = 1) {
	let interval = 'minute';
	if (days === 5) {
		interval = 'day';
	}
	const url = `https://web.ifzq.gtimg.cn/appstock/app/${interval}/query?code=${code}`;
	const response = await fetch(url);
	let data = await response.text();

	data = JSON.parse(data)['data'][code].data.data;
	data = data.map((item) => {
		item = item.split(' ');
		item[0] = item[0].slice(0, 2) + ':' + item[0].slice(2);
		return item;
	});
	console.log(data);
	return data;
}

const startApp = async () => {
	table = await getAllStockvalue(); //前一日全体数据
	// console.log(table[0]);
	// return;
	// for (let row of table) {
	//   const code = row["股票代码"];
	//   console.log(`正在处理：${code}`);

	// 下载数据

	//   const csvFilePath = `./data/${code}.csv`;
	//   try {
	//     await fs.access(csvFilePath, fs.constants.F_OK);
	//     console.log(`${csvFilePath} 文件已存在`);
	//     // 这里可以添加文件存在时的处理逻辑，例如跳过保存操作
	//     continue;
	//   } catch (error) {
	//     // 文件不存在，继续执行保存操作
	//     if (error.code === "ENOENT") {
	//       console.log(`${csvFilePath} 文件不存在，准备保存`);
	//     } else {
	//       console.error(`检查 ${csvFilePath} 文件是否存在时出错:`, error);
	//       continue;
	//     }
	//   }

	//   const data = await downloadStockHistoryKline({
	//     code: code,
	//     all: 1,
	//   });

	//   if (data.length === 0) {
	//     console.log(code + "出错");
	//     continue;
	//   }
	//   await fs.mkdir("./data", { recursive: true });

	//   // 将数据转换为 CSV 格式
	//   const headers = ["日期", "开盘价", "收盘价", "最高价", "最低价", "成交量"];
	//   const csvContent = [
	//     headers.join(","),
	//     ...data.map((row) => row.map((value) => `${value}`).join(",")),
	//   ].join("\n");

	//   // 保存为 CSV 文件
	//   try {
	//     await fs.writeFile(csvFilePath, csvContent, "utf8");
	//     console.log(`已保存 ${code} 的 K 线数据到 ${csvFilePath}`);
	//   } catch (error) {
	//     console.error(`保存 ${code} 的 CSV 文件时出错:`, error);
	//   }
	// }
};
startApp();

// 分钟数据
async function getMinuteKline() {}
// 日线数据
async function getDayKline() {}
//5日线数据
async function get5DayKline() {}

//周线数据
async function getWeekKline() {}
//月线数据
async function getMonthKline() {}

async function getKlinebySina(code, freq = '1d', length = 640) {
	//分钟线 5m,15m,30m,60m  日线1d=240m   周线1w=1200m  1月=7200m
	let ts = 5;
	if (['5m', '15m', '30m', '60m', '240m', '1200m', '7200m'].includes(freq)) {
		ts = parseInt(freq.slice(0, -1));
	} else if (freq == '1d') {
		ts = 240;
	} else if (freq == '1w') {
		ts = 1200;
	} else if (freq == '1m') {
		ts = 7200;
	}

	let url = `http://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol=${code}&scale=${ts}&ma=5&datalen=${length}`;
	let data = await fetch(url);
	data = await data.text();
	data = JSON.parse(data);
	data = data.map((item) => {
		item = [item['day'], item['open'], item['close'], item['high'], item['low'], item['volume']];
		return item;
	});
	console.log(data);
	return data;
}
